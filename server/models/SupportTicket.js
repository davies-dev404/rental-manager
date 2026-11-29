const mongoose = require('mongoose');

const ticketResponseSchema = new mongoose.Schema({
  authorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  authorName: { type: String, default: 'Support Team' },
  authorRole: { type: String, default: 'user' },
  channel: {
    type: String,
    enum: ['web_chat', 'email', 'whatsapp', 'phone_call', 'internal_note'],
    default: 'email'
  },
  message: { type: String, required: true },
  isInternalNote: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now }
}, { _id: true });

const supportTicketSchema = new mongoose.Schema({
  ticketNumber: { type: String, required: true, unique: true, index: true },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true },
  name: { type: String, required: true, trim: true },
  email: { type: String, default: '', trim: true, lowercase: true },
  phone: { type: String, default: '' },
  subject: { type: String, required: true, trim: true },
  category: {
    type: String,
    enum: ['general', 'billing', 'payments', 'technical', 'account', 'complaint', 'bug', 'feature_request', 'demo_request', 'landing_inquiry'],
    default: 'general',
    index: true
  },
  source: {
    type: String,
    enum: ['app_support', 'landing_page', 'afrinextech_platform', 'api_webhook'],
    default: 'app_support',
    index: true
  },
  contactChannel: {
    type: String,
    enum: ['web_form', 'email', 'whatsapp', 'phone_call', 'in_app'],
    default: 'web_form',
    index: true
  },
  contactDirection: {
    type: String,
    enum: ['inbound', 'outbound'],
    default: 'inbound'
  },
  platform: {
    type: String,
    default: 'makaziflow',
    trim: true,
    lowercase: true,
    index: true
  },
  platformLabel: { type: String, default: 'MakaziFlow', trim: true },
  externalReference: { type: String, default: '', trim: true },
  organizationRole: { type: String, default: '' },
  unitsEstimate: { type: String, default: '' },
  priority: {
    type: String,
    enum: ['low', 'medium', 'high', 'urgent'],
    default: 'medium',
    index: true
  },
  status: {
    type: String,
    enum: ['open', 'in_progress', 'pending', 'resolved', 'closed'],
    default: 'open',
    index: true
  },
  message: { type: String, required: true },
  replyToken: { type: String, default: '', index: true },
  assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true },
  responses: [ticketResponseSchema],
  firstRespondedAt: { type: Date },
  resolvedAt: { type: Date },
  closedAt: { type: Date },
  createdAt: { type: Date, default: Date.now, index: true },
  updatedAt: { type: Date, default: Date.now }
});

supportTicketSchema.index({ status: 1, priority: -1, createdAt: -1 });

module.exports = mongoose.model('SupportTicket', supportTicketSchema);
