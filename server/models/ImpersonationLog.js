const mongoose = require('mongoose');

const impersonationLogSchema = new mongoose.Schema(
  {
    adminUserId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    adminEmail: { type: String, required: true, trim: true },
    adminName: { type: String, required: true, trim: true },
    targetLandlordId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    targetLandlordEmail: { type: String, required: true, trim: true },
    targetLandlordName: { type: String, required: true, trim: true },
    reason: { type: String, required: true, trim: true, maxlength: 500 },
    ipAddress: { type: String, default: '' },
    startedAt: { type: Date, default: Date.now, index: true },
    expiresAt: { type: Date, required: true },
    endedAt: { type: Date, default: null },
    status: {
      type: String,
      enum: ['active', 'ended', 'expired'],
      default: 'active',
      index: true
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model('ImpersonationLog', impersonationLogSchema);
