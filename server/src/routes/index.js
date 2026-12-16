const router = require('express').Router();
const { protect, restrictTo } = require('../middleware/auth');
const category = require('../controllers/category.controller');
const admin = require('../controllers/admin.controller');
const validate = require('../middleware/validate');
const catV = require('../validators/category.validators');

router.get('/health', (req, res) => res.json({ success: true, data: { status: 'ok', time: new Date().toISOString() } }));

router.use('/auth', require('./auth.routes'));
router.use('/items', require('./item.routes'));
router.use('/categories', require('./category.routes'));
router.use('/analytics', require('./analytics.routes'));
router.get('/tags', protect, category.listTags);
router.put('/tags/:id', protect, catV.renameTag, validate, category.renameTag);
router.delete('/tags/:id', protect, catV.id, validate, category.removeTag);
router.get('/admin/stats', protect, restrictTo('admin'), admin.stats);

module.exports = router;
