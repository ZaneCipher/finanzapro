const express = require('express');
const c = require('../controllers/backupController');
const { protect } = require('../middleware/auth');

const router = express.Router();

// Una copia puede pesar más que el resto de las peticiones; solo se lee si hay sesión
router.use(protect);
router.route('/').get(c.download).post(express.json({ limit: '50mb' }), c.restore);

module.exports = router;
