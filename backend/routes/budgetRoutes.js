const router = require('express').Router();
const c = require('../controllers/budgetController');
const { protect } = require('../middleware/auth');

router.use(protect);
router.get('/', c.list);
router.put('/:categoria', c.save);

module.exports = router;
