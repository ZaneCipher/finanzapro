const Budget = require('../models/Budget');
const Transaction = require('../models/Transaction');
const asyncHandler = require('../middleware/asyncHandler');
const { categoriasDe } = require('../utils/categorias');
const { rangoMes, mesPedido } = require('../utils/fechas');

const redondear = (n) => Math.round(n * 100) / 100;

// Presupuestos con lo gastado en el mes. Los abonos a metas no cuentan como gasto.
const presupuestosDelMes = async (user, { anio, mes }) => {
  const usuario = user._id;
  const [limites, gastos] = await Promise.all([
    Budget.find({ usuario }),
    Transaction.aggregate([
      { $match: { usuario, tipo: 'egreso', meta: null, fecha: rangoMes(anio, mes) } },
      { $group: { _id: '$categoria', total: { $sum: '$monto' } } },
    ]),
  ]);
  const gastado = Object.fromEntries(gastos.map((g) => [g._id, redondear(g.total)]));
  return categoriasDe(user, 'egreso').map((categoria) => {
    const limite = limites.find((l) => l.categoria === categoria)?.limite ?? null;
    const total = gastado[categoria] || 0;
    const porcentaje = limite ? Math.round((total / limite) * 100) : null;
    let estado = null;
    if (limite) estado = total > limite ? 'superado' : total >= limite * 0.8 ? 'cerca' : 'bien';
    return { categoria, limite, gastado: total, porcentaje, estado };
  });
};

exports.presupuestosDelMes = presupuestosDelMes;

exports.list = asyncHandler(async (req, res) => {
  const periodo = mesPedido(req.query);
  res.json({ periodo, presupuestos: await presupuestosDelMes(req.user, periodo) });
});

// Guarda el límite de una categoría; con limite null lo quita
exports.save = asyncHandler(async (req, res) => {
  const { categoria } = req.params;
  const clave = { usuario: req.user._id, categoria };
  if (!categoriasDe(req.user, 'egreso').includes(categoria)) {
    res.status(400);
    throw new Error('Categoría no válida');
  }
  if (req.body.limite === null) {
    await Budget.deleteOne(clave);
    return res.json({ categoria, limite: null });
  }
  const limite = Number(req.body.limite);
  if (!Number.isFinite(limite) || limite <= 0) {
    res.status(400);
    throw new Error('El límite debe ser mayor a 0');
  }
  await Budget.findOneAndUpdate(clave, { limite }, { upsert: true });
  res.json({ categoria, limite });
});
