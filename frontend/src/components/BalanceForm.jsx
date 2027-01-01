import { useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import useSubmit from '../hooks/useSubmit.js';
import { parseAmount } from '../utils/amount.js';
import AmountInput from './AmountInput.jsx';
import ErrorAlert from './ErrorAlert.jsx';

export default function BalanceForm({ onSaved, label = 'Guardar' }) {
  const { updateMe } = useAuth();
  const [monto, setMonto] = useState('');
  const { saving, error, submit } = useSubmit(async () => {
    await updateMe({ balanceActual: parseAmount(monto, { negative: true }) });
    setMonto('');
    onSaved?.();
  });
  return (
    <form onSubmit={submit} className="space-y-3">
      <label htmlFor="balance" className="label">¿Cuánto dinero tienes ahora?</label>
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1"><AmountInput id="balance" negative required value={monto} onChange={setMonto} /></div>
        <button type="submit" disabled={saving} className="btn-primary">{label}</button>
      </div>
      <p className="text-sm text-muted">Suma lo que tienes en efectivo y en tus cuentas. Si debes más de lo que tienes, pon un menos delante.</p>
      <ErrorAlert message={error} />
    </form>
  );
}
