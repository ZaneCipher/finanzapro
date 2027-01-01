const router = require('express').Router();
const { register, login, me } = require('../controllers/authController');
const { protect } = require('../middleware/auth');
const { limitLogin, limitRegister } = require('../middleware/rateLimit');

router.post('/register', limitRegister, register);
router.post('/login', limitLogin, login);
router.get('/me', protect, me);

module.exports = router;
