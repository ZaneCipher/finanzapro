const jwt = require('jsonwebtoken');
const User = require('../models/User');
const asyncHandler = require('./asyncHandler');

const protect = asyncHandler(async (req, res, next) => {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) {
    res.status(401);
    throw new Error('No autorizado: falta el token');
  }
  let decoded;
  try {
    decoded = jwt.verify(header.split(' ')[1], process.env.JWT_SECRET);
  } catch (e) {
    res.status(401);
    throw new Error('Sesión inválida o expirada. Inicia sesión nuevamente');
  }
  const user = await User.findById(decoded.id);
  if (!user) {
    res.status(401);
    throw new Error('El usuario de este token ya no existe');
  }
  if (user.claveCambiada && decoded.iat * 1000 < user.claveCambiada.getTime()) {
    res.status(401);
    throw new Error('La contraseña cambió. Inicia sesión nuevamente');
  }
  req.user = user;
  next();
});

module.exports = { protect };
