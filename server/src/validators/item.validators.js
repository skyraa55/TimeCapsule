const { body, query } = require('express-validator');
const { idParam, pageQuery } = require('./common');

const TYPES = ['note', 'link', 'idea', 'article', 'document'];
const PRIORITIES = ['low', 'medium', 'high'];

// Lower-case, trim, de-duplicate tags.
const normalizeTags = (value) => {
  if (!Array.isArray(value)) return value;
  return [...new Set(value.filter((t) => typeof t === 'string').map((t) => t.trim().toLowerCase()).filter(Boolean))];
};

const fields = (isCreate) => {
  const opt = (chain) => (isCreate ? chain.optional({ nullable: true }) : chain.optional({ nullable: true }));
  return [
    opt(body('title')).isString().trim().isLength({ min: 1, max: 200 }).withMessage('Title must be 1-200 characters'),
    opt(body('description')).isString().isLength({ max: 1000 }).withMessage('Description must be at most 1000 characters'),
    opt(body('content')).isString().isLength({ max: 50000 }).withMessage('Content is too long'),
    opt(body('type')).isIn(TYPES).withMessage(`type must be one of: ${TYPES.join(', ')}`),
    opt(body('url')).isURL({ protocols: ['http', 'https'], require_protocol: true }).withMessage('url must be a valid http(s) link'),
    opt(body('category')).isMongoId().withMessage('category must be a valid id'),
    opt(body('tags')).isArray({ max: 20 }).withMessage('tags must be an array of at most 20 items').bail()
      .customSanitizer(normalizeTags)
      .custom((tags) => tags.every((t) => t.length <= 30)).withMessage('Each tag must be at most 30 characters'),
    opt(body('priority')).isIn(PRIORITIES).withMessage(`priority must be one of: ${PRIORITIES.join(', ')}`),
    opt(body('personalContext')).isString().isLength({ max: 1000 }).withMessage('Personal context must be at most 1000 characters'),
  ];
};

exports.create = [
  ...fields(true),
  // Fast capture: only ONE of title / content / url is required.
  body().custom((b) => {
    if (!(b.title || b.content || b.url)) throw new Error('Provide at least a title, some content, or a url');
    return true;
  }),
  body().custom((b) => {
    if (b.type === 'link' && !b.url) throw new Error('A link item needs a url');
    return true;
  }),
];

exports.update = [idParam(), ...fields(false)];

exports.list = [
  ...pageQuery,
  query('type').optional().isIn(TYPES),
  query('priority').optional().isIn(PRIORITIES),
  query('status').optional().isIn(['active', 'archived', 'deleted']).withMessage('status must be active, archived or deleted'),
  query('category').optional().isMongoId().withMessage('category must be a valid id'),
  query('sort').optional().isIn(['createdAt', '-createdAt', 'reminderAt', '-reminderAt', 'title']).withMessage('Invalid sort'),
  query('from').optional().isISO8601().withMessage('from must be an ISO date'),
  query('to').optional().isISO8601().withMessage('to must be an ISO date'),
  query('q').optional().isString().isLength({ max: 200 }),
  query('tags').optional().isString().isLength({ max: 300 }),
];

exports.search = [
  ...exports.list,
  query('q').isString().trim().isLength({ min: 1, max: 200 }).withMessage('q is required'),
];

exports.id = [idParam()];
exports.remove = [idParam(), query('permanent').optional().isBoolean().withMessage('permanent must be true or false')];
