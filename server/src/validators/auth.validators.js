const { body } = require('express-validator');
const { isValidTimezone } = require('../utils/time');

const password = (field = 'password') =>
  body(field)
    .isString().withMessage('Password is required')
    .isLength({ min: 8, max: 128 }).withMessage('Password must be 8-128 characters')
    .matches(/[A-Za-z]/).withMessage('Password must contain a letter')
    .matches(/\d/).withMessage('Password must contain a number');

const email = body('email')
  .isString().withMessage('Email is required')
  .trim()
  .isEmail().withMessage('Enter a valid email address')
  .normalizeEmail({ gmail_remove_dots: false });

exports.register = [
  body('name').isString().trim().isLength({ min: 2, max: 60 }).withMessage('Name must be 2-60 characters'),
  email,
  password(),
];

exports.login = [email, body('password').isString().notEmpty().withMessage('Password is required')];

exports.forgotPassword = [email];

exports.resetPassword = [
  body('token').isString().isLength({ min: 20, max: 200 }).withMessage('Reset token is invalid'),
  password(),
];

exports.updateProfile = [
  body('name').optional().isString().trim().isLength({ min: 2, max: 60 }).withMessage('Name must be 2-60 characters'),
  body('preferences').optional().isObject().withMessage('preferences must be an object'),
  body('preferences.timezone').optional().custom(isValidTimezone).withMessage('Unknown timezone'),
  body('preferences.theme').optional().isIn(['light', 'dark', 'system']).withMessage('Invalid theme'),
  body('preferences.dailyRediscovery').optional().isBoolean().withMessage('Must be true or false'),
  body('preferences.defaultReminderTime').optional().matches(/^([01]\d|2[0-3]):[0-5]\d$/).withMessage('Use HH:MM format'),
];

exports.changePassword = [
  body('currentPassword').isString().notEmpty().withMessage('Current password is required'),
  password('newPassword'),
];
