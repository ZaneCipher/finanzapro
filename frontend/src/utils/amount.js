import { getCurrency, MONEDAS } from './format.js';

// Separador decimal de la moneda elegida: coma en bolivianos, punto en pesos mexicanos
export const decimalSeparator = () =>
  new Intl.NumberFormat(MONEDAS[getCurrency()].locale).formatToParts(1.5).find((p) => p.type === 'decimal').value;

// Lee un monto escrito a mano: 12,50 · 12.50 · 1.234,50 · 1,234.50 · Bs 300
// Devuelve null si está vacío y NaN si no se entiende. Nunca ignora un separador en silencio.
export function parseAmount(text, { decimals = 2, grouping = true, negative = false, separator = decimalSeparator() } = {}) {
  const typed = String(text ?? '').replace(/[\s']/g, '');
  if (!typed) return null;
  if (negative && /^[-−]/.test(typed)) return -parseAmount(typed.slice(1), { decimals, grouping, separator });
  const clean = typed.replace(/^[^\d.,-]+/, '');
  if (!/^[\d.,]*\d$/.test(clean)) return NaN;

  const found = [...new Set(clean.match(/[.,]/g))];
  const last = clean.at(Math.max(clean.lastIndexOf('.'), clean.lastIndexOf(',')));
  let decimal = null;
  if (found.length === 2) decimal = last;
  else if (found.length === 1) {
    const parts = clean.split(last);
    // "1.234" son mil doscientos treinta y cuatro cuando el punto separa los miles en esa moneda
    const thousands = parts.length > 2 || (last !== separator && parts[1].length === 3 && /^[1-9]/.test(parts[0]));
    if (!thousands || !grouping) decimal = last;
  }

  const pieces = decimal ? clean.split(decimal) : [clean, ''];
  if (pieces.length > 2) return NaN;
  const [whole, fraction] = pieces;
  if (fraction.length > decimals) return NaN;
  if (/[.,]/.test(whole) && (!grouping || !/^\d{1,3}([.,]\d{3})+$/.test(whole))) return NaN;
  return Number(`${whole.replace(/[.,]/g, '') || 0}.${fraction || 0}`);
}

// Los bancos y aplicaciones con interés pueden dar montos y porcentajes muy detallados
export const DECIMALES_INTERES = 9;

// Para llenar un campo con un monto que ya existe
export function amountText(n) {
  if (n === null || n === undefined || n === '') return '';
  // Los números muy pequeños se escriben como 1e-7 si no se indica cuántos decimales se quieren
  const text = String(n).includes('e-') ? Number(n).toFixed(DECIMALES_INTERES).replace(/\.?0+$/, '') : String(n);
  return text.replace('.', decimalSeparator());
}
