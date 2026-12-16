const Category = require('../models/Category');
const Tag = require('../models/Tag');
const KnowledgeItem = require('../models/KnowledgeItem');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { ok, created } = require('../utils/response');

exports.list = asyncHandler(async (req, res) => {
  const categories = await Category.find({ owner: req.user._id }).sort({ name: 1 }).limit(200);
  // Item counts per category (active items only), computed in one query.
  const counts = await KnowledgeItem.aggregate([
    { $match: { owner: req.user._id, status: 'active', category: { $ne: null } } },
    { $group: { _id: '$category', count: { $sum: 1 } } },
  ]);
  const byId = Object.fromEntries(counts.map((c) => [String(c._id), c.count]));
  return ok(res, categories.map((c) => ({ ...c.toJSON(), itemCount: byId[String(c._id)] || 0 })));
});

exports.create = asyncHandler(async (req, res) => {
  const { name, color } = req.body;
  if (await Category.exists({ owner: req.user._id, name })) throw ApiError.conflict('You already have a category with this name');
  return created(res, await Category.create({ owner: req.user._id, name, color }));
});

exports.update = asyncHandler(async (req, res) => {
  const category = await Category.findOne({ _id: req.params.id, owner: req.user._id });
  if (!category) throw ApiError.notFound('Category not found');
  if (req.body.name && req.body.name !== category.name) {
    if (await Category.exists({ owner: req.user._id, name: req.body.name })) throw ApiError.conflict('You already have a category with this name');
    category.name = req.body.name;
  }
  if (req.body.color) category.color = req.body.color;
  await category.save();
  return ok(res, category);
});

exports.remove = asyncHandler(async (req, res) => {
  const category = await Category.findOne({ _id: req.params.id, owner: req.user._id });
  if (!category) throw ApiError.notFound('Category not found');
  // Items keep existing; they simply become uncategorised.
  await KnowledgeItem.updateMany({ owner: req.user._id, category: category._id }, { $set: { category: null } });
  await category.deleteOne();
  return ok(res, { message: 'Category deleted' });
});

exports.listTags = asyncHandler(async (req, res) => {
  const tags = await Tag.find({ owner: req.user._id }).sort({ name: 1 }).limit(500);
  const counts = await KnowledgeItem.aggregate([
    { $match: { owner: req.user._id, status: 'active' } },
    { $unwind: '$tags' },
    { $group: { _id: '$tags', count: { $sum: 1 } } },
  ]);
  const byName = Object.fromEntries(counts.map((c) => [c._id, c.count]));
  return ok(res, tags.map((t) => ({ ...t.toJSON(), itemCount: byName[t.name] || 0 })));
});

const normalizeTag = (v) => String(v || '').trim().toLowerCase();

exports.renameTag = asyncHandler(async (req, res) => {
  const tag = await Tag.findOne({ _id: req.params.id, owner: req.user._id });
  if (!tag) throw ApiError.notFound('Tag not found');
  const name = normalizeTag(req.body.name);
  if (name === tag.name) return ok(res, { tag, merged: false });

  // Move every item from the old tag to the new one ($addToSet avoids duplicates when an item has both).
  await KnowledgeItem.updateMany({ owner: req.user._id, tags: tag.name }, { $addToSet: { tags: name } });
  await KnowledgeItem.updateMany({ owner: req.user._id, tags: tag.name }, { $pull: { tags: tag.name } });

  const existing = await Tag.findOne({ owner: req.user._id, name });
  if (existing) {
    await tag.deleteOne(); // renaming onto an existing tag merges the two
    return ok(res, { tag: existing, merged: true });
  }
  tag.name = name;
  await tag.save();
  return ok(res, { tag, merged: false });
});

exports.removeTag = asyncHandler(async (req, res) => {
  const tag = await Tag.findOne({ _id: req.params.id, owner: req.user._id });
  if (!tag) throw ApiError.notFound('Tag not found');
  await KnowledgeItem.updateMany({ owner: req.user._id, tags: tag.name }, { $pull: { tags: tag.name } });
  await tag.deleteOne();
  return ok(res, { message: 'Tag deleted' });
});
