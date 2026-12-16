const User = require('../models/User');
const KnowledgeItem = require('../models/KnowledgeItem');
const asyncHandler = require('../utils/asyncHandler');
const { ok } = require('../utils/response');

// Aggregate counts only. Admins can NOT read anyone's notes.
exports.stats = asyncHandler(async (req, res) => {
  const [users, items] = await Promise.all([User.countDocuments(), KnowledgeItem.countDocuments()]);
  return ok(res, { users, items });
});
