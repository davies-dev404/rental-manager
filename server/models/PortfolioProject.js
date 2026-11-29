const mongoose = require('mongoose');

const portfolioProjectSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  slug: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
  tagline: { type: String, default: '', trim: true },
  summary: { type: String, default: '', trim: true },
  description: { type: String, required: true },
  clientName: { type: String, default: 'AfriNexTech Internal', trim: true },
  category: {
    type: String,
    default: 'SaaS Platform',
    trim: true,
    index: true
  },
  status: {
    type: String,
    enum: ['live', 'in_development', 'upcoming', 'archived'],
    default: 'live',
    index: true
  },
  isPublished: { type: Boolean, default: true, index: true },
  featured: { type: Boolean, default: false, index: true },
  sortOrder: { type: Number, default: 0, index: true },
  liveUrl: { type: String, default: '' },
  repoUrl: { type: String, default: '' },
  coverImage: { type: String, default: '' },
  techStack: { type: [String], default: [] },
  metricsHighlight: { type: String, default: '' },
  completedAt: { type: Date },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

portfolioProjectSchema.index({ isPublished: 1, featured: -1, sortOrder: 1, createdAt: -1 });

module.exports = mongoose.model('PortfolioProject', portfolioProjectSchema);
