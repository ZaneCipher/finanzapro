const { rateLimit, ipKeyGenerator } = require('express-rate-limit');

const limiter = (options) =>
  rateLimit({ standardHeaders: 'draft-8', legacyHeaders: false, ...options });

const QUINCE_MINUTOS = 15 * 60 * 1000;
const message = { message: 'Demasiados intentos. Espera 15 minutos y vuelve a probar.' };

// Solo cuentan los intentos fallidos. Hay dos topes: uno por cuenta y otro, más amplio, por IP,
// para frenar a quien prueba una misma contraseña en muchas cuentas.
const loginPorCuenta = limiter({
  windowMs: QUINCE_MINUTOS,
  limit: 10,
  skipSuccessfulRequests: true,
  keyGenerator: (req) => `${ipKeyGenerator(req.ip)}|${String(req.body.email || '').trim().toLowerCase()}`,
  message,
});

const loginPorIp = limiter({ windowMs: QUINCE_MINUTOS, limit: 50, skipSuccessfulRequests: true, message });

const registro = limiter({
  windowMs: 60 * 60 * 1000,
  limit: 20,
  message: { message: 'Se crearon demasiadas cuentas desde esta conexión. Prueba más tarde.' },
});

const cambioClave = limiter({
  windowMs: QUINCE_MINUTOS,
  limit: 10,
  skipSuccessfulRequests: true,
  keyGenerator: (req) => String(req.user._id),
  message,
});

module.exports = { limitLogin: [loginPorIp, loginPorCuenta], limitRegister: registro, limitPassword: cambioClave };
