const mongoose = require('mongoose');
const Transaction = require('../models/Transaction');
const Recurring = require('../models/Recurring');
const Budget = require('../models/Budget');
const asyncHandler = require('../middleware/asyncHandler');
const { BASE, MAXIMO, leerNombre } = require('../utils/categorias');
const fallo = require('../utils/errores');

const leerTipo = (tipo) => {
  if (!Object.hasOwn(BASE, tipo)) throw fallo(400, 'El tipo debe ser ingreso o egreso');
  return tipo;
};

const buscarPropia = (req) => {
  const tipo = leerTipo(req.params.tipo);
  const { nombre } = req.params;
  if (!req.user.categorias[tipo].includes(nombre)) throw fallo(404, 'Solo puedes cambiar las categorías que creaste');
  return { tipo, nombre, usuario: req.user._id };
};

exports.create = asyncHandler(async (req, res) => {
  const tipo = leerTipo(req.body.tipo);
  if (req.user.categorias[tipo].length >= MAXIMO) throw fallo(400, `Puedes crear hasta ${MAXIMO} categorías`);
  req.user.categorias[tipo].push(leerNombre(req.user, tipo, req.body.nombre));
  await req.user.save();
  res.status(201).json({ user: req.user.publico() });
});

// Cambiar el nombre también lo cambia en lo que ya estaba anotado
exports.rename = asyncHandler(async (req, res) => {
  const { tipo, nombre, usuario } = buscarPropia(req);
  const nuevo = leerNombre(req.user, tipo, req.body.nombre, nombre);
  await mongoose.connection.transaction(async (session) => {
    const cambio = [{ usuario, tipo, categoria: nombre }, { categoria: nuevo }, { session }];
    await Transaction.updateMany(...cambio);
    await Recurring.updateMany(...cambio);
    if (tipo === 'egreso') await Budget.updateOne({ usuario, categoria: nombre }, { categoria: nuevo }, { session });
    req.user.categorias[tipo] = req.user.categorias[tipo].map((c) => (c === nombre ? nuevo : c));
    await req.user.save({ session });
  });
  res.json({ user: req.user.publico() });
});

// Sus movimientos no se borran: pasan a "Otros"
exports.remove = asyncHandler(async (req, res) => {
  const { tipo, nombre, usuario } = buscarPropia(req);
  const movidos = await mongoose.connection.transaction(async (session) => {
    const cambio = [{ usuario, tipo, categoria: nombre }, { categoria: 'Otros' }, { session }];
    const { modifiedCount } = await Transaction.updateMany(...cambio);
    await Recurring.updateMany(...cambio);
    if (tipo === 'egreso') await Budget.deleteOne({ usuario, categoria: nombre }, { session });
    req.user.categorias[tipo] = req.user.categorias[tipo].filter((c) => c !== nombre);
    await req.user.save({ session });
    return modifiedCount;
  });
  res.json({ movidos, user: req.user.publico() });
});
