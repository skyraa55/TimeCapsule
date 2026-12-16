const router = require('express').Router();
const c = require('../controllers/category.controller');
const v = require('../validators/category.validators');
const validate = require('../middleware/validate');
const { protect } = require('../middleware/auth');

router.use(protect);
router.get('/', c.list);
router.post('/', v.create, validate, c.create);
router.put('/:id', v.update, validate, c.update);
router.delete('/:id', v.id, validate, c.remove);

module.exports = router;
