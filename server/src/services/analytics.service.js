const KnowledgeItem = require('../models/KnowledgeItem');
const ActivityLog = require('../models/ActivityLog');
const Review = require('../models/Review');
const { startOfDay, dayKey } = require('../utils/time');

exports.overview = async (user) => {
  const now = new Date();
  const tz = user.preferences?.timezone || 'UTC';
  const weekStart = new Date(startOfDay(now, tz).getTime() - 6 * 24 * 60 * 60 * 1000);
  const owner = user._id;

  const [totalItems, archivedItems, reviewedItems, dueForReview, savedThisWeek, reviewsThisWeek] = await Promise.all([
    KnowledgeItem.countDocuments({ owner, status: 'active' }),
    KnowledgeItem.countDocuments({ owner, status: 'archived' }),
    KnowledgeItem.countDocuments({ owner, status: 'active', reviewCount: { $gt: 0 } }),
    KnowledgeItem.countDocuments({ owner, status: 'active', nextReviewAt: { $lte: now } }),
    KnowledgeItem.countDocuments({ owner, status: 'active', createdAt: { $gte: weekStart } }),
    Review.countDocuments({ owner, reviewedAt: { $gte: weekStart } }),
  ]);

  return {
    totalItems,
    archivedItems,
    reviewedItems,
    dueForReview,
    savedThisWeek,
    reviewsThisWeek,
    reviewCompletionRate: totalItems ? Math.round((reviewedItems / totalItems) * 100) : 0,
  };
};

// Per-day counts for the last `days` days, bucketed in the user's timezone.
exports.activity = async (user, days = 7) => {
  const tz = user.preferences?.timezone || 'UTC';
  const now = new Date();
  const today = startOfDay(now, tz);
  const since = new Date(today.getTime() - (days - 1) * 24 * 60 * 60 * 1000);

  const logs = await ActivityLog.find({ owner: user._id, createdAt: { $gte: since }, action: { $in: ['created', 'reviewed'] } })
    .select('action createdAt')
    .limit(10000);

  // Build the day list first so empty days still appear (with zeros).
  const buckets = new Map();
  for (let i = 0; i < days; i += 1) {
    const d = new Date(since.getTime() + i * 24 * 60 * 60 * 1000 + 12 * 60 * 60 * 1000); // noon avoids DST edge cases
    buckets.set(dayKey(d, tz), { date: dayKey(d, tz), saved: 0, reviewed: 0 });
  }
  logs.forEach((log) => {
    const bucket = buckets.get(dayKey(log.createdAt, tz));
    if (!bucket) return;
    if (log.action === 'created') bucket.saved += 1;
    else bucket.reviewed += 1;
  });
  return [...buckets.values()];
};
