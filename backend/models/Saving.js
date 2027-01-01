const mongoose = require('mongoose');

const PAGOS = ['diario', 'mensual', 'anual', 'efectiva'];

// Dinero guardado en un banco o una aplicación que paga un porcentaje anual
const savingSchema = new mongoose.Schema(
  {
    usuario: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    nombre: { type: String, required: [true, 'El nombre es obligatorio'], trim: true, maxlength: [60, 'El nombre no puede superar 60 caracteres'] },
    // principal: la moneda que usa la persona en toda la aplicación
    moneda: { type: String, enum: { values: ['principal', 'USD'], message: 'Moneda no válida' }, default: 'principal' },
    pago: { type: String, enum: { values: PAGOS, message: 'Elige cada cuánto te pagan el interés' }, default: 'mensual' },
    // Cada cambio de tasa vale desde su fecha, así lo ya ganado no cambia
    tasas: [{ _id: false, desde: { type: Date, required: true }, valor: { type: Number, required: true } }],
    // Lo que se piensa agregar (o quitar, si es negativo) cada mes. Solo se usa para la proyección.
    planMensual: { type: Number, default: 0 },
    // Positivo si entra dinero, negativo si sale
    movimientos: [{ fecha: { type: Date, required: true }, monto: { type: Number, required: true } }],
  },
  { timestamps: true, optimisticConcurrency: true }
);

module.exports = mongoose.model('Saving', savingSchema);
