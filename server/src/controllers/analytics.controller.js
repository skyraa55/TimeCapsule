const asyncHandler = require('../utils/asyncHandler');
const { ok } = require('../utils/response');
const analytics = require('../services/analytics.service');

exports.overview = asyncHandler(async (req, res) => ok(res, await analytics.overview(req.user)));
exports.activity = asyncHandler(async (req, res) => {
  const days = Math.min(Math.max(parseInt(req.query.days, 10) || 7, 1), 90);
  return ok(res, await analytics.activity(req.user, days));
});
