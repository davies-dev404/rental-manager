const mongoose = require('mongoose');
const Settings = require('../models/Settings');
const { resolveBrevoApiKey, sendTransactionalSMS } = require('./brevoService');
const { resolveMobileSasaToken, sendMobileSasaSMS } = require('./mobileSasaService');
const { logCommunication } = require('./logCommunication');

/**
 * Unified Dual-Channel SMS Dispatcher:
 * - MobileSasa is primary for SMS (OTPs, reminders, broadcasts, test messages)
 * - Brevo remains primary for Emails (via sendEmail.js) and acts as fallback for SMS if MobileSasa is unconfigured or fails
 */
const sendSMS = async (options) => {
  const { phone, message, sender, type, skipCommunicationLog, commMeta } = options || {};
  if (!phone || !message) {
    console.warn('SMS Error: Missing phone or message');
    return { success: false, reason: 'Missing phone or message' };
  }

  // Suppress live SMS billing to obvious dummy/test phones during automated test suites
  const cleanDigits = String(phone).replace(/\D/g, '');
  if (process.env.NODE_ENV === 'test' || cleanDigits === '0700000000' || cleanDigits === '254700000000') {
    console.log(`[SMS Suppressed in Test] Skipped delivery to ${phone}`);
    return { success: true, simulated: true, provider: 'mobilesasa' };
  }

  let settings = null;
  try {
    if (mongoose.connection && mongoose.connection.readyState === 1) {
      settings = await Settings.findOne().maxTimeMS(1500).lean();
    }
  } catch (err) {
    console.warn('Could not load DB settings for SMS:', err.message);
  }

  const configuredProvider = String(
    process.env.SMS_PROVIDER || settings?.integrations?.sms?.provider || 'mobilesasa'
  ).toLowerCase();

  const mobileSasaToken = resolveMobileSasaToken(
    process.env.MOBILESASA_API_TOKEN || settings?.integrations?.sms?.apiToken
  );

  // 1. MobileSasa Primary SMS Delivery
  if (mobileSasaToken && configuredProvider !== 'brevo_only') {
    try {
      const senderID = sender || process.env.MOBILESASA_SENDER_ID || settings?.integrations?.sms?.senderId || 'MOBILESASA';
      const result = await sendMobileSasaSMS({
        apiToken: mobileSasaToken,
        phone,
        message,
        senderID
      });
      console.log(`📱 SMS sent via MobileSasa to ${phone} [ID: ${result?.messageId || 'ok'}]`);
      if (!skipCommunicationLog) {
        logCommunication({
          type: 'sms',
          phone,
          subject: commMeta?.title || 'SMS Notification',
          message,
          status: 'delivered',
          provider: 'mobilesasa',
          providerMessageId: result?.messageId || '',
          charge: 0.80,
          commMeta
        });
      }
      return { success: true, provider: 'mobilesasa', messageId: result?.messageId || '', result };
    } catch (err) {
      const errMsg = err.response?.data?.message || err.message;
      console.warn(`⚠️ MobileSasa SMS failed (${errMsg}), checking Brevo SMS fallback...`);
      if (!resolveBrevoApiKey(process.env.BREVO_API_KEY || settings?.integrations?.email?.brevo?.apiKey)) {
        if (!skipCommunicationLog) {
          logCommunication({
            type: 'sms',
            phone,
            subject: commMeta?.title || 'SMS Notification',
            message,
            status: 'failed',
            provider: 'mobilesasa',
            errorMessage: errMsg,
            commMeta
          });
        }
        return { success: false, provider: 'mobilesasa', error: errMsg };
      }
    }
  }

  // 2. Brevo Transactional SMS Fallback
  const brevoApiKey = resolveBrevoApiKey(
    process.env.BREVO_API_KEY || settings?.integrations?.email?.brevo?.apiKey
  );

  if (brevoApiKey) {
    try {
      const result = await sendTransactionalSMS({
        apiKey: brevoApiKey,
        phone,
        message,
        sender: sender || process.env.BREVO_SMS_SENDER || 'MakaziFlow',
        type: type || 'transactional'
      });
      console.log(`📱 SMS sent via Brevo to ${phone} [Ref: ${result?.messageId || result?.reference || 'ok'}]`);
      if (!skipCommunicationLog) {
        logCommunication({
          type: 'sms',
          phone,
          subject: commMeta?.title || 'SMS Notification',
          message,
          status: 'delivered',
          provider: 'brevo_sms',
          providerMessageId: result?.messageId || result?.reference || '',
          charge: 0.80,
          commMeta
        });
      }
      return { success: true, provider: 'brevo', result };
    } catch (err) {
      const errMsg = err.response?.data?.message || err.message;
      console.warn(`⚠️ Brevo SMS delivery notice (${errMsg})`);
      if (!skipCommunicationLog) {
        logCommunication({
          type: 'sms',
          phone,
          subject: commMeta?.title || 'SMS Notification',
          message,
          status: 'failed',
          provider: 'brevo_sms',
          errorMessage: errMsg,
          commMeta
        });
      }
      return { success: false, provider: 'brevo', error: errMsg };
    }
  }

  console.warn('⚠️ MOBILESASA_API_TOKEN and BREVO_API_KEY missing: SMS simulated cleanly without crash.');
  return {
    success: false,
    simulated: true,
    provider: 'mobilesasa',
    reason: 'MOBILESASA_API_TOKEN not configured'
  };
};

module.exports = sendSMS;
