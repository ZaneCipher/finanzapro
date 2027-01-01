const mongoose = require('mongoose');
const Deleted = require('../models/Deleted');
const Transaction = require('../models/Transaction');
const Goal = require('../models/Goal');
const Recurring = require('../models/Recurring');
const Saving = require('../models/Saving');
const { exigirFondos } = require('./ahorros');
const fallo = require('../utils/errores');

// Guarda lo eliminado y devuelve el id con el que se puede deshacer
const guardar = async (usuario, tipo, datos, session) => {
  const [doc] = await Deleted.create([{ usuario, tipo, datos }], { session });
  return doc._id;
};

const volverACrear = (Modelo) => ({ datos }, session) => Modelo.create([datos], { session });

const RESTAURAR = {
  meta: volverACrear(Goal),
  fijo: volverACrear(Recurring),
  ahorro: volverACrear(Saving),
  movimiento: async ({ usuario, datos: { ajuste, ...movimiento } }, session) => {
    await Transaction.create([movimiento], { session });
    if (ajuste) await Goal.ajustarAhorro(movimiento.meta, usuario, ajuste, session);
  },
  aporte: async ({ usuario, datos }, session) => {
    const ahorro = await Saving.findOne({ _id: datos.ahorro, usuario }).session(session);
    if (!ahorro) throw fallo(404, 'Ese ahorro ya no existe');
    ahorro.movimientos.push(datos.movimiento);
    exigirFondos(ahorro);
    await ahorro.save({ session });
  },
};

const deshacer = (usuario, id) =>
  mongoose.connection.transaction(async (session) => {
    const eliminado = await Deleted.findOneAndDelete({ _id: id, usuario }, { session }).lean();
    if (!eliminado) throw fallo(404, 'Ya no se puede deshacer');
    await RESTAURAR[eliminado.tipo](eliminado, session);
  });

module.exports = { guardar, deshacer };
