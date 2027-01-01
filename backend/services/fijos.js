const mongoose = require('mongoose');
const Recurring = require('../models/Recurring');
const Transaction = require('../models/Transaction');
const { hoy, periodoDe, mesSiguiente, fechaEnPeriodo } = require('../utils/fechas');

// Registra los movimientos fijos que ya tocan, incluidos los de meses en que la app no se abrió.
// Avanzar "proximo" y crear el movimiento ocurre junto: dos pestañas a la vez no lo duplican.
exports.registrarPendientes = async (usuario, fecha = hoy()) => {
  const pendientes = await Recurring.find({ usuario, activo: true, proximo: { $lte: periodoDe(fecha) } });
  for (const fijo of pendientes) {
    let periodo = fijo.proximo;
    while (fechaEnPeriodo(periodo, fijo.dia) <= fecha) {
      const siguiente = mesSiguiente(periodo);
      const registrado = await mongoose.connection.transaction(async (session) => {
        const actual = await Recurring.findOneAndUpdate(
          { _id: fijo._id, proximo: periodo, activo: true },
          { proximo: siguiente },
          { session }
        );
        if (!actual) return false;
        const { tipo, monto, categoria, descripcion, dia } = actual;
        await new Transaction({ usuario, tipo, monto, categoria, descripcion, fecha: fechaEnPeriodo(periodo, dia), fijo: fijo._id }).save({ session });
        return true;
      });
      if (!registrado) break;
      periodo = siguiente;
    }
  }
};
