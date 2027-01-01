const mongoose = require('mongoose');

// Lo eliminado se guarda un día para poder deshacerlo; después MongoDB lo borra solo
const deletedSchema = new mongoose.Schema({
  usuario: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  tipo: { type: String, enum: ['movimiento', 'meta', 'fijo', 'ahorro', 'aporte'], required: true },
  datos: { type: mongoose.Schema.Types.Mixed, required: true },
  creado: { type: Date, default: Date.now, expires: 24 * 60 * 60 },
});

module.exports = mongoose.model('Deleted', deletedSchema);
