import { useState } from 'react';
import { todayInput } from '../utils/format.js';
import { amountText, DECIMALES_INTERES as decimals, parseAmount } from '../utils/amount.js';
import useSubmit from '../hooks/useSubmit.js';
import AmountInput from './AmountInput.jsx';
import LiveMoney from './LiveMoney.jsx';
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
    tasa: amountText(initial?.tasa),
    pago: initial?.pago || 'mensual',
    monto: '',
    fecha: todayInput(),
    tasaDesde: 'hoy',
  });
  const tasa = parseAmount(form.tasa, { decimals, grouping: false });
  const { saving, error, submit } = useSubmit(() => {
    const { nombre, pago, fecha, tasaDesde } = form;
    return onSubmit(initial ? { nombre, tasa, pago, tasaDesde } : { nombre, tasa, pago, fecha, monto: parseAmount(form.monto, { decimals }) });
  });
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const rateChanged = initial && tasa !== null && !Number.isNaN(tasa) && tasa !== initial.tasa;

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
            <AmountInput id="ahorro-monto" decimals={decimals} required value={form.monto} onChange={(v) => setForm((f) => ({ ...f, monto: v }))} />
          </div>
          <div>
            <label htmlFor="ahorro-fecha" className="label">¿Desde cuándo?</label>
            <input id="ahorro-fecha" type="date" required max={todayInput()} className="input" value={form.fecha} onChange={set('fecha')} />
          </div>
        </div>
      )}
      <div>
        <label htmlFor="ahorro-tasa" className="label">Porcentaje anual</label>
        <AmountInput id="ahorro-tasa" decimals={decimals} percent allowZero required value={form.tasa} onChange={(v) => setForm((f) => ({ ...f, tasa: v }))} />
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
  const { saving, error, submit } = useSubmit(() => onSubmit({ tipo, monto: parseAmount(monto, { decimals }), fecha }));
  const quitar = tipo === 'quitar';

  return (
    <form onSubmit={submit} className="space-y-4">
      <p className="text-sm text-muted">Hoy tienes <strong className="text-ink"><LiveMoney {...ahorro} /></strong> en {ahorro.nombre}.</p>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label htmlFor="mov-monto" className="label">{quitar ? 'Cuánto quitas' : 'Cuánto agregas'}</label>
          <AmountInput id="mov-monto" decimals={decimals} required autoFocus value={monto} onChange={setMonto} />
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
