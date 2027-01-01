const router = require('express').Router();
const c = require('../controllers/savingController');
const { protect } = require('../middleware/auth');

router.use(protect);
router.route('/').get(c.list).post(c.create);
router.route('/:id').put(c.update).delete(c.remove);
router.get('/:id/proyeccion', c.projection);
router.post('/:id/movimientos', c.addMovement);
router.delete('/:id/movimientos/:movId', c.removeMovement);

module.exports = router;
