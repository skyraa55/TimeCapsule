const router = require('express').Router();
const c = require('../controllers/item.controller');
const v = require('../validators/item.validators');
const validate = require('../middleware/validate');
const { protect } = require('../middleware/auth');
const { singleFile } = require('../middleware/upload');
const { idParam } = require('../validators/common');

router.use(protect);

router.get('/search', v.search, validate, c.list); // must be declared before "/:id"
router.get('/rediscover', c.rediscover);
router.get('/', v.list, validate, c.list);
router.post('/', v.create, validate, c.create);
router.get('/:id', v.id, validate, c.get);
router.put('/:id', v.update, validate, c.update);
router.patch('/:id/archive', v.id, validate, c.archive);
router.patch('/:id/restore', v.id, validate, c.restore);
router.patch('/:id/dismiss', v.id, validate, c.dismiss);
router.post('/:id/attachments', v.id, validate, singleFile, c.addAttachment);
router.delete('/:id/attachments/:attachmentId', idParam('id'), idParam('attachmentId'), validate, c.removeAttachment);
router.delete('/:id', v.remove, validate, c.remove);

module.exports = router;
