const mongoose = require('mongoose');
const { CATEGORIAS_EGRESO } = require('./Transaction');

// Límite de gasto mensual para una categoría
const budgetSchema = new mongoose.Schema(
  {
    usuario: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    categoria: { type: String, enum: { values: CATEGORIAS_EGRESO, message: 'Categoría no válida' }, required: true },
    limite: {
      type: Number,
      required: [true, 'El límite es obligatorio'],
      validate: { validator: (v) => Number.isFinite(v) && v > 0, message: 'El límite debe ser mayor a 0' },
    },
  },
  { timestamps: true }
);

budgetSchema.index({ usuario: 1, categoria: 1 }, { unique: true });

module.exports = mongoose.model('Budget', budgetSchema);
