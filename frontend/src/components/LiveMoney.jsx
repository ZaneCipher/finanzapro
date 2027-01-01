import { useEffect, useState } from 'react';
import { formatExact, formatLive, formatMoney } from '../utils/format.js';

const DIA = 86400000;

// Dinero con interés que sube a la vista. `valor` es lo que había al empezar el día (`desde`, en
// milisegundos) y `porDia`, lo que gana en un día completo.
export default function LiveMoney({ valor, porDia, desde, currency, detail = true }) {
  const [now, setNow] = useState(Date.now);
  const active = porDia > 0;

  useEffect(() => {
    if (!active) return undefined;
    const calm = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const timer = setInterval(() => setNow(Date.now()), detail && !calm ? 100 : 1000);
    return () => clearInterval(timer);
  }, [active, detail]);

  if (!active) return detail ? formatExact(valor, currency) : formatMoney(valor, currency);
  const live = valor + porDia * Math.max(0, (now - desde) / DIA);
  if (!detail) return formatMoney(live, currency);

  // Los dos primeros decimales van en grande y el resto, más pequeño
  const [, main, rest, symbol] = formatLive(live, currency).match(/^(.*[.,]\d\d)(\d+)(.*)$/);
  return <span className="whitespace-nowrap tabular-nums">{main}<span className="text-[0.65em] font-bold opacity-75">{rest}</span>{symbol}</span>;
}
