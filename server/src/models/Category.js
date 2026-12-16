const mongoose = require('mongoose');

const categorySchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    name: { type: String, required: true, trim: true, minlength: 1, maxlength: 40 },
    color: { type: String, default: '#8174D9', match: /^#[0-9a-fA-F]{6}$/ },
  },
  { timestamps: true }
);
categorySchema.index({ owner: 1, name: 1 }, { unique: true });
categorySchema.set('toJSON', { transform: (d, r) => { delete r.__v; return r; } });

module.exports = mongoose.model('Category', categorySchema);
