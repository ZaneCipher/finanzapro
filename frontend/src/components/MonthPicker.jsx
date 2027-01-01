import { ChevronLeft, ChevronRight } from 'lucide-react';
import { currentMonthInput, monthLabel, shiftMonth } from '../utils/format.js';

// Con allowAll, el texto del centro alterna entre un mes y todos los meses (valor vacío)
export default function MonthPicker({ value, onChange, allowAll = false }) {
  const base = value || currentMonthInput();
  const text = value ? monthLabel(value) : 'Todos los meses';
  return (
    <div className="flex items-center rounded-lg border border-line bg-surface" role="group" aria-label="Mes">
      <button type="button" onClick={() => onChange(value ? shiftMonth(base, -1) : base)} aria-label="Mes anterior" className="btn-icon">
        <ChevronLeft className="h-4 w-4" aria-hidden="true" />
      </button>
      {allowAll ? (
        <button type="button" onClick={() => onChange(value ? '' : base)} title={value ? 'Ver todos los meses' : 'Ver este mes'} className="min-w-36 flex-1 py-2.5 text-center text-sm font-bold text-ink">
          {text}
        </button>
      ) : (
        <span className="min-w-36 flex-1 text-center text-sm font-bold text-ink" aria-live="polite">{text}</span>
      )}
      <button type="button" onClick={() => onChange(value ? shiftMonth(base, 1) : base)} aria-label="Mes siguiente" className="btn-icon">
        <ChevronRight className="h-4 w-4" aria-hidden="true" />
      </button>
    </div>
  );
}
