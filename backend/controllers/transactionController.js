const mongoose = require('mongoose');
const Goal = require('../models/Goal');
const Transaction = require('../models/Transaction');
const asyncHandler = require('../middleware/asyncHandler');

const buildFilter = (req) => {
  const filter = { usuario: req.user._id };
  const { tipo, categoria, mes, anio } = req.query;
  if (tipo) filter.tipo = String(tipo);
  if (categoria) filter.categoria = String(categoria);
  const y = parseInt(anio, 10);
  if (!Number.isNaN(y)) {
    const m = parseInt(mes, 10);
    if (!Number.isNaN(m) && m >= 1 && m <= 12) {
      filter.fecha = { $gte: new Date(Date.UTC(y, m - 1, 1)), $lt: new Date(Date.UTC(y, m, 1)) };
    } else {
      filter.fecha = { $gte: new Date(Date.UTC(y, 0, 1)), $lt: new Date(Date.UTC(y + 1, 0, 1)) };
    }
  }
  return filter;
};

const pick = (body) => {
  const data = {};
  ['tipo', 'categoria', 'descripcion', 'fecha'].forEach((k) => {
    if (body[k] !== undefined) data[k] = body[k];
  });
  if (body.monto !== undefined) data.monto = Number(body.monto);
  return data;
};

exports.list = asyncHandler(async (req, res) => {
  const filter = buildFilter(req);
  const [transacciones, totales] = await Promise.all([
    Transaction.find(filter).sort({ fecha: -1, createdAt: -1 }).limit(500),
    Transaction.aggregate([{ $match: filter }, { $group: { _id: '$tipo', total: { $sum: '$monto' } } }]),
  ]);
  const ingresos = totales.find((t) => t._id === 'ingreso')?.total || 0;
  const egresos = totales.find((t) => t._id === 'egreso')?.total || 0;
  res.json({ transacciones, resumen: { ingresos, egresos, balance: ingresos - egresos } });
});

exports.create = asyncHandler(async (req, res) => {
  const tx = await Transaction.create({ ...pick(req.body), usuario: req.user._id });
  res.status(201).json(tx);
});

// Si el movimiento es un abono, editarlo o borrarlo también corrige lo ahorrado en la meta.
// Si la meta ya se eliminó, no hay nada que corregir.
exports.update = asyncHandler(async (req, res) => {
  const usuario = req.user._id;
  const tx = await mongoose.connection.transaction(async (session) => {
    const doc = await Transaction.findOne({ _id: req.params.id, usuario }).session(session);
    if (!doc) {
      res.status(404);
      throw new Error('Movimiento no encontrado');
    }
    const montoAnterior = doc.monto;
    doc.set(pick(req.body));
    if (doc.meta && doc.tipo !== 'egreso') {
      res.status(400);
      throw new Error('Un abono a una meta no se puede convertir en ingreso');
    }
    await doc.save({ session });
    if (doc.meta && doc.monto !== montoAnterior) {
      await Goal.ajustarAhorro(doc.meta, usuario, doc.monto - montoAnterior, session);
    }
    return doc;
  });
  res.json(tx);
});

exports.remove = asyncHandler(async (req, res) => {
  const usuario = req.user._id;
  await mongoose.connection.transaction(async (session) => {
    const tx = await Transaction.findOneAndDelete({ _id: req.params.id, usuario }, { session });
    if (!tx) {
      res.status(404);
      throw new Error('Movimiento no encontrado');
    }
    if (tx.meta) await Goal.ajustarAhorro(tx.meta, usuario, -tx.monto, session);
  });
  res.json({ message: 'Movimiento eliminado' });
});
