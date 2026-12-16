const router = require('express').Router();
const c = require('../controllers/auth.controller');
const v = require('../validators/auth.validators');
const validate = require('../middleware/validate');
const { protect } = require('../middleware/auth');
const { authLimiter } = require('../middleware/rateLimiters');

router.post('/register', authLimiter, v.register, validate, c.register);
router.post('/login', authLimiter, v.login, validate, c.login);
router.post('/forgot-password', authLimiter, v.forgotPassword, validate, c.forgotPassword);
router.post('/reset-password', authLimiter, v.resetPassword, validate, c.resetPassword);

router.get('/me', protect, c.me);
router.post('/logout', protect, c.logout);
router.put('/profile', protect, v.updateProfile, validate, c.updateProfile);
router.put('/password', protect, authLimiter, v.changePassword, validate, c.changePassword);

module.exports = router;
