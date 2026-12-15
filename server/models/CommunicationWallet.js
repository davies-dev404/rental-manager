const mongoose = require('mongoose');

const communicationWalletSchema = new mongoose.Schema(
  {
    landlordId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
      index: true
    },
    smsBalance: { type: Number, default: 0, min: 0 },
    whatsappBalance: { type: Number, default: 0, min: 0 },
    lowBalanceThreshold: { type: Number, default: 25, min: 0 },
    lastLowBalanceAlertAt: { type: Date, default: null }
  },
  { timestamps: true }
);

module.exports = mongoose.model('CommunicationWallet', communicationWalletSchema);
