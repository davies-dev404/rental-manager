const mongoose = require('mongoose');

const blogPostSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  slug: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
  excerpt: { type: String, default: '', trim: true },
  content: { type: String, required: true },
  coverImage: { type: String, default: '' },
  category: {
    type: String,
    default: 'Technology',
    trim: true,
    index: true
  },
  tags: { type: [String], default: [] },
  platform: {
    type: String,
    enum: ['afrinextech', 'makaziflow', 'all'],
    default: 'afrinextech',
    index: true
  },
  authorName: { type: String, default: 'AfriNexTech Editorial' },
  authorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  status: {
    type: String,
    enum: ['draft', 'published', 'archived'],
    default: 'draft',
    index: true
  },
  featured: { type: Boolean, default: false, index: true },
  readTimeMinutes: { type: Number, default: 3 },
  viewsCount: { type: Number, default: 0 },
  seoTitle: { type: String, default: '' },
  seoDescription: { type: String, default: '' },
  publishedAt: { type: Date, index: true },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

blogPostSchema.index({ status: 1, featured: -1, publishedAt: -1 });
blogPostSchema.index({ platform: 1, status: 1, publishedAt: -1 });

module.exports = mongoose.model('BlogPost', blogPostSchema);
