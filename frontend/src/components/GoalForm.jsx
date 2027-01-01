import { useState } from 'react';
import { GOAL_COLORS, GOAL_ICONS } from '../utils/constants.js';
import { toInputDate } from '../utils/format.js';
import { amountText, parseAmount } from '../utils/amount.js';
import useSubmit from '../hooks/useSubmit.js';
import AmountInput from './AmountInput.jsx';
import ErrorAlert from './ErrorAlert.jsx';
import FormActions from './FormActions.jsx';

const ICON_LABELS = { Target: 'Diana', Plane: 'Viaje', Home: 'Casa', Car: 'Auto', GraduationCap: 'Estudios', Laptop: 'Equipo', HeartPulse: 'Salud', Gift: 'Regalo', Umbrella: 'Emergencia', PiggyBank: 'Ahorro' };

export default function GoalForm({ initial, onSubmit, onCancel }) {
  const [form, setForm] = useState({
    titulo: initial?.titulo || '',
    montoObjetivo: amountText(initial?.montoObjetivo),
    fechaLimite: initial ? toInputDate(initial.fechaLimite) : '',
    icono: initial?.icono || 'PiggyBank',
    color: initial?.color || 'emerald',
  });
  const { saving, error, submit } = useSubmit(() => onSubmit({ ...form, montoObjetivo: parseAmount(form.montoObjetivo) }));
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  return (
    <form onSubmit={submit} className="space-y-5">
      <div>
        <label htmlFor="titulo" className="label">Título</label>
        <input id="titulo" required maxLength={80} autoFocus className="input" value={form.titulo} onChange={(e) => set('titulo', e.target.value)} placeholder="Ej.: Viaje a Uyuni" />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label htmlFor="objetivo" className="label">Monto objetivo</label>
          <AmountInput id="objetivo" required value={form.montoObjetivo} onChange={(v) => set('montoObjetivo', v)} />
        </div>
        <div>
          <label htmlFor="limite" className="label">Fecha límite</label>
          <input id="limite" type="date" required className="input" value={form.fechaLimite} onChange={(e) => set('fechaLimite', e.target.value)} />
        </div>
      </div>

      <fieldset>
        <legend className="label">Icono</legend>
        <div className="grid grid-cols-5 gap-2">
          {Object.entries(GOAL_ICONS).map(([name, Icon]) => (
            <button
              key={name}
              type="button"
              onClick={() => set('icono', name)}
              aria-label={ICON_LABELS[name]}
              title={ICON_LABELS[name]}
              aria-pressed={form.icono === name}
              className={`flex justify-center rounded-lg border p-2.5 transition-colors ${form.icono === name ? 'border-primary bg-soft text-primary' : 'border-line text-muted hover:bg-soft'}`}
            >
              <Icon className="h-5 w-5" />
            </button>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend className="label">Color</legend>
        <div className="flex gap-3 p-1">
          {Object.entries(GOAL_COLORS).map(([name, c]) => (
            <button
              key={name}
              type="button"
              onClick={() => set('color', name)}
              aria-label={c.nombre}
              title={c.nombre}
              aria-pressed={form.color === name}
              className={`h-8 w-8 rounded-full ${c.dot} ${form.color === name ? 'ring-2 ring-ink ring-offset-2 ring-offset-surface' : ''}`}
            />
          ))}
        </div>
      </fieldset>

      <ErrorAlert message={error} />
      <FormActions saving={saving} label={initial ? 'Guardar' : 'Crear meta'} onCancel={onCancel} />
    </form>
  );
}
