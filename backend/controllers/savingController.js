const Saving = require('../models/Saving');
const asyncHandler = require('../middleware/asyncHandler');
const { simular, redondear } = require('../utils/interes');
const { hoy, periodoDe, fechaEnPeriodo } = require('../utils/fechas');

const MAX_MONTO = 1e12;
const MAX_ANIOS = 30;
const MAX_MOVIMIENTOS = 2000;

const fallar = (res, mensaje, codigo = 400) => {
  res.status(codigo);
  throw new Error(mensaje);
};

const leerNumero = (res, valor, min, max, mensaje) => {
  const n = typeof valor === 'string' && valor.trim() === '' ? NaN : Number(valor ?? NaN);
  if (!Number.isFinite(n) || n < min || n > max) fallar(res, mensaje);
  return n;
};
const leerMonto = (res, valor) => redondear(leerNumero(res, valor, 0.01, MAX_MONTO, 'El monto debe ser mayor a 0'));
const leerTasa = (res, valor) => leerNumero(res, valor, 0, 1000, 'El porcentaje anual debe estar entre 0 y 1000');
const leerPlan = (res, valor) => redondear(leerNumero(res, valor, -MAX_MONTO, MAX_MONTO, 'El monto de cada mes no es válido'));

const leerFecha = (res, valor) => {
  const fecha = valor === undefined ? hoy() : new Date(valor);
  const limite = hoy();
  limite.setUTCFullYear(limite.getUTCFullYear() - MAX_ANIOS);
  if (Number.isNaN(fecha.getTime()) || fecha > hoy() || fecha < limite) fallar(res, 'Elige una fecha de hoy o anterior');
  return new Date(Date.UTC(fecha.getUTCFullYear(), fecha.getUTCMonth(), fecha.getUTCDate()));
};

const tasaActual = (ahorro) => ahorro.tasas.at(-1).valor;

const resumir = (ahorro) => {
  const { _id, nombre, pago, planMensual, movimientos } = ahorro;
  return {
    id: _id,
    nombre,
    pago,
    planMensual,
    tasa: tasaActual(ahorro),
    ...simular(ahorro, [hoy()]).puntos[0],
    movimientos: movimientos.map(({ _id: id, fecha, monto }) => ({ id, fecha, monto })).sort((a, b) => b.fecha - a.fecha || String(b.id).localeCompare(String(a.id))),
  };
};

// Agregar, quitar o borrar algo con fecha pasada puede dejar un retiro posterior sin dinero suficiente
const guardar = async (ahorro, res) => {
  const { faltaEn } = simular(ahorro, [hoy()]);
  if (faltaEn) fallar(res, `No alcanza: el ${faltaEn.toLocaleDateString('es-BO', { timeZone: 'UTC' })} se quitaría más dinero del que había`);
  await ahorro.save();
};

const findOwned = async (req, res) => {
  const ahorro = await Saving.findOne({ _id: req.params.id, usuario: req.user._id });
  return ahorro || fallar(res, 'Ahorro no encontrado', 404);
};

exports.list = asyncHandler(async (req, res) => {
  const ahorros = (await Saving.find({ usuario: req.user._id }).sort({ createdAt: 1 })).map(resumir);
  const sumar = (k) => redondear(ahorros.reduce((n, a) => n + a[k], 0));
  res.json({ ahorros, total: { valor: sumar('valor'), aportado: sumar('aportado'), ganado: sumar('ganado') } });
});

exports.create = asyncHandler(async (req, res) => {
  const fecha = leerFecha(res, req.body.fecha);
  const ahorro = new Saving({
    usuario: req.user._id,
    nombre: req.body.nombre,
    pago: req.body.pago,
    tasas: [{ desde: fecha, valor: leerTasa(res, req.body.tasa) }],
    movimientos: [{ fecha, monto: leerMonto(res, req.body.monto) }],
  });
  await ahorro.save();
  res.status(201).json(resumir(ahorro));
});

exports.update = asyncHandler(async (req, res) => {
  const ahorro = await findOwned(req, res);
  const { nombre, pago, tasa, tasaDesde, planMensual } = req.body;
  if (nombre !== undefined) ahorro.nombre = nombre;
  if (pago !== undefined) ahorro.pago = pago;
  if (planMensual !== undefined) ahorro.planMensual = leerPlan(res, planMensual);
  if (tasa !== undefined) {
    const valor = leerTasa(res, tasa);
    if (tasaDesde === 'inicio') ahorro.tasas = [{ desde: ahorro.tasas[0].desde, valor }];
    else if (valor !== tasaActual(ahorro)) {
      const anteriores = ahorro.tasas.filter((t) => t.desde < hoy());
      ahorro.tasas = [...anteriores, { desde: hoy(), valor }];
    }
  }
  await ahorro.validate();
  await guardar(ahorro, res);
  res.json(resumir(ahorro));
});

exports.remove = asyncHandler(async (req, res) => {
  const ahorro = await findOwned(req, res);
  await ahorro.deleteOne();
  res.json({ message: 'Ahorro eliminado' });
});

exports.addMovement = asyncHandler(async (req, res) => {
  const ahorro = await findOwned(req, res);
  const { tipo } = req.body;
  if (!['agregar', 'quitar'].includes(tipo)) fallar(res, 'Indica si agregas o quitas dinero');
  if (ahorro.movimientos.length >= MAX_MOVIMIENTOS) fallar(res, 'Este ahorro ya tiene demasiados movimientos');
  const monto = leerMonto(res, req.body.monto);
  ahorro.movimientos.push({ fecha: leerFecha(res, req.body.fecha), monto: tipo === 'quitar' ? -monto : monto });
  await guardar(ahorro, res);
  res.status(201).json(resumir(ahorro));
});

exports.removeMovement = asyncHandler(async (req, res) => {
  const ahorro = await findOwned(req, res);
  const mov = ahorro.movimientos.id(req.params.movId) || fallar(res, 'Movimiento no encontrado', 404);
  mov.deleteOne();
  await guardar(ahorro, res);
  res.json(resumir(ahorro));
});

// Cómo crecería desde hoy con la tasa actual y una cantidad fija cada mes
exports.projection = asyncHandler(async (req, res) => {
  const ahorro = await findOwned(req, res);
  const anios = Math.trunc(leerNumero(res, req.query.anios ?? 5, 1, MAX_ANIOS, `Elige entre 1 y ${MAX_ANIOS} años`));
  const plan = leerPlan(res, req.query.plan ?? ahorro.planMensual);
  const inicio = hoy();
  const enMeses = (n) => fechaEnPeriodo(periodoDe(new Date(Date.UTC(inicio.getUTCFullYear(), inicio.getUTCMonth() + n, 1))), inicio.getUTCDate());

  const futuros = plan === 0 ? [] : Array.from({ length: anios * 12 }, (_, i) => ({ fecha: enMeses(i + 1), monto: plan, limitado: true }));
  const paso = anios === 1 ? 1 : 12;
  const fechas = Array.from({ length: (anios * 12) / paso + 1 }, (_, i) => enMeses(i * paso));
  const { puntos } = simular({ pago: ahorro.pago, tasas: ahorro.tasas, movimientos: [...ahorro.movimientos, ...futuros] }, fechas);
  res.json({ plan, puntos: puntos.map((p, i) => ({ fecha: fechas[i], ...p })) });
});
