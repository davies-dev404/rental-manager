const mongoose = require('mongoose');

const landlordPaymentConfigSchema = new mongoose.Schema(
  {
    landlordId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
      index: true
    },
    gatewayType: {
      type: String,
      enum: ['paybill', 'till', 'bank_direct'],
      default: 'paybill'
    },
    environment: {
      type: String,
      enum: ['sandbox', 'production'],
      default: 'production'
    },
    shortcode: { type: String, required: true, trim: true },
    consumerKeyEncrypted: { type: String, default: '' },
    consumerSecretEncrypted: { type: String, default: '' },
    passkeyEncrypted: { type: String, default: '' },
    callbackStatus: {
      type: String,
      enum: ['pending', 'verified', 'failed'],
      default: 'pending',
      index: true
    },
    lastVerificationMessage: { type: String, default: '' },
    lastVerifiedAt: { type: Date, default: null }
  },
  { timestamps: true }
);

module.exports = mongoose.model('LandlordPaymentConfig', landlordPaymentConfigSchema);
