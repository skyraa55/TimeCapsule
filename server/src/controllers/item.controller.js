const asyncHandler = require('../utils/asyncHandler');
const { ok, created } = require('../utils/response');
const items = require('../services/item.service');
const rediscovery = require('../services/rediscovery.service');

exports.list = asyncHandler(async (req, res) => {
  const { items: data, meta } = await items.list(req.user._id, req.query);
  return ok(res, data, meta);
});
exports.create = asyncHandler(async (req, res) => created(res, await items.create(req.user._id, req.body)));
exports.get = asyncHandler(async (req, res) => {
  const item = await items.findOwned(req.user._id, req.params.id);
  await item.populate([
    { path: 'category', select: 'name color' },
    { path: 'related', select: 'title type status', match: { status: { $ne: 'deleted' } } },
  ]);
  return ok(res, item);
});
exports.update = asyncHandler(async (req, res) => ok(res, await items.update(req.user._id, req.params.id, req.body)));
exports.archive = asyncHandler(async (req, res) => ok(res, await items.archive(req.user._id, req.params.id)));
exports.restore = asyncHandler(async (req, res) => ok(res, await items.restore(req.user._id, req.params.id)));
exports.remove = asyncHandler(async (req, res) => {
  const permanent = String(req.query.permanent) === 'true';
  const result = await items.remove(req.user._id, req.params.id, permanent);
  return ok(res, { permanent: result.permanent, message: permanent ? 'Item permanently deleted' : 'Item moved to recycle bin' });
});

exports.rediscover = asyncHandler(async (req, res) => ok(res, await rediscovery.today(req.user)));
exports.dismiss = asyncHandler(async (req, res) => {
  const item = await items.findOwned(req.user._id, req.params.id, { includeDeleted: false });
  return ok(res, await rediscovery.dismiss(req.user._id, item));
});
exports.addAttachment = asyncHandler(async (req, res) => created(res, await items.addAttachment(req.user._id, req.params.id, req.file)));
exports.removeAttachment = asyncHandler(async (req, res) => ok(res, await items.removeAttachment(req.user._id, req.params.id, req.params.attachmentId)));
