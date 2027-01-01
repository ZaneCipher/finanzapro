const router = require('express').Router();
const { register, login, me, updateMe, changePassword } = require('../controllers/authController');
const { protect } = require('../middleware/auth');
const { limitLogin, limitRegister, limitPassword } = require('../middleware/rateLimit');

router.post('/register', limitRegister, register);
router.post('/login', limitLogin, login);
router.route('/me').get(protect, me).put(protect, updateMe);
router.put('/password', protect, limitPassword, changePassword);

module.exports = router;
