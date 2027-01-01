const mongoose = require('mongoose');
const { CATEGORIAS } = require('./Transaction');

// Movimiento fijo: se registra solo cada mes (sueldo, alquiler, internet…)
const recurringSchema = new mongoose.Schema(
  {
    usuario: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    tipo: { type: String, enum: { values: ['ingreso', 'egreso'], message: 'El tipo debe ser ingreso o egreso' }, required: [true, 'El tipo es obligatorio'] },
    monto: {
      type: Number,
      required: [true, 'El monto es obligatorio'],
      validate: { validator: (v) => Number.isFinite(v) && v > 0, message: 'El monto debe ser mayor a 0' },
    },
    categoria: { type: String, enum: { values: CATEGORIAS, message: 'Categoría no válida' }, required: [true, 'La categoría es obligatoria'] },
    descripcion: { type: String, trim: true, maxlength: [200, 'La descripción no puede superar 200 caracteres'], default: '' },
    // En meses más cortos se usa el último día
    dia: { type: Number, required: true, min: 1, max: 31 },
    // Próximo mes pendiente de registrar, como "2027-01"
    proximo: { type: String, required: true, match: /^\d{4}-\d{2}$/ },
    activo: { type: Boolean, default: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Recurring', recurringSchema);
