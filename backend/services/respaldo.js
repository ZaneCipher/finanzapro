const mongoose = require('mongoose');
const Transaction = require('../models/Transaction');
const Goal = require('../models/Goal');
const Budget = require('../models/Budget');
const Recurring = require('../models/Recurring');
const Saving = require('../models/Saving');
const Deleted = require('../models/Deleted');
const { exigirFondos, exigirPrecio, precioValido } = require('./ahorros');
const { BASE, MAXIMO, leerNombre, todas } = require('../utils/categorias');
const { hoy } = require('../utils/fechas');
const fallo = require('../utils/errores');

// 2: ahorros en dólares. Una aplicación más antigua los leería como si fueran de la moneda principal
const VERSION = 2;
const MAX_REGISTROS = 100000;

// Campos que entran en la copia. El orden importa: las metas y los fijos van antes que los movimientos que los nombran.
const PARTES = {
  metas: [Goal, ['titulo', 'montoObjetivo', 'montoActual', 'fechaLimite', 'icono', 'color', 'createdAt']],
  fijos: [Recurring, ['tipo', 'monto', 'categoria', 'descripcion', 'dia', 'proximo', 'activo', 'createdAt']],
  movimientos: [Transaction, ['tipo', 'monto', 'categoria', 'descripcion', 'fecha', 'meta', 'fijo', 'createdAt']],
  presupuestos: [Budget, ['categoria', 'limite']],
  ahorros: [Saving, ['nombre', 'moneda', 'pago', 'tasas', 'planMensual', 'movimientos', 'createdAt']],
};

const elegir = (objeto, campos) => Object.fromEntries(campos.filter((c) => objeto[c] !== undefined).map((c) => [c, objeto[c]]));

const crear = async (usuario) => {
  const copia = { app: 'finanzapro', version: VERSION, creada: new Date(), cuenta: { saldoInicial: usuario.saldoInicial, precioDolar: usuario.precioDolar, categorias: usuario.toObject().categorias } };
  for (const [parte, [Modelo, campos]] of Object.entries(PARTES)) {
    const docs = await Modelo.find({ usuario: usuario._id }).sort({ _id: 1 }).lean();
    copia[parte] = docs.map((d) => ({ id: d._id, ...elegir(d, campos) }));
  }
  return copia;
};

const leerCuenta = (cuenta = {}) => {
  const saldo = cuenta.saldoInicial ?? null;
  if (saldo !== null && !Number.isFinite(saldo)) throw fallo(400, 'El saldo de la copia no es válido');
  const precioDolar = cuenta.precioDolar ?? null;
  if (precioDolar !== null && !precioValido(precioDolar)) throw fallo(400, 'El precio del dólar de la copia no es válido');
  const categorias = { egreso: [], ingreso: [] };
  for (const tipo of Object.keys(BASE)) {
    const nombres = cuenta.categorias?.[tipo] ?? [];
    if (!Array.isArray(nombres) || nombres.length > MAXIMO) throw fallo(400, 'Las categorías de la copia no son válidas');
    nombres.forEach((n) => categorias[tipo].push(leerNombre({ categorias }, tipo, n)));
  }
  return { saldoInicial: saldo, precioDolar, categorias };
};

const revisarAhorro = (ahorro, cuenta) => {
  exigirPrecio(ahorro.moneda, cuenta);
  const fechas = [...ahorro.movimientos, ...ahorro.tasas.map((t) => ({ fecha: t.desde }))].map((m) => m.fecha);
  const tasasBien = ahorro.tasas.length > 0 && ahorro.tasas.every((t) => t.valor >= 0 && t.valor <= 1000);
  if (!tasasBien || fechas.some((f) => f > hoy() || f.getUTCFullYear() < 1970)) throw new Error('fechas o porcentajes');
  exigirFondos(ahorro);
};

// Convierte la copia en documentos nuevos. Los ids se cambian para no chocar con los de nadie.
const leer = async (usuario, copia) => {
  if (copia?.app !== 'finanzapro' || !Number.isInteger(copia.version)) throw fallo(400, 'Este archivo no es una copia de FinanzaPro');
  if (copia.version > VERSION) throw fallo(400, 'La copia es de una versión más nueva. Actualiza FinanzaPro para restaurarla');

  const cuenta = leerCuenta(copia.cuenta);
  const validas = todas(cuenta);
  const nuevos = {};
  const ids = new Map();
  let cantidad = 0;
  for (const [parte, [Modelo, campos]] of Object.entries(PARTES)) {
    const registros = copia[parte] ?? [];
    if (!Array.isArray(registros)) throw fallo(400, 'La copia está dañada');
    cantidad += registros.length;
    if (cantidad > MAX_REGISTROS) throw fallo(400, 'La copia tiene demasiados registros');
    nuevos[parte] = [];
    for (const [i, registro] of registros.entries()) {
      try {
        const doc = new Modelo({ ...elegir(registro, campos), ...(parte === 'movimientos' && { meta: ids.get(registro.meta) || null, fijo: ids.get(registro.fijo) || null }), usuario });
        await doc.validate();
        if (doc.categoria && !validas.has(doc.categoria)) throw new Error('categoría');
        if (parte === 'ahorros') revisarAhorro(doc, cuenta);
        if (registro.id) ids.set(String(registro.id), doc._id);
        nuevos[parte].push(doc);
      } catch (err) {
        throw fallo(400, `La copia está dañada (${parte}, registro ${i + 1}). No se cambió nada`);
      }
    }
  }
  return { cuenta, nuevos };
};

// Reemplaza todo lo del usuario por lo que trae la copia, o no cambia nada
const restaurar = async (usuario, copia) => {
  const { cuenta, nuevos } = await leer(usuario._id, copia);
  await mongoose.connection.transaction(async (session) => {
    await Deleted.deleteMany({ usuario: usuario._id }, { session });
    for (const [parte, [Modelo]] of Object.entries(PARTES)) {
      await Modelo.deleteMany({ usuario: usuario._id }, { session });
      if (nuevos[parte].length) await Modelo.insertMany(nuevos[parte], { session });
    }
    usuario.set(cuenta);
    await usuario.save({ session });
  });
  return Object.fromEntries(Object.entries(nuevos).map(([parte, docs]) => [parte, docs.length]));
};

module.exports = { crear, restaurar };
