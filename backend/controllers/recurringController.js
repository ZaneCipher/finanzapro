const mongoose = require('mongoose');
const Recurring = require('../models/Recurring');
const asyncHandler = require('../middleware/asyncHandler');
const { registrarPendientes } = require('../services/fijos');
const papelera = require('../services/papelera');
const { exigirCategoria } = require('../utils/categorias');
const { hoy, periodoDe, mesSiguiente, fechaEnPeriodo } = require('../utils/fechas');

const pick = (body) => {
  const data = {};
  ['tipo', 'categoria', 'descripcion'].forEach((k) => {
    if (body[k] !== undefined) data[k] = body[k];
  });
  if (body.monto !== undefined) data.monto = Number(body.monto);
  return data;
};

const conFecha = (fijo) => ({ ...fijo.toObject(), proximaFecha: fechaEnPeriodo(fijo.proximo, fijo.dia) });

const findOwned = async (req, res) => {
  const fijo = await Recurring.findOne({ _id: req.params.id, usuario: req.user._id });
  if (!fijo) {
    res.status(404);
    throw new Error('Movimiento fijo no encontrado');
  }
  return fijo;
};

// La próxima fecha define el día del mes. Como mucho un año atrás, para no llenar el historial por error.
const aplicarFecha = (fijo, valor, res) => {
  const fecha = new Date(valor);
  const limite = hoy();
  limite.setUTCFullYear(limite.getUTCFullYear() - 1);
  if (Number.isNaN(fecha.getTime()) || fecha < limite) {
    res.status(400);
    throw new Error('Elige una fecha válida, como máximo de hace un año');
  }
  fijo.dia = fecha.getUTCDate();
  fijo.proximo = periodoDe(fecha);
};

exports.list = asyncHandler(async (req, res) => {
  await registrarPendientes(req.user._id);
  const fijos = await Recurring.find({ usuario: req.user._id }).sort({ activo: -1, dia: 1 });
  res.json(fijos.map(conFecha));
});

exports.create = asyncHandler(async (req, res) => {
  exigirCategoria(req.user, req.body.categoria);
  const fijo = new Recurring({ ...pick(req.body), usuario: req.user._id });
  aplicarFecha(fijo, req.body.proximaFecha, res);
  await fijo.save();
  await registrarPendientes(req.user._id);
  res.status(201).json(conFecha(await Recurring.findById(fijo._id)));
});

exports.update = asyncHandler(async (req, res) => {
  exigirCategoria(req.user, req.body.categoria);
  const fijo = await findOwned(req, res);
  fijo.set(pick(req.body));
  if (req.body.proximaFecha !== undefined) aplicarFecha(fijo, req.body.proximaFecha, res);
  if (req.body.activo !== undefined) {
    const activar = Boolean(req.body.activo);
    // Al reanudar no se registran los meses que estuvo en pausa
    if (activar && !fijo.activo && fechaEnPeriodo(fijo.proximo, fijo.dia) < hoy()) {
      const actual = periodoDe(hoy());
      fijo.proximo = fechaEnPeriodo(actual, fijo.dia) < hoy() ? mesSiguiente(actual) : actual;
    }
    fijo.activo = activar;
  }
  await fijo.save();
  await registrarPendientes(req.user._id);
  res.json(conFecha(await Recurring.findById(fijo._id)));
});

// Los movimientos que ya registró se conservan
exports.remove = asyncHandler(async (req, res) => {
  const fijo = await findOwned(req, res);
  const deshacer = await mongoose.connection.transaction(async (session) => {
    await fijo.deleteOne({ session });
    return papelera.guardar(req.user._id, 'fijo', fijo.toObject({ virtuals: false }), session);
  });
  res.json({ message: 'Movimiento fijo eliminado', deshacer });
});
