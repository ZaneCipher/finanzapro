const router = require('express').Router();
const c = require('../controllers/categoryController');
const { protect } = require('../middleware/auth');

router.use(protect);
router.post('/', c.create);
router.route('/:tipo/:nombre').put(c.rename).delete(c.remove);

module.exports = router;
