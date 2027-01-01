import { CATEGORY_ICONS } from '../utils/constants.js';
import { formatMoney } from '../utils/format.js';

export default function TransactionRow({ item, detail, muted = false, children }) {
  const Icon = CATEGORY_ICONS[item.categoria] || CATEGORY_ICONS.Otros;
  const income = item.tipo === 'ingreso';
  return (
    <li className="flex items-center gap-3 py-3">
      <span className="rounded-full bg-soft p-2.5 text-muted"><Icon className="h-4 w-4" aria-hidden="true" /></span>
      <div className={`min-w-0 flex-1 ${muted ? 'opacity-60' : ''}`}>
        <p className="line-clamp-2 break-words text-sm font-bold">{item.descripcion || item.categoria}</p>
        <p className="truncate text-sm text-muted">{detail}</p>
      </div>
      <span className={`shrink-0 text-sm font-bold tabular-nums ${income ? 'text-good' : ''} ${muted ? 'opacity-60' : ''}`}>
        {income ? '+' : '−'}{formatMoney(item.monto)}
      </span>
      {children && <div className="-mr-2 flex shrink-0">{children}</div>}
    </li>
  );
}
