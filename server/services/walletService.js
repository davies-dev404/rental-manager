const CommunicationWallet = require('../models/CommunicationWallet');
const WalletLedger = require('../models/WalletLedger');
const User = require('../models/User');
const sendEmail = require('../utils/sendEmail');

const ALERT_COOLDOWN_MS = 24 * 60 * 60 * 1000;

async function deductCommunicationCredit({ landlordId, channel = 'sms', referenceId = '', note = '' }) {
  if (!landlordId) return null;
  const field = channel === 'whatsapp' ? 'whatsappBalance' : 'smsBalance';

  const wallet = await CommunicationWallet.findOneAndUpdate(
    { landlordId, [field]: { $gt: 0 } },
    { $inc: { [field]: -1 } },
    { new: true }
  );

  if (!wallet) return null;

  await WalletLedger.create({
    walletId: wallet._id,
    landlordId,
    type: 'usage_deduction',
    channel,
    units: -1,
    referenceId: String(referenceId || ''),
    note: note || `Automated ${channel.toUpperCase()} reminder deduction`
  }).catch(() => {});

  if (
    channel === 'sms' &&
    wallet.smsBalance <= (wallet.lowBalanceThreshold ?? 25) &&
    (!wallet.lastLowBalanceAlertAt || Date.now() - new Date(wallet.lastLowBalanceAlertAt).getTime() > ALERT_COOLDOWN_MS)
  ) {
    await CommunicationWallet.updateOne(
      { _id: wallet._id },
      { $set: { lastLowBalanceAlertAt: new Date() } }
    ).catch(() => {});

    const landlord = await User.findById(landlordId).select('name email').lean().catch(() => null);
    if (landlord?.email) {
      await sendEmail({
        email: landlord.email,
        toName: landlord.name,
        subject: 'MakaziFlow — Low SMS Credit Balance Alert',
        message: `<p>Hello ${landlord.name || 'Landlord'},</p><p>Your MakaziFlow SMS credit wallet is running low (<strong>${wallet.smsBalance}</strong> credits remaining, threshold: ${wallet.lowBalanceThreshold}).</p><p>Top up via M-Pesa Paybill or contact MakaziFlow support so your automated rent reminders continue uninterrupted.</p>`
      }).catch(() => {});
    }
  }

  return wallet;
}

module.exports = { deductCommunicationCredit };
