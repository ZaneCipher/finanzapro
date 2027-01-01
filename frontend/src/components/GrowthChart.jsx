import { useState } from 'react';
import { formatDate, formatMoney, formatShort, monthShort } from '../utils/format.js';
import { niceScale } from '../utils/scale.js';

const SERIES = [
  { key: 'interes', label: 'Interés ganado', bar: 'bg-gain' },
  { key: 'propio', label: 'Dinero que pusiste', bar: 'bg-in' },
];

// Columnas apiladas: abajo lo que se puso, arriba lo que se ganó. items: [{ fecha, valor, aportado }]
export default function GrowthChart({ items, currency }) {
  const [active, setActive] = useState(null);
  const points = items.map((p) => {
    // Si se retiró más de lo que se puso, lo que queda es todo interés
    const propio = Math.min(p.valor, Math.max(0, p.aportado));
    return { ...p, propio, interes: p.valor - propio };
  });
  const ticks = niceScale(Math.max(...points.map((p) => p.valor)));
  const top = ticks.at(-1);
  const byMonth = new Date(items[1].fecha) - new Date(items[0].fecha) < 32 * 86400000;
  const every = Math.ceil(points.length / 7);
  const label = (p, i) => {
    if (i === 0) return 'Hoy';
    if (i % every !== 0) return '';
    return byMonth ? monthShort(p.fecha.slice(0, 7)) : p.fecha.slice(0, 4);
  };

  return (
    <figure>
      <ul className="mb-4 flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted" aria-hidden="true">
        {[...SERIES].reverse().map((s) => (
          <li key={s.key} className="flex items-center gap-2"><span className={`h-3 w-3 rounded-[3px] ${s.bar}`} />{s.label}</li>
        ))}
      </ul>

      <div className="flex gap-3" role="group" aria-label="Valor estimado con el tiempo">
        <div className="relative w-11 shrink-0 text-right text-xs tabular-nums text-muted" aria-hidden="true">
          {ticks.map((t) => (
            <span key={t} className="absolute right-0 translate-y-1/2" style={{ bottom: `calc(1.75rem + (100% - 1.75rem) * ${t / top})` }}>{formatShort(t)}</span>
          ))}
        </div>
        <div className="relative h-56 min-w-0 flex-1">
          <div className="absolute inset-x-0 bottom-7 top-0" aria-hidden="true">
            {ticks.map((t) => <span key={t} className="absolute inset-x-0 border-t border-line" style={{ bottom: `${(t / top) * 100}%` }} />)}
          </div>
          <ul className="relative flex h-full">
            {points.map((p, i) => (
              <li
                key={p.fecha}
                tabIndex={0}
                aria-label={`${formatDate(p.fecha)}: ${formatMoney(p.valor, currency)}, de los que ${formatMoney(p.interes, currency)} son interés`}
                onPointerEnter={() => setActive(i)}
                onPointerLeave={() => setActive(null)}
                onFocus={() => setActive(i)}
                onBlur={() => setActive(null)}
                className={`relative flex min-w-0 flex-1 flex-col items-center rounded-lg transition-colors ${active === i ? 'bg-soft/70' : ''}`}
              >
                <div className="flex w-full flex-1 flex-col items-center justify-end px-px">
                  <div className="flex w-full max-w-6 flex-col gap-0.5 overflow-hidden rounded-t" style={{ height: `${(p.valor / top) * 100}%` }}>
                    {SERIES.map((s) => p[s.key] > 0 && <span key={s.key} className={`min-h-px ${s.bar}`} style={{ flex: `${p[s.key]} 0 0` }} />)}
                  </div>
                </div>
                <span className={`h-7 whitespace-nowrap pt-2 text-center text-xs ${i === 0 ? 'font-bold text-ink' : 'text-muted'}`}>{label(p, i)}</span>
                {active === i && (
                  <div
                    className={`pointer-events-none absolute top-0 z-10 w-max rounded-lg border border-line bg-surface px-3 py-2 text-xs shadow-lg ${
                      i < points.length / 2 ? 'left-full ml-1' : 'right-full mr-1'
                    }`}
                    aria-hidden="true"
                  >
                    <p className="font-semibold text-muted">{formatDate(p.fecha)}</p>
                    <p className="mb-1 text-sm font-extrabold">{formatMoney(p.valor, currency)}</p>
                    {SERIES.map((s) => (
                      <p key={s.key} className="flex items-center gap-2">
                        <span className={`h-0.5 w-3 ${s.bar}`} /><strong>{formatMoney(p[s.key], currency)}</strong><span className="text-muted">{s.label.toLowerCase()}</span>
                      </p>
                    ))}
                  </div>
                )}
              </li>
            ))}
          </ul>
        </div>
      </div>

      <details className="mt-3 text-sm">
        <summary className="w-fit cursor-pointer font-semibold text-muted hover:text-ink">Ver en tabla</summary>
        <div className="mt-2 overflow-x-auto">
          <table className="w-full text-right tabular-nums">
            <thead className="text-muted">
              <tr><th className="py-1 text-left font-semibold">Fecha</th><th className="pl-4 font-semibold">Pusiste</th><th className="pl-4 font-semibold">Interés</th><th className="pl-4 font-semibold">Total</th></tr>
            </thead>
            <tbody>
              {points.map((p) => (
                <tr key={p.fecha} className="border-t border-line">
                  <th scope="row" className="whitespace-nowrap py-1.5 text-left font-normal">{formatDate(p.fecha)}</th>
                  <td className="whitespace-nowrap pl-4">{formatMoney(p.propio, currency)}</td>
                  <td className="whitespace-nowrap pl-4">{formatMoney(p.interes, currency)}</td>
                  <td className="whitespace-nowrap pl-4 font-bold">{formatMoney(p.valor, currency)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </figure>
  );
}
