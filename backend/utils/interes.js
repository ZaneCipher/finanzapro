// Cálculo día por día de un ahorro con interés anual. El dinero que entra o sale cuenta desde su fecha.
const DIA = 86400000;
const numero = (fecha) => Math.round(new Date(fecha).getTime() / DIA);
const redondear = (n) => Math.round(n * 100) / 100;

// Cuándo el interés ganado pasa a generar más interés
const tocaPagar = {
  diario: () => true,
  // Tasa efectiva (TEA o APY): el porcentaje ya es lo que se gana en un año completo
  efectiva: () => true,
  mensual: (dia) => new Date(dia * DIA).getUTCDate() === 1,
  anual: (dia, inicio) => {
    const [d, i] = [new Date(dia * DIA), new Date(inicio * DIA)];
    const aniversario = Date.UTC(d.getUTCFullYear(), i.getUTCMonth(), i.getUTCDate());
    return aniversario === d.getTime();
  },
};

const tasaDiaria = (pago, tasa) => (pago === 'efectiva' ? (1 + tasa / 100) ** (1 / 365) - 1 : tasa / 100 / 365);

// Devuelve el estado en cada una de las fechas pedidas (en orden) y, si los retiros superan lo que
// había, la fecha en que pasa. Los movimientos con `limitado` retiran como mucho lo disponible.
function simular({ pago, tasas, movimientos }, fechas) {
  const movs = movimientos.map((m) => ({ dia: numero(m.fecha), monto: m.monto, limitado: m.limitado })).sort((a, b) => a.dia - b.dia || b.monto - a.monto);
  const cambios = tasas.map((t) => ({ dia: numero(t.desde), diaria: tasaDiaria(pago, t.valor) })).sort((a, b) => a.dia - b.dia);
  const pedidas = fechas.map(numero);
  const puntos = [];
  if (!movs.length) return { puntos: fechas.map(() => ({ valor: 0, aportado: 0, ganado: 0 })), faltaEn: null };

  const inicio = movs[0].dia;
  let [saldo, pendiente, aportado, m, t, faltaEn] = [0, 0, 0, 0, 0, null];
  const anotar = () => {
    const valor = redondear(saldo + pendiente);
    puntos.push({ valor, aportado: redondear(aportado), ganado: redondear(valor - aportado) });
  };
  while (puntos.length < pedidas.length && pedidas[puntos.length] < inicio) anotar();

  for (let dia = inicio; puntos.length < pedidas.length; dia++) {
    if (dia > inicio) {
      while (t + 1 < cambios.length && cambios[t + 1].dia < dia) t++;
      pendiente += saldo * cambios[t].diaria;
      if (tocaPagar[pago](dia, inicio)) [saldo, pendiente] = [saldo + pendiente, 0];
    }
    for (; m < movs.length && movs[m].dia === dia; m++) {
      const monto = movs[m].limitado ? Math.max(movs[m].monto, -redondear(saldo + pendiente)) : movs[m].monto;
      saldo += monto;
      aportado += monto;
      if (saldo < 0) [saldo, pendiente] = [saldo + pendiente, 0];
      // Un centavo de margen: se retira lo que se ve en pantalla, que está redondeado
      if (saldo < -0.01) faltaEn ??= new Date(dia * DIA);
      if (saldo < 0) saldo = 0;
    }
    while (pedidas[puntos.length] === dia) anotar();
  }
  return { puntos, faltaEn };
}

module.exports = { simular, redondear };
