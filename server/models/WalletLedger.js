const mongoose = require('mongoose');

const walletLedgerSchema = new mongoose.Schema(
  {
    walletId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'CommunicationWallet',
      required: true,
      index: true
    },
    landlordId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    type: {
      type: String,
      enum: ['topup', 'usage_deduction', 'bonus'],
      required: true,
      index: true
    },
    channel: {
      type: String,
      enum: ['sms', 'whatsapp'],
      default: 'sms'
    },
    units: { type: Number, required: true },
    referenceId: { type: String, default: '', trim: true },
    note: { type: String, default: '', trim: true }
  },
  { timestamps: true }
);

walletLedgerSchema.index({ landlordId: 1, createdAt: -1 });

module.exports = mongoose.model('WalletLedger', walletLedgerSchema);
