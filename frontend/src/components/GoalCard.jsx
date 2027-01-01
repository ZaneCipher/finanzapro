import { Pencil, Trash2 } from 'lucide-react';
import { GOAL_COLORS, GOAL_ICONS } from '../utils/constants.js';
import { daysUntil, formatDate, formatMoney } from '../utils/format.js';
import ProgressBar from './ProgressBar.jsx';

const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;

// Qué falta para llegar a tiempo, en una frase
function consejo(goal) {
  const restante = Math.max(0, goal.montoObjetivo - goal.montoActual);
  const days = daysUntil(goal.fechaLimite);
  if (restante === 0) return 'Meta alcanzada';
  if (days < 0) return `Faltan ${formatMoney(restante)}. Venció hace ${plural(-days, 'día', 'días')}.`;
  if (days <= 31) return `Faltan ${formatMoney(restante)} y ${days === 0 ? 'vence hoy' : `queda${days === 1 ? '' : 'n'} ${plural(days, 'día', 'días')}`}.`;
  const meses = Math.ceil(days / 30.44);
  return `Ahorra ${formatMoney(Math.ceil((restante / meses) * 100) / 100)} al mes para llegar a tiempo.`;
}

export default function GoalCard({ goal, onContribute, onEdit, onDelete }) {
  const Icon = GOAL_ICONS[goal.icono] || GOAL_ICONS.Target;
  const color = GOAL_COLORS[goal.color] || GOAL_COLORS.emerald;

  return (
    <article className="card flex flex-col">
      <div className="flex items-start gap-3">
        <span className={`rounded-xl p-2.5 ${color.soft}`}><Icon className="h-5 w-5" aria-hidden="true" /></span>
        <div className="min-w-0 flex-1">
          <h3 className="break-words font-bold leading-snug">{goal.titulo}</h3>
          <p className="text-sm text-muted">{formatDate(goal.fechaLimite)}</p>
        </div>
        <div className="-mr-2 -mt-1 flex">
          <button onClick={() => onEdit(goal)} aria-label={`Editar ${goal.titulo}`} className="btn-icon"><Pencil className="h-4 w-4" /></button>
          <button onClick={() => onDelete(goal)} aria-label={`Eliminar ${goal.titulo}`} className="btn-icon hover:!text-bad"><Trash2 className="h-4 w-4" /></button>
        </div>
      </div>

      <div className="mt-6 flex items-baseline justify-between gap-2">
        <p><strong className="text-xl font-extrabold">{formatMoney(goal.montoActual)}</strong> <span className="text-sm text-muted">de {formatMoney(goal.montoObjetivo)}</span></p>
        <span className="text-sm font-bold">{Math.floor(goal.progreso)}%</span>
      </div>
      <div className="mt-3"><ProgressBar value={goal.progreso} barClass={color.bar} label={`Progreso de ${goal.titulo}`} /></div>
      <p className="mb-5 mt-3 text-sm text-muted">{consejo(goal)}</p>
      <button onClick={() => onContribute(goal)} className="btn-ghost mt-auto w-full">Abonar</button>
    </article>
  );
}
