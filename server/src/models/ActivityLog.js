const mongoose = require('mongoose');

const { ObjectId } = mongoose.Schema.Types;

const activityLogSchema = new mongoose.Schema(
  {
    owner: { type: ObjectId, ref: 'User', required: true },
    action: {
      type: String,
      enum: ['created', 'updated', 'reviewed', 'archived', 'restored', 'deleted', 'resurfaced', 'connected'],
      required: true,
    },
    item: { type: ObjectId, ref: 'KnowledgeItem', default: null },
    itemTitle: { type: String, maxlength: 200 }, // snapshot, survives permanent deletion
    category: { type: ObjectId, ref: 'Category', default: null },
    meta: { type: mongoose.Schema.Types.Mixed },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);
activityLogSchema.index({ owner: 1, createdAt: -1 });
activityLogSchema.index({ owner: 1, action: 1, createdAt: -1 });
activityLogSchema.set('toJSON', { transform: (d, r) => { delete r.__v; return r; } });

module.exports = mongoose.model('ActivityLog', activityLogSchema);
