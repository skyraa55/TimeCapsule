const { body } = require('express-validator');
const { idParam } = require('./common');

const name = body('name').isString().trim().isLength({ min: 1, max: 40 }).withMessage('Name must be 1-40 characters');
const color = body('color').optional().matches(/^#[0-9a-fA-F]{6}$/).withMessage('color must be a hex value like #8174D9');

exports.create = [name, color];
exports.update = [idParam(), body('name').optional().isString().trim().isLength({ min: 1, max: 40 }), color];
exports.id = [idParam()];

exports.renameTag = [
  idParam(),
  body('name').isString().trim().isLength({ min: 1, max: 30 }).withMessage('Tag must be 1-30 characters')
    .not().matches(/[,#]/).withMessage('Tags cannot contain commas or #'),
];
