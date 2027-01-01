import { useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { getCurrency, MONEDAS, todayInput } from '../utils/format.js';
import { enDolares, monedaDe } from '../utils/divisas.js';
import { amountText, DECIMALES_INTERES as decimals, parseAmount } from '../utils/amount.js';
import useSubmit from '../hooks/useSubmit.js';
import AmountInput from './AmountInput.jsx';
import { RateInput, readRate } from './DollarRate.jsx';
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
  const { user, updateMe } = useAuth();
  const [precio, setPrecio] = useState('');
  const [form, setForm] = useState({
    nombre: initial?.nombre || '',
    tasa: amountText(initial?.tasa),
    moneda: initial?.moneda || 'principal',
    pago: initial?.pago || 'mensual',
    monto: '',
    fecha: todayInput(),
    tasaDesde: 'hoy',
  });
  const tasa = parseAmount(form.tasa, { decimals, grouping: false });
  const faltaPrecio = form.moneda === 'USD' && !user.precioDolar;
  const { saving, error, submit } = useSubmit(async () => {
    const { nombre, moneda, pago, fecha, tasaDesde } = form;
    if (faltaPrecio) await updateMe({ precioDolar: readRate(precio) });
    await onSubmit(initial ? { nombre, moneda, tasa, pago, tasaDesde } : { nombre, moneda, tasa, pago, fecha, monto: parseAmount(form.monto, { decimals }) });
  });
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const rateChanged = initial && tasa !== null && !Number.isNaN(tasa) && tasa !== initial.tasa;

  return (
    <form onSubmit={submit} className="space-y-4">
      <div>
        <label htmlFor="ahorro-nombre" className="label">Banco o aplicación</label>
        <input id="ahorro-nombre" required maxLength={60} autoFocus className="input" value={form.nombre} onChange={set('nombre')} placeholder="Ej.: Caja de ahorro" />
      </div>
      {!enDolares() && (
        <div>
          <label htmlFor="ahorro-moneda" className="label">¿En qué moneda está?</label>
          <select id="ahorro-moneda" className="input" value={form.moneda} onChange={set('moneda')}>
            <option value="principal">{MONEDAS[getCurrency()].nombre}</option>
            <option value="USD">Dólar</option>
          </select>
          {initial && form.moneda !== initial.moneda && <p className="mt-2 text-sm text-muted">Los montos que anotaste quedan con los mismos números, pero en la otra moneda.</p>}
        </div>
      )}
      {faltaPrecio && <RateInput value={precio} onChange={setPrecio} />}
      {!initial && (
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="ahorro-monto" className="label">Dinero que pones</label>
            <AmountInput id="ahorro-monto" currency={monedaDe(form)} decimals={decimals} required value={form.monto} onChange={(v) => setForm((f) => ({ ...f, monto: v }))} />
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
      <p className="text-sm text-muted">Hoy tienes <strong className="text-ink"><LiveMoney {...ahorro} currency={monedaDe(ahorro)} /></strong> en {ahorro.nombre}.</p>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label htmlFor="mov-monto" className="label">{quitar ? 'Cuánto quitas' : 'Cuánto agregas'}</label>
          <AmountInput id="mov-monto" currency={monedaDe(ahorro)} decimals={decimals} required autoFocus value={monto} onChange={setMonto} />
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
