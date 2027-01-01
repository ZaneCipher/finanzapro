const mongoose = require('mongoose');
const Goal = require('../models/Goal');
const Transaction = require('../models/Transaction');
const asyncHandler = require('../middleware/asyncHandler');
const { registrarPendientes } = require('../services/fijos');
const papelera = require('../services/papelera');
const { exigirCategoria } = require('../utils/categorias');

const MAXIMO = 500;

// Busca sin distinguir mayúsculas ni tildes, tratando el texto como texto y no como expresión regular
const VARIANTES = { a: '[aá]', e: '[eé]', i: '[ií]', o: '[oó]', u: '[uúü]', n: '[nñ]' };
const patron = (texto) =>
  texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    .replace(/[aeioun]/g, (l) => VARIANTES[l]);

const buildFilter = (req) => {
  const filter = { usuario: req.user._id };
  const { tipo, categoria, mes, anio, q } = req.query;
  if (tipo) filter.tipo = String(tipo);
  if (categoria) filter.categoria = String(categoria);
  const texto = String(q || '').trim().slice(0, 100);
  if (texto) {
    const busqueda = { $regex: patron(texto), $options: 'i' };
    filter.$or = [{ descripcion: busqueda }, { categoria: busqueda }];
  }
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
  await registrarPendientes(req.user._id);
  const filter = buildFilter(req);
  const [transacciones, totales] = await Promise.all([
    Transaction.find(filter).sort({ fecha: -1, createdAt: -1 }).limit(MAXIMO),
    Transaction.aggregate([{ $match: filter }, { $group: { _id: '$tipo', total: { $sum: '$monto' }, cantidad: { $sum: 1 } } }]),
  ]);
  const ingresos = totales.find((t) => t._id === 'ingreso')?.total || 0;
  const egresos = totales.find((t) => t._id === 'egreso')?.total || 0;
  const cantidad = totales.reduce((n, t) => n + t.cantidad, 0);
  res.json({ transacciones, cantidad, resumen: { ingresos, egresos, balance: ingresos - egresos } });
});

// Celda de CSV. Un texto que empieza con =, +, - o @ se ejecutaría como fórmula en Excel: se neutraliza.
const celda = (valor) => {
  const texto = String(valor ?? '');
  return `"${(/^[=+\-@\t\r]/.test(texto) ? `'${texto}` : texto).replace(/"/g, '""')}"`;
};

// Punto y coma, coma decimal y BOM: así lo abre bien Excel en español
exports.exportar = asyncHandler(async (req, res) => {
  await registrarPendientes(req.user._id);
  const filas = ['Fecha;Tipo;Categoría;Descripción;Monto'];
  for await (const t of Transaction.find(buildFilter(req)).sort({ fecha: 1, createdAt: 1 }).lean().cursor()) {
    filas.push([t.fecha.toISOString().slice(0, 10), t.tipo === 'ingreso' ? 'Ingreso' : 'Gasto', celda(t.categoria), celda(t.descripcion), t.monto.toFixed(2).replace('.', ',')].join(';'));
  }
  res.type('text/csv; charset=utf-8').attachment('movimientos.csv').send(`\uFEFF${filas.join('\r\n')}\r\n`);
});

exports.create = asyncHandler(async (req, res) => {
  exigirCategoria(req.user, req.body.categoria);
  const tx = await Transaction.create({ ...pick(req.body), usuario: req.user._id });
  res.status(201).json(tx);
});

// Si el movimiento es un abono, editarlo o borrarlo también corrige lo ahorrado en la meta.
// Si la meta ya se eliminó, no hay nada que corregir.
exports.update = asyncHandler(async (req, res) => {
  exigirCategoria(req.user, req.body.categoria);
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
  const deshacer = await mongoose.connection.transaction(async (session) => {
    const tx = await Transaction.findOneAndDelete({ _id: req.params.id, usuario }, { session }).lean();
    if (!tx) {
      res.status(404);
      throw new Error('Movimiento no encontrado');
    }
    // El ahorro nunca baja de cero: se recuerda cuánto cambió de verdad para poder deshacerlo
    let ajuste = 0;
    if (tx.meta) {
      const antes = await Goal.findOne({ _id: tx.meta, usuario }).session(session);
      const despues = await Goal.ajustarAhorro(tx.meta, usuario, -tx.monto, session);
      if (antes && despues) ajuste = antes.montoActual - despues.montoActual;
    }
    return papelera.guardar(usuario, 'movimiento', { ...tx, ajuste }, session);
  });
  res.json({ message: 'Movimiento eliminado', deshacer });
});
