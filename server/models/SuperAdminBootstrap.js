const mongoose = require('mongoose');

const superAdminBootstrapSchema = new mongoose.Schema({
  key: {
    type: String,
    default: 'msimamizi_bootstrap',
    unique: true,
    index: true
  },
  initialized: {
    type: Boolean,
    default: false,
    index: true
  },
  initializedAt: {
    type: Date,
    default: null
  },
  superAdminUserId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null
  },
  pendingEmail: {
    type: String,
    default: ''
  },
  setupTokenHash: {
    type: String,
    default: ''
  },
  setupTokenExpires: {
    type: Date,
    default: null
  },
  consumedAt: {
    type: Date,
    default: null
  },
  attemptCount: {
    type: Number,
    default: 0
  },
  lastAttemptAt: {
    type: Date,
    default: null
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('SuperAdminBootstrap', superAdminBootstrapSchema);

