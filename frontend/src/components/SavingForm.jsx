import { useState } from 'react';
import { formatMoney, todayInput } from '../utils/format.js';
import useSubmit from '../hooks/useSubmit.js';
import ErrorAlert from './ErrorAlert.jsx';
import FormActions from './FormActions.jsx';

export const PAGOS = {
  mensual: 'Cada mes',
  diario: 'Cada día',
  anual: 'Cada año',
  efectiva: 'El porcentaje ya es efectivo (TEA o APY)',
};

export function SavingForm({ initial, onSubmit, onCancel }) {
  const [form, setForm] = useState({
    nombre: initial?.nombre || '',
    tasa: initial?.tasa ?? '',
    pago: initial?.pago || 'mensual',
    monto: '',
    fecha: todayInput(),
    tasaDesde: 'hoy',
  });
  const { saving, error, submit } = useSubmit(() => onSubmit(initial ? { nombre: form.nombre, tasa: form.tasa, pago: form.pago, tasaDesde: form.tasaDesde } : form));
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const rateChanged = initial && form.tasa !== '' && Number(form.tasa) !== initial.tasa;

  return (
    <form onSubmit={submit} className="space-y-4">
      <div>
        <label htmlFor="ahorro-nombre" className="label">Banco o aplicación</label>
        <input id="ahorro-nombre" required maxLength={60} autoFocus className="input" value={form.nombre} onChange={set('nombre')} placeholder="Ej.: Caja de ahorro" />
      </div>
      {!initial && (
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="ahorro-monto" className="label">Dinero que pones</label>
            <input id="ahorro-monto" type="number" step="0.01" min="0.01" inputMode="decimal" required className="input" value={form.monto} onChange={set('monto')} placeholder="0.00" />
          </div>
          <div>
            <label htmlFor="ahorro-fecha" className="label">¿Desde cuándo?</label>
            <input id="ahorro-fecha" type="date" required max={todayInput()} className="input" value={form.fecha} onChange={set('fecha')} />
          </div>
        </div>
      )}
      <div>
        <label htmlFor="ahorro-tasa" className="label">Porcentaje anual</label>
        <div className="relative">
          <input id="ahorro-tasa" type="number" step="any" min="0" max="1000" inputMode="decimal" required className="input !pr-9" value={form.tasa} onChange={set('tasa')} placeholder="Ej.: 5" />
          <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm text-muted" aria-hidden="true">%</span>
        </div>
      </div>
      {rateChanged && (
        <fieldset className="space-y-2 rounded-lg bg-soft px-3 py-3 text-sm">
          <legend className="sr-only">Desde cuándo vale el porcentaje nuevo</legend>
          {[['hoy', 'Cambió: usarlo desde hoy'], ['inicio', 'Estaba mal escrito: corregirlo desde el principio']].map(([value, text]) => (
            <label key={value} className="flex cursor-pointer items-start gap-2.5">
              <input type="radio" name="tasaDesde" value={value} checked={form.tasaDesde === value} onChange={set('tasaDesde')} className="mt-0.5 h-4 w-4 accent-primary" />
              {text}
            </label>
          ))}
        </fieldset>
      )}
      <div>
        <label htmlFor="ahorro-pago" className="label">¿Cada cuánto te pagan el interés?</label>
        <select id="ahorro-pago" className="input" value={form.pago} onChange={set('pago')}>
          {Object.entries(PAGOS).map(([value, text]) => <option key={value} value={value}>{text}</option>)}
        </select>
        <p className="mt-2 text-sm text-muted">Si no lo sabes, deja “Cada mes”. La diferencia suele ser pequeña.</p>
      </div>
      <ErrorAlert message={error} />
      <FormActions saving={saving} label="Guardar" onCancel={onCancel} />
    </form>
  );
}

export function SavingMovementForm({ saving: ahorro, tipo, onSubmit, onCancel }) {
  const [monto, setMonto] = useState('');
  const [fecha, setFecha] = useState(todayInput());
  const { saving, error, submit } = useSubmit(() => onSubmit({ tipo, monto, fecha }));
  const quitar = tipo === 'quitar';

  return (
    <form onSubmit={submit} className="space-y-4">
      <p className="text-sm text-muted">Hoy tienes <strong className="text-ink">{formatMoney(ahorro.valor)}</strong> en {ahorro.nombre}.</p>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label htmlFor="mov-monto" className="label">{quitar ? 'Cuánto quitas' : 'Cuánto agregas'}</label>
          <input id="mov-monto" type="number" step="0.01" min="0.01" inputMode="decimal" required autoFocus className="input" value={monto} onChange={(e) => setMonto(e.target.value)} placeholder="0.00" />
        </div>
        <div>
          <label htmlFor="mov-fecha" className="label">Fecha</label>
          <input id="mov-fecha" type="date" required max={todayInput()} className="input" value={fecha} onChange={(e) => setFecha(e.target.value)} />
        </div>
      </div>
      <ErrorAlert message={error} />
      <FormActions saving={saving} label={quitar ? 'Quitar dinero' : 'Agregar dinero'} onCancel={onCancel} />
    </form>
  );
}
