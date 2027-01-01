import { useState } from 'react';
import { formatMoney, todayInput } from '../utils/format.js';
import { parseAmount } from '../utils/amount.js';
import useSubmit from '../hooks/useSubmit.js';
import AmountInput from './AmountInput.jsx';
import ErrorAlert from './ErrorAlert.jsx';
import FormActions from './FormActions.jsx';

export default function ContributeForm({ goal, onSubmit, onCancel }) {
  const [monto, setMonto] = useState('');
  const [registrar, setRegistrar] = useState(true);
  const { saving, error, submit } = useSubmit(() => onSubmit({ monto: parseAmount(monto), registrarMovimiento: registrar, fecha: todayInput() }));
  const restante = Math.max(0, goal.montoObjetivo - goal.montoActual);

  return (
    <form onSubmit={submit} className="space-y-4">
      <p className="text-sm text-muted">
        <strong className="text-ink">{goal.titulo}</strong> lleva {formatMoney(goal.montoActual)} de {formatMoney(goal.montoObjetivo)}.
        {restante > 0 ? ` Faltan ${formatMoney(restante)}.` : ' Ya alcanzaste la meta.'}
      </p>
      <div>
        <label htmlFor="abono" className="label">Monto a abonar</label>
        <AmountInput id="abono" required autoFocus value={monto} onChange={setMonto} />
      </div>
      <label className="flex cursor-pointer items-start gap-2.5 text-sm">
        <input type="checkbox" checked={registrar} onChange={(e) => setRegistrar(e.target.checked)} className="mt-0.5 h-4 w-4 accent-primary" />
        <span><span className="font-semibold">Descontarlo de mi balance</span><span className="block text-muted">Aparece en Movimientos como ahorro, sin contar como gasto del mes.</span></span>
      </label>
      <ErrorAlert message={error} />
      <FormActions saving={saving} label="Abonar" onCancel={onCancel} />
    </form>
  );
}
