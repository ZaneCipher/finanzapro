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

const sumarIguales = (estados) => {
  const total = (k) => redondear(estados.reduce((n, e) => n + e[k], 0), DECIMALES);
  return { valor: total('valor'), aportado: total('aportado'), ganado: total('ganado'), porDia: estados.reduce((n, e) => n + e.porDia, 0), desde: new Date().setHours(0, 0, 0, 0) };
};

// Lo que está en dólares va aparte: la interfaz lo convierte con el precio que puso la persona
const sumar = (estados) => ({
  ...sumarIguales(estados.filter((e) => e.moneda !== 'USD')),
  dolares: sumarIguales(estados.filter((e) => e.moneda === 'USD')),
});

const precioValido = (n) => typeof n === 'number' && n > 0 && n <= 1e9;

// Sin el precio del dólar no se podría sumar con lo demás
const exigirPrecio = (moneda, usuario) => {
  if (moneda === 'USD' && !precioValido(usuario.precioDolar)) throw fallo(400, 'Escribe primero cuánto vale un dólar');
};

const totalConInteres = async (usuario) => {
  const ahorros = await Saving.find({ usuario });
  return { cantidad: ahorros.length, ...sumar(ahorros.map((a) => ({ moneda: a.moneda, ...estadoDeHoy(a) }))) };
};

module.exports = { estadoDeHoy, exigirFondos, exigirPrecio, precioValido, sumar, totalConInteres };
