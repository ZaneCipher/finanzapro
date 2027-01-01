const Saving = require('../models/Saving');
const { simular, redondear, DECIMALES } = require('../utils/interes');
const { hoy } = require('../utils/fechas');
const fallo = require('../utils/errores');

// Con porDia y desde (cuándo empezó el día) la interfaz muestra cómo sube el valor a cada momento
const estadoDeHoy = (ahorro) => {
  const { puntos, porDia } = simular(ahorro, [hoy()]);
  return { ...puntos[0], porDia, desde: new Date().setHours(0, 0, 0, 0) };
};

// Agregar, quitar o borrar algo con fecha pasada puede dejar un retiro posterior sin dinero suficiente
const exigirFondos = (ahorro) => {
  const { faltaEn } = simular(ahorro, [hoy()]);
  if (faltaEn) throw fallo(400, `No alcanza: el ${faltaEn.toLocaleDateString('es-BO', { timeZone: 'UTC' })} se quitaría más dinero del que había`);
};

const sumar = (estados) => {
  const total = (k) => redondear(estados.reduce((n, e) => n + e[k], 0), DECIMALES);
  return { valor: total('valor'), aportado: total('aportado'), ganado: total('ganado'), porDia: estados.reduce((n, e) => n + e.porDia, 0), desde: new Date().setHours(0, 0, 0, 0) };
};

const totalConInteres = async (usuario) => {
  const ahorros = await Saving.find({ usuario });
  return { cantidad: ahorros.length, ...sumar(ahorros.map(estadoDeHoy)) };
};

module.exports = { estadoDeHoy, exigirFondos, sumar, totalConInteres };
