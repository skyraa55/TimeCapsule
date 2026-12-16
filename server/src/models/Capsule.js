const mongoose = require('mongoose');

const { ObjectId } = mongoose.Schema.Types;

const capsuleEntrySchema = new mongoose.Schema({
  kind: { type: String, enum: ['note', 'idea', 'goal', 'link'], default: 'note' },
  title: { type: String, trim: true, maxlength: 200, required: true },
  body: { type: String, maxlength: 10000, default: '' },
  url: { type: String, trim: true, maxlength: 2000 },
});

const capsuleSchema = new mongoose.Schema(
  {
    owner: { type: ObjectId, ref: 'User', required: true },
    title: { type: String, required: true, trim: true, maxlength: 120 },
    description: { type: String, trim: true, maxlength: 500, default: '' },
    entries: { type: [capsuleEntrySchema], default: [] },
    unlockAt: { type: Date, required: true },
    unlockNotifiedAt: { type: Date, default: null },
  },
  { timestamps: true }
);
capsuleSchema.index({ owner: 1, unlockAt: 1 });
capsuleSchema.index({ unlockAt: 1, unlockNotifiedAt: 1 });
capsuleSchema.set('toJSON', { transform: (d, r) => { delete r.__v; return r; } });

module.exports = mongoose.model('Capsule', capsuleSchema);
