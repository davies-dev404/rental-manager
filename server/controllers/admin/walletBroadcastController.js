const crypto = require('crypto');
const User = require('../../models/User');
const AdminLog = require('../../models/AdminLog');
const CommunicationWallet = require('../../models/CommunicationWallet');
const WalletLedger = require('../../models/WalletLedger');
const LandlordPaymentConfig = require('../../models/LandlordPaymentConfig');
const LandlordSubscription = require('../../models/LandlordSubscription');
const sendEmail = require('../../utils/sendEmail');
const sendSMS = require('../../utils/sendSMS');
const { getJwtSecret } = require('../../middleware/securityMiddleware');
const { logAdminAction } = require('../../utils/auditLogger');

function getEncryptionKey() {
  return crypto.createHash('sha256').update(String(getJwtSecret())).digest();
}

function encryptSecret(plainText) {
  const clean = String(plainText || '').trim();
  if (!clean) return '';
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', getEncryptionKey(), iv);
  const encrypted = Buffer.concat([cipher.update(clean, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString('hex')}:${tag.toString('hex')}:${encrypted.toString('hex')}`;
}

function decryptSecret(payload) {
  const raw = String(payload || '').trim();
  if (!raw || !raw.includes(':')) return '';
  const [ivHex, tagHex, dataHex] = raw.split(':');
  if (!ivHex || !tagHex || !dataHex) return '';
  const decipher = crypto.createDecipheriv('aes-256-gcm', getEncryptionKey(), Buffer.from(ivHex, 'hex'));
  decipher.setAuthTag(Buffer.from(tagHex, 'hex'));
  return Buffer.concat([decipher.update(Buffer.from(dataHex, 'hex')), decipher.final()]).toString('utf8');
}

exports.listWalletsAndGateways = async (req, res) => {
  try {
    const search = String(req.query.search || '').trim();
    const userFilter = { role: { $in: ['landlord', 'admin', 'manager'] } };
    if (search) {
      userFilter.$or = [
        { name: new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i') },
        { email: new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i') },
        { companyName: new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i') }
      ];
    }

    const [landlords, wallets, configs, recentLedger] = await Promise.all([
      User.find(userFilter)
        .select('name email phone companyName accountStatus')
        .sort({ createdAt: -1 })
        .limit(50)
        .lean(),
      CommunicationWallet.find().lean(),
      LandlordPaymentConfig.find()
        .select('landlordId gatewayType environment shortcode callbackStatus lastVerificationMessage lastVerifiedAt')
        .lean(),
      WalletLedger.find()
        .populate('landlordId', 'name email')
        .sort({ createdAt: -1 })
        .limit(40)
        .lean()
    ]);

    const walletMap = new Map(wallets.map((w) => [String(w.landlordId), w]));
    const configMap = new Map(configs.map((c) => [String(c.landlordId), c]));

    const items = landlords.map((l) => ({
      landlord: l,
      wallet: walletMap.get(String(l._id)) || {
        smsBalance: 0,
        whatsappBalance: 0,
        lowBalanceThreshold: 25
      },
      paymentConfig: configMap.get(String(l._id)) || null
    }));

    return res.json({ items, recentLedger });
  } catch (err) {
    console.error('listWalletsAndGateways error:', err);
    return res.status(500).json({ message: 'Failed to load wallets and payment configs' });
  }
};

exports.creditWallet = async (req, res) => {
  try {
    const { landlordId } = req.params;
    const channel = req.body?.channel === 'whatsapp' ? 'whatsapp' : 'sms';
    const type = ['topup', 'bonus'].includes(req.body?.type) ? req.body.type : 'topup';
    const units = Math.max(1, Math.floor(Number(req.body?.units || 0)));
    const referenceId = String(req.body?.referenceId || '').trim();
    const note = String(req.body?.note || '').trim();

    if (!Number.isFinite(units) || units <= 0) {
      return res.status(400).json({ message: 'Units must be a positive number.' });
    }

    const landlord = await User.findById(landlordId).select('name email').lean();
    if (!landlord) {
      return res.status(404).json({ message: 'Landlord not found.' });
    }

    const incField = channel === 'whatsapp' ? { whatsappBalance: units } : { smsBalance: units };
    const wallet = await CommunicationWallet.findOneAndUpdate(
      { landlordId },
      { $inc: incField, $setOnInsert: { landlordId, lowBalanceThreshold: 25 } },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    const ledger = await WalletLedger.create({
      walletId: wallet._id,
      landlordId,
      type,
      channel,
      units,
      referenceId,
      note: note || `${type === 'bonus' ? 'Bonus' : 'Manual topup'} via Msimamizi`
    });

    await logAdminAction({
      req,
      admin: req.user,
      action: 'MSIMAMIZI_WALLET_CREDITED',
      category: 'billing',
      targetType: 'CommunicationWallet',
      targetId: String(wallet._id),
      details: `Credited ${units} ${channel.toUpperCase()} units to ${landlord.email} (${type})`,
      status: 'success'
    });

    return res.json({ wallet, ledger });
  } catch (err) {
    console.error('creditWallet error:', err);
    return res.status(500).json({ message: 'Failed to credit wallet' });
  }
};

exports.savePaymentConfig = async (req, res) => {
  try {
    const { landlordId } = req.params;
    const gatewayType = ['paybill', 'till', 'bank_direct'].includes(req.body?.gatewayType)
      ? req.body.gatewayType
      : 'paybill';
    const environment = req.body?.environment === 'sandbox' ? 'sandbox' : 'production';
    const shortcode = String(req.body?.shortcode || '').trim();
    if (!shortcode) {
      return res.status(400).json({ message: 'Shortcode / Paybill / Till number is required.' });
    }

    const update = {
      landlordId,
      gatewayType,
      environment,
      shortcode,
      callbackStatus: 'pending'
    };
    if (req.body?.consumerKey) update.consumerKeyEncrypted = encryptSecret(req.body.consumerKey);
    if (req.body?.consumerSecret) update.consumerSecretEncrypted = encryptSecret(req.body.consumerSecret);
    if (req.body?.passkey) update.passkeyEncrypted = encryptSecret(req.body.passkey);

    const config = await LandlordPaymentConfig.findOneAndUpdate(
      { landlordId },
      { $set: update },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    ).select('landlordId gatewayType environment shortcode callbackStatus lastVerifiedAt');

    await logAdminAction({
      req,
      admin: req.user,
      action: 'MSIMAMIZI_PAYMENT_CONFIG_SAVED',
      category: 'billing',
      targetType: 'LandlordPaymentConfig',
      targetId: String(config._id),
      details: `Saved ${gatewayType} (${shortcode}) configuration for landlord ${landlordId}`,
      status: 'success'
    });

    return res.json({ config });
  } catch (err) {
    console.error('savePaymentConfig error:', err);
    return res.status(500).json({ message: 'Failed to save payment configuration' });
  }
};

exports.testDarajaConnection = async (req, res) => {
  try {
    const { landlordId } = req.params;
    const config = await LandlordPaymentConfig.findOne({ landlordId });
    if (!config) {
      return res.status(404).json({ message: 'No M-Pesa gateway config found for this landlord.' });
    }

    const consumerKey = decryptSecret(config.consumerKeyEncrypted);
    const consumerSecret = decryptSecret(config.consumerSecretEncrypted);
    if (!consumerKey || !consumerSecret) {
      config.callbackStatus = 'failed';
      config.lastVerificationMessage = 'Missing Consumer Key or Consumer Secret.';
      await config.save();
      return res.status(400).json({ message: config.lastVerificationMessage, config });
    }

    const baseUrl =
      config.environment === 'sandbox'
        ? 'https://sandbox.safaricom.co.ke'
        : 'https://api.safaricom.co.ke';
    const authHeader = Buffer.from(`${consumerKey}:${consumerSecret}`).toString('base64');

    const response = await fetch(`${baseUrl}/oauth/v1/generate?grant_type=client_credentials`, {
      method: 'GET',
      headers: { Authorization: `Basic ${authHeader}` }
    });
    const data = await response.json().catch(() => ({}));

    if (response.ok && data?.access_token) {
      config.callbackStatus = 'verified';
      config.lastVerifiedAt = new Date();
      config.lastVerificationMessage = `Daraja OAuth verified (${config.environment})`;
      await config.save();

      await logAdminAction({
        req,
        admin: req.user,
        action: 'MSIMAMIZI_DARAJA_VERIFIED',
        category: 'billing',
        targetType: 'LandlordPaymentConfig',
        targetId: String(config._id),
        details: `Verified Daraja connection for shortcode ${config.shortcode}`,
        status: 'success'
      });

      return res.json({
        verified: true,
        message: config.lastVerificationMessage,
        config: {
          _id: config._id,
          shortcode: config.shortcode,
          callbackStatus: config.callbackStatus,
          lastVerifiedAt: config.lastVerifiedAt,
          lastVerificationMessage: config.lastVerificationMessage
        }
      });
    }

    config.callbackStatus = 'failed';
    config.lastVerificationMessage = data?.errorMessage || `Daraja returned HTTP ${response.status}`;
    await config.save();
    return res.status(400).json({
      verified: false,
      message: config.lastVerificationMessage,
      config
    });
  } catch (err) {
    console.error('testDarajaConnection error:', err);
    return res.status(502).json({ message: `Daraja check failed: ${err.message}` });
  }
};

exports.listBroadcastHistory = async (req, res) => {
  try {
    const logs = await AdminLog.find({ action: 'MSIMAMIZI_BROADCAST_SENT' })
      .sort({ createdAt: -1 })
      .limit(30)
      .lean();
    return res.json({ broadcasts: logs });
  } catch (err) {
    console.error('listBroadcastHistory error:', err);
    return res.status(500).json({ message: 'Failed to load broadcast history' });
  }
};

exports.sendBroadcast = async (req, res) => {
  try {
    const audience = ['all_landlords', 'active_paid', 'past_due_trials'].includes(req.body?.audience)
      ? req.body.audience
      : 'all_landlords';
    const channel = ['email', 'sms', 'both'].includes(req.body?.channel) ? req.body.channel : 'email';
    const subject = String(req.body?.subject || '').trim();
    const message = String(req.body?.message || '').trim();

    if (!message) {
      return res.status(400).json({ message: 'Broadcast message body is required.' });
    }
    if ((channel === 'email' || channel === 'both') && !subject) {
      return res.status(400).json({ message: 'Email subject is required for email broadcasts.' });
    }

    let recipients = [];
    if (audience === 'all_landlords') {
      recipients = await User.find({ role: { $in: ['landlord', 'admin', 'manager'] }, accountStatus: 'active' })
        .select('name email phone')
        .limit(250)
        .lean();
    } else {
      const statusFilter = audience === 'active_paid' ? ['active'] : ['trial', 'grace_period', 'expired'];
      const subs = await LandlordSubscription.find({ status: { $in: statusFilter } })
        .distinct('landlordId');
      recipients = await User.find({ _id: { $in: subs }, accountStatus: 'active' })
        .select('name email phone')
        .limit(250)
        .lean();
    }

    let emailCount = 0;
    let smsCount = 0;
    for (const r of recipients) {
      if ((channel === 'email' || channel === 'both') && r.email) {
        try {
          await sendEmail({
            email: r.email,
            toName: r.name,
            subject,
            message: `<p>Hello ${r.name || 'Landlord'},</p><p>${message.replace(/\n/g, '<br/>')}</p>`
          });
          emailCount++;
        } catch {}
      }
      if ((channel === 'sms' || channel === 'both') && r.phone) {
        try {
          const smsRes = await sendSMS({ phone: r.phone, message });
          if (smsRes?.success) smsCount++;
        } catch {}
      }
    }

    await logAdminAction({
      req,
      admin: req.user,
      action: 'MSIMAMIZI_BROADCAST_SENT',
      category: 'communication',
      targetType: 'Broadcast',
      details: `Audience: ${audience} | Channel: ${channel} | Subject: ${subject || 'SMS'} | Sent Emails: ${emailCount}, SMS: ${smsCount}`,
      status: 'success'
    });

    return res.json({
      message: `Broadcast dispatched to ${recipients.length} recipient(s) (Emails: ${emailCount}, SMS: ${smsCount}).`,
      recipientCount: recipients.length,
      emailCount,
      smsCount
    });
  } catch (err) {
    console.error('sendBroadcast error:', err);
    return res.status(500).json({ message: 'Failed to send broadcast' });
  }
};
