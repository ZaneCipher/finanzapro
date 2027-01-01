import { getCurrency } from './format.js';

export const enDolares = () => getCurrency() === 'USD';

// Un ahorro en dólares se muestra como tal, salvo que toda la aplicación ya esté en dólares
export const monedaDe = (ahorro) => (ahorro.moneda === 'USD' && !enDolares() ? 'USD' : undefined);

// Cambia los montos de un ahorro o de un total. El resto de los datos queda igual.
export const convertir = (datos, factor) => ({
  ...datos,
  valor: datos.valor * factor,
  aportado: datos.aportado * factor,
  ganado: datos.ganado * factor,
  porDia: datos.porDia * factor,
});

// Suma lo que está en la moneda elegida y lo que está en dólares
export function sumarDivisas({ dolares, ...total }, precioDolar) {
  const d = convertir(dolares, enDolares() ? 1 : precioDolar || 0);
  return { ...total, valor: total.valor + d.valor, aportado: total.aportado + d.aportado, ganado: total.ganado + d.ganado, porDia: total.porDia + d.porDia };
}
