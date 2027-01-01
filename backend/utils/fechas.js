// Las fechas se guardan en UTC a medianoche; "hoy" es el día del calendario de esta computadora
const dos = (n) => String(n).padStart(2, '0');

const hoy = (ahora = new Date()) => new Date(Date.UTC(ahora.getFullYear(), ahora.getMonth(), ahora.getDate()));

const periodoDe = (fecha) => `${fecha.getUTCFullYear()}-${dos(fecha.getUTCMonth() + 1)}`;

const mesSiguiente = (periodo) => {
  const [anio, mes] = periodo.split('-').map(Number);
  return periodoDe(new Date(Date.UTC(anio, mes, 1)));
};

// El día 31 pasa al último día en los meses más cortos
const fechaEnPeriodo = (periodo, dia) => {
  const [anio, mes] = periodo.split('-').map(Number);
  const ultimo = new Date(Date.UTC(anio, mes, 0)).getUTCDate();
  return new Date(Date.UTC(anio, mes - 1, Math.min(dia, ultimo)));
};

const rangoMes = (anio, mes) => ({ $gte: new Date(Date.UTC(anio, mes - 1, 1)), $lt: new Date(Date.UTC(anio, mes, 1)) });

// Mes pedido en la consulta (?anio=&mes=) o, si falta o no es válido, el actual
const mesPedido = ({ anio, mes }) => {
  const a = parseInt(anio, 10);
  const m = parseInt(mes, 10);
  if (a >= 1970 && a <= 9999 && m >= 1 && m <= 12) return { anio: a, mes: m };
  const h = hoy();
  return { anio: h.getUTCFullYear(), mes: h.getUTCMonth() + 1 };
};

module.exports = { hoy, periodoDe, mesSiguiente, fechaEnPeriodo, rangoMes, mesPedido };
