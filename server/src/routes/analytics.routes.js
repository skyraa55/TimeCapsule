const router = require('express').Router();
const { query } = require('express-validator');
const c = require('../controllers/analytics.controller');
const validate = require('../middleware/validate');
const { protect } = require('../middleware/auth');

router.use(protect);
router.get('/overview', c.overview);
router.get('/activity', query('days').optional().isInt({ min: 1, max: 90 }).withMessage('days must be 1-90'), validate, c.activity);

module.exports = router;
