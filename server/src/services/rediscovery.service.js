const KnowledgeItem = require('../models/KnowledgeItem');
const activity = require('./activity.service');
const { startOfDay } = require('../utils/time');

const LIMIT = 3;
const DISMISS_DAYS = 7;

// Up to 3 items for today. The set is stable for the user's whole day (reloading
// the dashboard does not reshuffle it) and rotates tomorrow.
exports.today = async (user) => {
  const tz = user.preferences?.timezone || 'UTC';
  const now = new Date();
  const dayStart = startOfDay(now, tz);
  const base = { owner: user._id, status: 'active' };
  const populate = { path: 'category', select: 'name color' };

  const alreadyServed = await KnowledgeItem.find({
    ...base,
    lastResurfacedAt: { $gte: dayStart },
    $or: [{ dismissedUntil: null }, { dismissedUntil: { $lte: now } }],
  }).populate(populate).sort({ lastResurfacedAt: 1, createdAt: 1 }).limit(LIMIT);

  if (alreadyServed.length >= LIMIT) return alreadyServed;

  // Fill the remaining slots: never-reviewed first, then least recently shown, oldest first.
  const need = LIMIT - alreadyServed.length;
  const skipIds = alreadyServed.map((i) => i._id);
  const candidates = await KnowledgeItem.find({
    ...base,
    _id: { $nin: skipIds },
    lastResurfacedAt: { $not: { $gte: dayStart } },
    $or: [{ dismissedUntil: null }, { dismissedUntil: { $lte: now } }],
  })
    .populate(populate)
    .sort({ reviewCount: 1, lastResurfacedAt: 1, createdAt: 1 })
    .limit(need);

  if (candidates.length) {
    await KnowledgeItem.updateMany({ _id: { $in: candidates.map((c) => c._id) }, owner: user._id }, { $set: { lastResurfacedAt: now } });
    candidates.forEach((c) => { c.lastResurfacedAt = now; });
    await Promise.all(candidates.map((c) => activity.log(user._id, 'resurfaced', c)));
  }
  return [...alreadyServed, ...candidates];
};

exports.dismiss = async (ownerId, item) => {
  item.dismissedUntil = new Date(Date.now() + DISMISS_DAYS * 24 * 60 * 60 * 1000);
  await item.save();
  return item;
};
