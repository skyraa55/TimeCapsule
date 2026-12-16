const crypto = require('crypto');
const User = require('../models/User');
const Category = require('../models/Category');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { ok, created } = require('../utils/response');
const { signToken } = require('../utils/token');
const { sendMail } = require('../utils/mailer');
const env = require('../config/env');

const DEFAULT_CATEGORIES = [
  { name: 'Learning', color: '#8174D9' },
  { name: 'Work', color: '#4F8EF7' },
  { name: 'Ideas', color: '#E0A03A' },
  { name: 'Personal', color: '#4CAF86' },
];

const sha256 = (v) => crypto.createHash('sha256').update(v).digest('hex');

exports.register = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;
  if (await User.exists({ email })) throw ApiError.conflict('An account with this email already exists');

  // Role is never accepted from the client: every public signup is a normal user.
  const user = await User.create({ name, email, password });
  await Category.insertMany(DEFAULT_CATEGORIES.map((c) => ({ ...c, owner: user._id })));
  return created(res, { user, token: signToken({ ...user.toObject(), tokenVersion: 0 }) });
});

exports.login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email }).select('+password +tokenVersion');
  // Same message for unknown email and wrong password (no account enumeration).
  if (!user || !user.isActive || !(await user.comparePassword(password))) {
    throw ApiError.unauthorized('Invalid email or password');
  }
  return ok(res, { user, token: signToken(user) });
});

exports.me = asyncHandler(async (req, res) => ok(res, { user: req.user }));

exports.logout = asyncHandler(async (req, res) => {
  // Bumping tokenVersion invalidates every token issued before now.
  await User.updateOne({ _id: req.user._id }, { $inc: { tokenVersion: 1 } });
  return ok(res, { message: 'Logged out' });
});

exports.updateProfile = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  if (req.body.name) user.name = req.body.name;
  if (req.body.preferences) {
    Object.entries(req.body.preferences).forEach(([k, v]) => {
      if (['timezone', 'theme', 'dailyRediscovery', 'defaultReminderTime'].includes(k)) user.preferences[k] = v;
    });
  }
  await user.save();
  return ok(res, { user });
});

exports.changePassword = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).select('+password +tokenVersion');
  if (!(await user.comparePassword(req.body.currentPassword))) throw ApiError.badRequest('Current password is incorrect');
  user.password = req.body.newPassword;
  user.tokenVersion = (user.tokenVersion || 0) + 1;
  await user.save();
  return ok(res, { user, token: signToken(user) });
});

exports.forgotPassword = asyncHandler(async (req, res) => {
  const user = await User.findOne({ email: req.body.email });
  if (user && user.isActive) {
    const token = crypto.randomBytes(32).toString('hex');
    user.passwordResetToken = sha256(token); // only the hash is stored
    user.passwordResetExpires = new Date(Date.now() + 30 * 60 * 1000);
    await user.save({ validateBeforeSave: false });
    const link = `${env.clientUrls[0]}/reset-password?token=${token}`;
    await sendMail({ to: user.email, subject: 'Reset your TimeCapsule password', text: `Use this link within 30 minutes: ${link}` });
  }
  // Identical response whether or not the account exists.
  return ok(res, { message: 'If an account exists for that email, a reset link has been sent.' });
});

exports.resetPassword = asyncHandler(async (req, res) => {
  const user = await User.findOne({
    passwordResetToken: sha256(req.body.token),
    passwordResetExpires: { $gt: new Date() },
  }).select('+passwordResetToken +passwordResetExpires +tokenVersion');
  if (!user) throw ApiError.badRequest('Reset link is invalid or has expired');

  user.password = req.body.password;
  user.passwordResetToken = undefined;
  user.passwordResetExpires = undefined;
  user.tokenVersion = (user.tokenVersion || 0) + 1;
  await user.save();
  return ok(res, { message: 'Password updated. You can now log in.' });
});
