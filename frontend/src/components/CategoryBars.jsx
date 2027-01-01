import { CATEGORY_ICONS } from '../utils/constants.js';
import { formatMoney } from '../utils/format.js';

export default function CategoryBars({ items }) {
  const max = Math.max(...items.map((it) => it.total));
  return (
    <ul className="space-y-4">
      {items.map((it) => {
        const Icon = CATEGORY_ICONS[it.categoria] || CATEGORY_ICONS.Otros;
        return (
          <li key={it.categoria}>
            <div className="flex items-center justify-between gap-3 text-sm">
              <span className="flex items-center gap-2 font-semibold"><Icon className="h-4 w-4 text-muted" aria-hidden="true" />{it.categoria}</span>
              <span className="text-right"><strong>{formatMoney(it.total)}</strong> <span className="inline-block w-12 text-muted">{Math.round(it.porcentaje)}%</span></span>
            </div>
            <div className="mt-1.5 h-2" aria-hidden="true">
              <div className="h-full min-w-1 rounded-r bg-out" style={{ width: `${(it.total / max) * 100}%` }} />
            </div>
          </li>
        );
      })}
    </ul>
  );
}
