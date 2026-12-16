const mongoose = require('mongoose');

const { ObjectId } = mongoose.Schema.Types;

const reminderSchema = new mongoose.Schema(
  {
    owner: { type: ObjectId, ref: 'User', required: true },
    item: { type: ObjectId, ref: 'KnowledgeItem', required: true },
    dueAt: { type: Date, required: true }, // always UTC
    // pending -> processing (claimed by a worker) -> notified -> completed | dismissed
    status: { type: String, enum: ['pending', 'processing', 'notified', 'completed', 'dismissed'], default: 'pending' },
    recurrence: { type: String, enum: ['none', 'daily', 'weekly', 'monthly'], default: 'none' },
    note: { type: String, trim: true, maxlength: 300, default: '' },
    notifiedAt: Date,
    completedAt: Date,
    claimedAt: Date,
    occurrence: { type: Number, default: 1 }, // 1st, 2nd... occurrence of a recurring series
    seriesId: { type: ObjectId }, // shared by all occurrences of one recurring reminder
  },
  { timestamps: true }
);

reminderSchema.index({ status: 1, dueAt: 1 }); // used by the cron job
reminderSchema.index({ owner: 1, status: 1, dueAt: 1 });
reminderSchema.index({ item: 1 });
reminderSchema.set('toJSON', { transform: (d, r) => { delete r.__v; return r; } });

module.exports = mongoose.model('Reminder', reminderSchema);
