const mongoose = require('mongoose');

const tagSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    name: { type: String, required: true, trim: true, lowercase: true, maxlength: 30 },
  },
  { timestamps: true }
);
tagSchema.index({ owner: 1, name: 1 }, { unique: true });
tagSchema.set('toJSON', { transform: (d, r) => { delete r.__v; return r; } });

module.exports = mongoose.model('Tag', tagSchema);
