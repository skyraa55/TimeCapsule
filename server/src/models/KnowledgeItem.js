const mongoose = require('mongoose');
const env = require('../config/env');

const { ObjectId } = mongoose.Schema.Types;

const attachmentSchema = new mongoose.Schema(
  {
    url: { type: String, required: true },
    publicId: String,
    resourceType: { type: String, default: 'image' },
    name: String,
    mimeType: String,
    size: Number,
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

const knowledgeItemSchema = new mongoose.Schema(
  {
    owner: { type: ObjectId, ref: 'User', required: true },
    title: { type: String, required: true, trim: true, maxlength: 200 },
    description: { type: String, trim: true, maxlength: 1000, default: '' },
    content: { type: String, maxlength: 50000, default: '' }, // sanitized HTML from the rich editor
    type: { type: String, enum: ['note', 'link', 'idea', 'article', 'document'], default: 'note' },
    url: { type: String, trim: true, maxlength: 2000 },
    category: { type: ObjectId, ref: 'Category', default: null },
    tags: { type: [String], default: [] },
    priority: { type: String, enum: ['low', 'medium', 'high'], default: 'medium' },
    personalContext: { type: String, trim: true, maxlength: 1000, default: '' },
    attachments: { type: [attachmentSchema], default: [] },

    status: { type: String, enum: ['active', 'archived', 'deleted'], default: 'active' },
    archivedAt: Date,
    deletedAt: Date,

    // Knowledge connections: kept symmetric (A lists B and B lists A).
    related: [{ type: ObjectId, ref: 'KnowledgeItem' }],

    // Resurfacing / review state (maintained by reminder + review services).
    nextReminderAt: { type: Date, default: null },
    nextReviewAt: { type: Date, default: null },
    lastReviewedAt: { type: Date, default: null },
    reviewCount: { type: Number, default: 0 },
    lastResurfacedAt: { type: Date, default: null },
    dismissedUntil: { type: Date, default: null },
  },
  { timestamps: true }
);

knowledgeItemSchema.index({ owner: 1, status: 1, createdAt: -1 });
knowledgeItemSchema.index({ owner: 1, status: 1, type: 1 });
knowledgeItemSchema.index({ owner: 1, status: 1, category: 1 });
knowledgeItemSchema.index({ owner: 1, status: 1, tags: 1 });
knowledgeItemSchema.index({ owner: 1, status: 1, nextReviewAt: 1 });
knowledgeItemSchema.index({ owner: 1, status: 1, nextReminderAt: 1 });

if (env.searchMode === 'text') {
  knowledgeItemSchema.index(
    { title: 'text', description: 'text', content: 'text' },
    { weights: { title: 10, description: 5, content: 1 }, name: 'item_text_search' }
  );
}

knowledgeItemSchema.set('toJSON', { transform: (d, r) => { delete r.__v; return r; } });

module.exports = mongoose.model('KnowledgeItem', knowledgeItemSchema);
