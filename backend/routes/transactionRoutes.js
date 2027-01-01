const router = require('express').Router();
const c = require('../controllers/transactionController');
const { protect } = require('../middleware/auth');

router.use(protect);
router.route('/').get(c.list).post(c.create);
router.get('/exportar', c.exportar);
router.route('/:id').put(c.update).delete(c.remove);

module.exports = router;
