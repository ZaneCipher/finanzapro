const mongoose = require('mongoose');

// Límite de gasto mensual para una categoría
const budgetSchema = new mongoose.Schema(
  {
    usuario: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    categoria: { type: String, trim: true, maxlength: [30, 'Categoría no válida'], required: [true, 'La categoría es obligatoria'] },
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
