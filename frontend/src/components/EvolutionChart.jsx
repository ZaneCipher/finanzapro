import { useState } from 'react';
import { formatMoney, formatShort, monthLabel, monthShort } from '../utils/format.js';

const SERIES = [
  { key: 'ingresos', label: 'Ingresos', bar: 'bg-in' },
  { key: 'gastos', label: 'Gastos', bar: 'bg-out' },
];

// Escala con saltos redondos (1, 2 o 5 por una potencia de diez)
function niceScale(max) {
  if (max <= 0) return [0, 50, 100];
  const power = 10 ** Math.floor(Math.log10(max / 3));
  const step = [1, 2, 5, 10].map((n) => n * power).find((s) => max / s <= 4);
  return Array.from({ length: Math.ceil(max / step) + 1 }, (_, i) => i * step);
}

export default function EvolutionChart({ items }) {
  const [active, setActive] = useState(null);
  const ticks = niceScale(Math.max(...items.flatMap((m) => [m.ingresos, m.gastos])));
  const top = ticks.at(-1);

  return (
    <figure>
      <ul className="mb-4 flex gap-5 text-sm text-muted" aria-hidden="true">
        {SERIES.map((s) => (
          <li key={s.key} className="flex items-center gap-2"><span className={`h-3 w-3 rounded-[3px] ${s.bar}`} />{s.label}</li>
        ))}
      </ul>

      <div className="flex gap-3" role="group" aria-label="Ingresos y gastos de los últimos meses">
        <div className="relative w-11 shrink-0 text-right text-xs tabular-nums text-muted" aria-hidden="true">
          {ticks.map((t) => (
            <span key={t} className="absolute right-0 translate-y-1/2" style={{ bottom: `calc(1.75rem + (100% - 1.75rem) * ${t / top})` }}>{formatShort(t)}</span>
          ))}
        </div>
        <div className="relative h-56 flex-1">
          <div className="absolute inset-x-0 bottom-7 top-0" aria-hidden="true">
            {ticks.map((t) => <span key={t} className="absolute inset-x-0 border-t border-line" style={{ bottom: `${(t / top) * 100}%` }} />)}
          </div>
          <ul className="relative flex h-full">
            {items.map((m, i) => (
              <li
                key={m.periodo}
                tabIndex={0}
                aria-label={`${monthLabel(m.periodo)}: ingresos ${formatMoney(m.ingresos)}, gastos ${formatMoney(m.gastos)}`}
                onPointerEnter={() => setActive(i)}
                onPointerLeave={() => setActive(null)}
                onFocus={() => setActive(i)}
                onBlur={() => setActive(null)}
                className={`relative flex flex-1 flex-col rounded-lg transition-colors ${active === i ? 'bg-soft/70' : ''}`}
              >
                <div className="flex flex-1 items-end justify-center gap-0.5 px-1">
                  {SERIES.map((s) => (
                    <span key={s.key} className={`w-full max-w-5 rounded-t ${s.bar}`} style={{ height: `${(m[s.key] / top) * 100}%`, minHeight: m[s.key] > 0 ? 2 : 0 }} />
                  ))}
                </div>
                <span className={`h-7 pt-2 text-center text-xs ${i === items.length - 1 ? 'font-bold text-ink' : 'text-muted'}`}>{monthShort(m.periodo)}</span>
                {active === i && (
                  <div
                    className={`pointer-events-none absolute top-0 z-10 w-max rounded-lg border border-line bg-surface px-3 py-2 text-xs shadow-lg ${
                      i < items.length / 2 ? 'left-full ml-1' : 'right-full mr-1'
                    }`}
                    aria-hidden="true"
                  >
                    <p className="mb-1 font-semibold text-muted">{monthLabel(m.periodo)}</p>
                    {SERIES.map((s) => (
                      <p key={s.key} className="flex items-center gap-2">
                        <span className={`h-0.5 w-3 ${s.bar}`} /><strong className="text-ink">{formatMoney(m[s.key])}</strong><span className="text-muted">{s.label.toLowerCase()}</span>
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
              <tr><th className="py-1 text-left font-semibold">Mes</th><th className="font-semibold">Ingresos</th><th className="pl-4 font-semibold">Gastos</th></tr>
            </thead>
            <tbody>
              {items.map((m) => (
                <tr key={m.periodo} className="border-t border-line">
                  <th scope="row" className="py-1.5 text-left font-normal">{monthLabel(m.periodo)}</th>
                  <td>{formatMoney(m.ingresos)}</td>
                  <td className="pl-4">{formatMoney(m.gastos)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </figure>
  );
}
