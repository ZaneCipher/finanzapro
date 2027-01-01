// Monedas disponibles en Cuenta. Cambiarla solo cambia el símbolo: no convierte los montos.
export const MONEDAS = {
  BOB: { nombre: 'Boliviano', locale: 'es-BO' },
  ARS: { nombre: 'Peso argentino', locale: 'es-AR' },
  CLP: { nombre: 'Peso chileno', locale: 'es-CL' },
  COP: { nombre: 'Peso colombiano', locale: 'es-CO' },
  MXN: { nombre: 'Peso mexicano', locale: 'es-MX' },
  UYU: { nombre: 'Peso uruguayo', locale: 'es-UY' },
  PYG: { nombre: 'Guaraní', locale: 'es-PY' },
  PEN: { nombre: 'Sol', locale: 'es-PE' },
  USD: { nombre: 'Dólar', locale: 'es-EC' },
  EUR: { nombre: 'Euro', locale: 'es-ES' },
};

const KEY = 'finanzapro_moneda';
const LOCALE = 'es-BO';

export const getCurrency = () => (MONEDAS[localStorage.getItem(KEY)] ? localStorage.getItem(KEY) : 'BOB');

const createFormats = () => {
  const currency = getCurrency();
  const { locale } = MONEDAS[currency];
  const create = (options) => ({
    money: new Intl.NumberFormat(locale, { style: 'currency', ...options }),
    exact: new Intl.NumberFormat(locale, { style: 'currency', ...options, maximumFractionDigits: 9 }),
    live: new Intl.NumberFormat(locale, { style: 'currency', ...options, minimumFractionDigits: 9, maximumFractionDigits: 9 }),
  });
  return {
    main: create({ currency }),
    // Como "USD", porque varias monedas de la lista también usan el signo $
    USD: create({ currency: 'USD', currencyDisplay: 'code' }),
    short: new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }),
  };
};
let formats = createFormats();

export const setCurrency = (currency) => {
  localStorage.setItem(KEY, currency);
  formats = createFormats();
};

// currency: 'USD' para mostrar dólares junto a la moneda elegida; sin él, la moneda elegida
export const formatMoney = (n, currency = 'main') => formats[currency].money.format(Number(n) || 0);

// Muestra todos los decimales que tenga el monto, hasta nueve
export const formatExact = (n, currency = 'main') => formats[currency].exact.format(Number(n) || 0);

// Siempre con nueve decimales, para que el contador no cambie de ancho
export const formatLive = (n, currency = 'main') => formats[currency].live.format(n);

// Para los ejes: 800, 4.500, 12 mil, 1,5 M
export const formatShort = (n) => {
  if (n >= 1e6) return `${formats.short.format(n / 1e6)} M`;
  if (n >= 1e4) return `${formats.short.format(n / 1e3)} mil`;
  return formats.short.format(n);
};

// Las fechas se guardan en UTC (medianoche) para evitar desfases por zona horaria
const formatUTC = (iso, options) => new Date(iso).toLocaleDateString(LOCALE, { ...options, timeZone: 'UTC' });
const capitalize = (text) => text.charAt(0).toUpperCase() + text.slice(1);

export const formatDate = (iso) => formatUTC(iso, { day: 'numeric', month: 'short', year: 'numeric' });
export const formatDay = (iso) => capitalize(formatUTC(iso, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }));

export const toInputDate = (iso) => (iso ? String(iso).slice(0, 10) : '');

const pad = (n) => String(n).padStart(2, '0');

export const todayInput = () => {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

export const currentMonthInput = () => todayInput().slice(0, 7);

export const shiftMonth = (ym, delta) => {
  const [y, m] = ym.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1 + delta, 1)).toISOString().slice(0, 7);
};

export const monthLabel = (ym) => capitalize(formatUTC(`${ym}-01`, { month: 'long', year: 'numeric' }));
export const monthName = (ym) => formatUTC(`${ym}-01`, { month: 'long' });
export const monthShort = (ym) => capitalize(formatUTC(`${ym}-01`, { month: 'short' }).replace('.', ''));

export const daysUntil = (iso) => {
  const target = new Date(iso);
  const now = new Date();
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.ceil((Date.UTC(target.getUTCFullYear(), target.getUTCMonth(), target.getUTCDate()) - today) / 86400000);
};
