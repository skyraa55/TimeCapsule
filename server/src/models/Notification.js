const mongoose = require('mongoose');

const { ObjectId } = mongoose.Schema.Types;

const notificationSchema = new mongoose.Schema(
  {
    owner: { type: ObjectId, ref: 'User', required: true },
    type: { type: String, enum: ['reminder', 'capsule_unlocked', 'system'], required: true },
    title: { type: String, required: true, maxlength: 200 },
    message: { type: String, maxlength: 500, default: '' },
    item: { type: ObjectId, ref: 'KnowledgeItem' },
    reminder: { type: ObjectId, ref: 'Reminder' },
    capsule: { type: ObjectId, ref: 'Capsule' },
    // e.g. "reminder:<id>:<occurrence>". The unique index makes notification
    // creation idempotent: the same event can never produce two notifications.
    dedupeKey: { type: String, required: true },
    readAt: { type: Date, default: null },
  },
  { timestamps: true }
);
notificationSchema.index({ owner: 1, dedupeKey: 1 }, { unique: true });
notificationSchema.index({ owner: 1, readAt: 1, createdAt: -1 });
notificationSchema.set('toJSON', { transform: (d, r) => { delete r.__v; return r; } });

module.exports = mongoose.model('Notification', notificationSchema);
