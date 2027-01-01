const Transaction = require('../models/Transaction');
const Goal = require('../models/Goal');
const asyncHandler = require('../middleware/asyncHandler');
const { registrarPendientes } = require('../services/fijos');
const { presupuestosDelMes } = require('./budgetController');
const { rangoMes, mesPedido, periodoDe } = require('../utils/fechas');

const MESES_EVOLUCION = 6;

exports.getDashboard = asyncHandler(async (req, res) => {
  const usuario = req.user._id;
  const { anio, mes } = mesPedido(req.query);
  await registrarPendientes(usuario);

  const fin = rangoMes(anio, mes).$lt;
  const inicioEvolucion = new Date(Date.UTC(anio, mes - MESES_EVOLUCION, 1));

  const [totales, porMes, presupuestos, metas, recientes] = await Promise.all([
    Transaction.aggregate([{ $match: { usuario } }, { $group: { _id: '$tipo', total: { $sum: '$monto' } } }]),
    // Los abonos a metas (meta != null) no cuentan como gasto del mes
    Transaction.aggregate([
      { $match: { usuario, meta: null, fecha: { $gte: inicioEvolucion, $lt: fin } } },
      { $group: { _id: { periodo: { $dateToString: { format: '%Y-%m', date: '$fecha' } }, tipo: '$tipo' }, total: { $sum: '$monto' } } },
    ]),
    presupuestosDelMes(usuario, { anio, mes }),
    Goal.find({ usuario }).sort({ fechaLimite: 1 }),
    Transaction.find({ usuario }).sort({ fecha: -1, createdAt: -1 }).limit(5),
  ]);

  const sum = (tipo) => totales.find((t) => t._id === tipo)?.total || 0;
  const delMes = (periodo, tipo) => porMes.find((t) => t._id.periodo === periodo && t._id.tipo === tipo)?.total || 0;
  const evolucion = Array.from({ length: MESES_EVOLUCION }, (_, i) => {
    const periodo = periodoDe(new Date(Date.UTC(anio, mes - MESES_EVOLUCION + i, 1)));
    return { periodo, ingresos: delMes(periodo, 'ingreso'), gastos: delMes(periodo, 'egreso') };
  });
  const actual = evolucion.at(-1);
  const anterior = evolucion.at(-2);

  res.json({
    periodo: { mes, anio },
    kpis: {
      balanceTotal: sum('ingreso') - sum('egreso'),
      ingresosMes: actual.ingresos,
      gastosMes: actual.gastos,
      gastosMesAnterior: anterior.gastos,
      totalAhorrado: metas.reduce((acc, g) => acc + g.montoActual, 0),
    },
    evolucion,
    gastosPorCategoria: presupuestos
      .filter((p) => p.gastado > 0)
      .sort((a, b) => b.gastado - a.gastado)
      .map((p) => ({
        categoria: p.categoria,
        total: p.gastado,
        porcentaje: actual.gastos > 0 ? Math.round((p.gastado / actual.gastos) * 1000) / 10 : 0,
      })),
    avisos: presupuestos.filter((p) => p.estado === 'superado' || p.estado === 'cerca'),
    metasActivas: metas.filter((g) => g.montoActual < g.montoObjetivo).slice(0, 3).map((g) => g.toJSON()),
    totalMetas: metas.length,
    recientes,
  });
});
