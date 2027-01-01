const jwt = require('jsonwebtoken');
const User = require('../models/User');
const asyncHandler = require('../middleware/asyncHandler');

const signToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '7d' });

const publicUser = (u) => ({ id: u._id, nombre: u.nombre, email: u.email });

const validarClave = (password, res) => {
  let error;
  if (password.length < 8) error = 'La contraseña debe tener al menos 8 caracteres';
  // bcrypt ignora lo que pasa de 72 bytes
  else if (Buffer.byteLength(password) > 72) error = 'La contraseña es demasiado larga';
  if (!error) return;
  res.status(400);
  throw new Error(error);
};

exports.register = asyncHandler(async (req, res) => {
  const nombre = String(req.body.nombre || '').trim();
  const email = String(req.body.email || '').trim().toLowerCase();
  const password = String(req.body.password || '');

  if (!nombre || !email || !password) {
    res.status(400);
    throw new Error('Nombre, email y contraseña son obligatorios');
  }
  validarClave(password, res);
  if (await User.findOne({ email })) {
    res.status(409);
    throw new Error('Ya existe una cuenta con ese email');
  }
  const user = await User.create({ nombre, email, password });
  res.status(201).json({ token: signToken(user._id), user: publicUser(user) });
});

exports.login = asyncHandler(async (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  const password = String(req.body.password || '');
  const user = await User.findOne({ email }).select('+password');
  if (!user || !(await user.matchPassword(password))) {
    res.status(401);
    throw new Error('Email o contraseña incorrectos');
  }
  res.json({ token: signToken(user._id), user: publicUser(user) });
});

exports.me = asyncHandler(async (req, res) => {
  res.json({ user: publicUser(req.user) });
});

exports.updateMe = asyncHandler(async (req, res) => {
  req.user.nombre = String(req.body.nombre || '');
  await req.user.save();
  res.json({ user: publicUser(req.user) });
});

// Cierra las demás sesiones y devuelve un token nuevo para esta
exports.changePassword = asyncHandler(async (req, res) => {
  const nueva = String(req.body.nueva || '');
  validarClave(nueva, res);
  const user = await User.findById(req.user._id).select('+password');
  if (!(await user.matchPassword(String(req.body.actual || '')))) {
    res.status(400);
    throw new Error('La contraseña actual no es correcta');
  }
  user.cambiarClave(nueva);
  await user.save();
  res.json({ token: signToken(user._id), user: publicUser(user) });
});
