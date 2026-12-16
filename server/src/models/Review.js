const mongoose = require('mongoose');

const { ObjectId } = mongoose.Schema.Types;

const reviewSchema = new mongoose.Schema(
  {
    owner: { type: ObjectId, ref: 'User', required: true },
    item: { type: ObjectId, ref: 'KnowledgeItem', required: true },
    rating: { type: String, enum: ['easy', 'difficult', 'forgotten'], required: true },
    intervalDays: { type: Number, required: true },
    reviewedAt: { type: Date, default: Date.now },
    nextReviewAt: { type: Date, required: true },
  },
  { timestamps: true }
);
reviewSchema.index({ owner: 1, reviewedAt: -1 });
reviewSchema.index({ owner: 1, item: 1, reviewedAt: -1 });
reviewSchema.set('toJSON', { transform: (d, r) => { delete r.__v; return r; } });

module.exports = mongoose.model('Review', reviewSchema);
