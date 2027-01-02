const mongoose = require('mongoose');
const Settings = require('../models/Settings');
const { resolveBrevoApiKey, sendTransactionalSMS } = require('./brevoService');
const { resolveMobileSasaToken, sendMobileSasaSMS } = require('./mobileSasaService');
const { getTwilioConfig, sendTwilioSMS } = require('./twilioService');
const { logCommunication } = require('./logCommunication');

/**
 * Unified Multi-Provider SMS Dispatcher:
 * - Twilio (primary when configured: OTPs on login/signup, reminders, broadcasts, test SMS)
 * - MobileSasa (secondary fallback)
 * - Brevo SMS (tertiary fallback; Brevo remains primary for Email)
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
    return { success: true, simulated: true, provider: 'twilio' };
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
    process.env.SMS_PROVIDER || settings?.integrations?.sms?.provider || 'twilio'
  ).toLowerCase();

  const twilioCfg = getTwilioConfig();
  const mobileSasaToken = resolveMobileSasaToken(
    process.env.MOBILESASA_API_TOKEN || settings?.integrations?.sms?.apiToken
  );
  const brevoApiKey = resolveBrevoApiKey(
    process.env.BREVO_API_KEY || settings?.integrations?.email?.brevo?.apiKey
  );

  // 1. Twilio Primary SMS Delivery
  if (twilioCfg.isConfigured && !['mobilesasa_only', 'brevo_only'].includes(configuredProvider)) {
    try {
      const result = await sendTwilioSMS({ phone, message });
      console.log(`📱 SMS sent via Twilio to ${phone} [SID: ${result?.sid || 'ok'}]`);
      if (!skipCommunicationLog) {
        logCommunication({
          type: 'sms',
          phone,
          subject: commMeta?.title || 'SMS Notification',
          message,
          status: 'delivered',
          provider: 'twilio',
          providerMessageId: result?.sid || '',
          charge: 0.80,
          commMeta
        });
      }
      return { success: true, provider: 'twilio', messageId: result?.sid || '', result };
    } catch (err) {
      const errMsg = err.response?.data?.message || err.message;
      console.warn(`⚠️ Twilio SMS failed (${errMsg}), checking fallback SMS providers...`);
      if (!mobileSasaToken && !brevoApiKey) {
        if (!skipCommunicationLog) {
          logCommunication({
            type: 'sms',
            phone,
            subject: commMeta?.title || 'SMS Notification',
            message,
            status: 'failed',
            provider: 'twilio',
            errorMessage: errMsg,
            commMeta
          });
        }
        return { success: false, provider: 'twilio', error: errMsg };
      }
    }
  }

  // 2. MobileSasa SMS Delivery / Fallback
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
      if (!brevoApiKey) {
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

  // 3. Brevo Transactional SMS Fallback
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

  console.warn('⚠️ No SMS provider configured (TWILIO / MOBILESASA / BREVO): SMS simulated cleanly without crash.');
  return {
    success: false,
    simulated: true,
    provider: 'twilio',
    reason: 'TWILIO_ACCOUNT_SID / SMS provider not configured'
  };
};

module.exports = sendSMS;
