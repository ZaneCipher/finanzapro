const Transaction = require('../models/Transaction');

const sumar = { $sum: { $cond: [{ $eq: ['$tipo', 'ingreso'] }, '$monto', { $multiply: ['$monto', -1] }] } };

// Todo lo que entró menos todo lo que salió, sin contar el saldo inicial
exports.netoDe = async (usuario) => {
  const [r] = await Transaction.aggregate([{ $match: { usuario } }, { $group: { _id: null, neto: sumar } }]);
  return r?.neto || 0;
};
