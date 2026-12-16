const sanitizeHtml = require('sanitize-html');
const KnowledgeItem = require('../models/KnowledgeItem');
const Category = require('../models/Category');
const Tag = require('../models/Tag');
const Reminder = require('../models/Reminder');
const Review = require('../models/Review');
const env = require('../config/env');
const ApiError = require('../utils/ApiError');
const escapeRegex = require('../utils/escapeRegex');
const { parsePagination, pageMeta } = require('../utils/pagination');
const activity = require('./activity.service');
const uploads = require('./upload.service');
const { detect } = require('../utils/fileType');
const path = require('path');

const EDITABLE = ['title', 'description', 'content', 'type', 'url', 'category', 'tags', 'priority', 'personalContext'];

const cleanHtml = (html) =>
  sanitizeHtml(html, {
    allowedTags: ['p', 'br', 'b', 'strong', 'i', 'em', 'u', 's', 'h1', 'h2', 'h3', 'ul', 'ol', 'li', 'blockquote', 'code', 'pre', 'a', 'hr'],
    allowedAttributes: { a: ['href', 'target', 'rel'] },
    allowedSchemes: ['http', 'https', 'mailto'],
    transformTags: { a: sanitizeHtml.simpleTransform('a', { rel: 'noopener noreferrer', target: '_blank' }) },
  });

const stripHtml = (html) => sanitizeHtml(html, { allowedTags: [], allowedAttributes: {} }).trim();

function pick(body) {
  const data = {};
  EDITABLE.forEach((k) => {
    if (body[k] !== undefined) data[k] = body[k];
  });
  if (data.content) data.content = cleanHtml(data.content);
  if (data.category === null || data.category === '') data.category = null;
  return data;
}

async function assertOwnCategory(ownerId, categoryId) {
  if (!categoryId) return;
  const exists = await Category.exists({ _id: categoryId, owner: ownerId });
  if (!exists) throw ApiError.badRequest('Category not found');
}

async function syncTags(ownerId, tags = []) {
  await Promise.all(
    tags.map((name) =>
      Tag.updateOne({ owner: ownerId, name }, { $setOnInsert: { owner: ownerId, name } }, { upsert: true }).catch((e) => {
        if (e.code !== 11000) throw e; // a parallel request created it first: fine
      })
    )
  );
}

function deriveTitle(data) {
  if (data.title) return data.title;
  const fromContent = data.content ? stripHtml(data.content).slice(0, 60) : '';
  return fromContent || data.url || 'Untitled';
}

exports.create = async (ownerId, body) => {
  const data = pick(body);
  await assertOwnCategory(ownerId, data.category);
  data.title = deriveTitle(data);
  // New items enter the review queue straight away so they are not forgotten.
  data.nextReviewAt = new Date();
  const item = await KnowledgeItem.create({ ...data, owner: ownerId });
  await syncTags(ownerId, item.tags);
  await activity.log(ownerId, 'created', item);
  return item;
};

exports.findOwned = async (ownerId, id, { includeDeleted = true } = {}) => {
  const filter = { _id: id, owner: ownerId };
  if (!includeDeleted) filter.status = { $ne: 'deleted' };
  const item = await KnowledgeItem.findOne(filter);
  if (!item) throw ApiError.notFound('Item not found'); // same answer for "missing" and "not yours"
  return item;
};

exports.update = async (ownerId, id, body) => {
  const item = await exports.findOwned(ownerId, id, { includeDeleted: false });
  const data = pick(body);
  if (data.category !== undefined) await assertOwnCategory(ownerId, data.category);
  if (data.title === '') delete data.title;
  item.set(data);
  await item.save();
  await syncTags(ownerId, item.tags);
  await activity.log(ownerId, 'updated', item);
  return item;
};

exports.archive = async (ownerId, id) => {
  const item = await exports.findOwned(ownerId, id, { includeDeleted: false });
  if (item.status === 'archived') throw ApiError.conflict('Item is already archived');
  item.status = 'archived';
  item.archivedAt = new Date();
  await item.save();
  await activity.log(ownerId, 'archived', item);
  return item;
};

exports.restore = async (ownerId, id) => {
  const item = await exports.findOwned(ownerId, id);
  if (item.status === 'active') throw ApiError.conflict('Item is not archived or deleted');
  const from = item.status;
  item.status = 'active';
  item.archivedAt = undefined;
  item.deletedAt = undefined;
  await item.save();
  await activity.log(ownerId, 'restored', item, { from });
  return item;
};

exports.remove = async (ownerId, id, permanent = false) => {
  const item = await exports.findOwned(ownerId, id);
  if (!permanent) {
    if (item.status === 'deleted') throw ApiError.conflict('Item is already in the recycle bin');
    item.status = 'deleted';
    item.deletedAt = new Date();
    await item.save();
    await activity.log(ownerId, 'deleted', item, { permanent: false });
    return { permanent: false, item };
  }
  await activity.log(ownerId, 'deleted', item, { permanent: true });
  // Remove stored files too (best effort: a failed cloud delete must not block the user).
  await Promise.all(
    item.attachments.filter((a) => a.publicId).map((a) => uploads.destroy(a.publicId, a.resourceType).catch((e) => console.error('Cloud delete failed:', e.message)))
  );
  await Promise.all([
    KnowledgeItem.deleteOne({ _id: item._id, owner: ownerId }),
    KnowledgeItem.updateMany({ owner: ownerId, related: item._id }, { $pull: { related: item._id } }),
    Reminder.deleteMany({ owner: ownerId, item: item._id }),
    Review.deleteMany({ owner: ownerId, item: item._id }),
  ]);
  return { permanent: true };
};

const SORTS = {
  createdAt: { createdAt: 1 },
  '-createdAt': { createdAt: -1 },
  reminderAt: { nextReminderAt: 1, createdAt: -1 },
  '-reminderAt': { nextReminderAt: -1, createdAt: -1 },
  title: { title: 1 },
};

exports.list = async (ownerId, q = {}) => {
  const filter = { owner: ownerId, status: q.status || 'active' };
  if (q.type) filter.type = q.type;
  if (q.priority) filter.priority = q.priority;
  if (q.category) filter.category = q.category;
  if (q.tags) {
    const tags = q.tags.split(',').map((t) => t.trim().toLowerCase()).filter(Boolean);
    if (tags.length) filter.tags = { $all: tags };
  }
  if (q.from || q.to) {
    filter.createdAt = {};
    if (q.from) filter.createdAt.$gte = new Date(q.from);
    if (q.to) filter.createdAt.$lte = new Date(q.to);
  }

  let sort = SORTS[q.sort] || SORTS['-createdAt'];
  const projection = {};
  const search = (q.q || '').trim();
  if (search) {
    if (env.searchMode === 'text') {
      filter.$text = { $search: search };
      projection.score = { $meta: 'textScore' };
      if (!q.sort) sort = { score: { $meta: 'textScore' } };
    } else {
      // Every word must appear in title, description or content (case-insensitive).
      filter.$and = search
        .split(/\s+/)
        .slice(0, 6)
        .map((term) => {
          const rx = new RegExp(escapeRegex(term), 'i');
          return { $or: [{ title: rx }, { description: rx }, { content: rx }] };
        });
    }
  }

  const paging = parsePagination(q);
  const [items, total] = await Promise.all([
    KnowledgeItem.find(filter, projection)
      .select({ content: 0 }) // lists stay light; the detail endpoint returns the full body
      .populate('category', 'name color')
      .sort(sort)
      .skip(paging.skip)
      .limit(paging.limit),
    KnowledgeItem.countDocuments(filter),
  ]);
  return { items, meta: pageMeta(paging, total) };
};

const ALLOWED_UPLOADS = new Set(['application/pdf', 'image/png', 'image/jpeg', 'image/gif', 'image/webp', 'text/plain']);
const MAX_ATTACHMENTS = 5;

exports.addAttachment = async (ownerId, id, file) => {
  if (!uploads.isConfigured()) throw new ApiError(503, 'File uploads are not configured on this server');
  if (!file) throw ApiError.badRequest('Choose a file to upload');
  const item = await exports.findOwned(ownerId, id, { includeDeleted: false });
  if (item.attachments.length >= MAX_ATTACHMENTS) throw ApiError.badRequest(`An item can have at most ${MAX_ATTACHMENTS} attachments`);

  const type = detect(file.buffer);
  if (!type || !ALLOWED_UPLOADS.has(type.mime)) {
    throw ApiError.badRequest('Unsupported file type. Use PDF, PNG, JPG, GIF, WebP or plain text.');
  }
  // Text that looks like markup (SVG, HTML, XML) is refused: a browser could render it and run script.
  if (type.mime === 'text/plain' && /^\s*<[a-z!?]/i.test(file.buffer.slice(0, 512).toString('utf8'))) {
    throw ApiError.badRequest('HTML, SVG and XML files are not supported');
  }
  const base = path.basename(file.originalname || 'file').replace(/[^\w.\- ]+/g, '_').slice(0, 100) || 'file';

  const stored = await uploads.uploadBuffer(file.buffer, { ownerId: String(ownerId), resourceType: type.mime === 'text/plain' ? 'raw' : 'image' });
  item.attachments.push({ url: stored.url, publicId: stored.publicId, resourceType: stored.resourceType, name: base, mimeType: type.mime, size: file.size });
  await item.save();
  await activity.log(ownerId, 'updated', item, { attachmentAdded: base });
  return item;
};

exports.removeAttachment = async (ownerId, id, attachmentId) => {
  const item = await exports.findOwned(ownerId, id, { includeDeleted: false });
  const attachment = item.attachments.id(attachmentId);
  if (!attachment) throw ApiError.notFound('Attachment not found');
  if (attachment.publicId && uploads.isConfigured()) {
    await uploads.destroy(attachment.publicId, attachment.resourceType).catch((e) => console.error('Cloud delete failed:', e.message));
  }
  attachment.deleteOne();
  await item.save();
  return item;
};
