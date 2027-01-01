import { useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import useSubmit from '../hooks/useSubmit.js';
import { amountText, DECIMALES_INTERES, parseAmount } from '../utils/amount.js';
import { formatExact } from '../utils/format.js';
import AmountInput from './AmountInput.jsx';
import ErrorAlert from './ErrorAlert.jsx';
import FormActions from './FormActions.jsx';
import Modal from './Modal.jsx';

export const readRate = (text) => parseAmount(text, { decimals: DECIMALES_INTERES });

export function RateInput({ value, onChange, ...props }) {
  return (
    <div>
      <label htmlFor="precio-dolar" className="label">¿Cuánto cuesta un dólar?</label>
      <AmountInput id="precio-dolar" decimals={DECIMALES_INTERES} required value={value} onChange={onChange} {...props} />
      <p className="mt-2 text-sm text-muted">Usa el precio al que de verdad lo cambiarías. La aplicación no lo consulta en internet: actualízalo cuando cambie.</p>
    </div>
  );
}

function RateForm({ current, onDone }) {
  const { updateMe } = useAuth();
  const [text, setText] = useState(amountText(current));
  const { saving, error, submit } = useSubmit(async () => {
    await updateMe({ precioDolar: readRate(text) });
    onDone();
  });
  return (
    <form onSubmit={submit} className="space-y-4">
      <RateInput value={text} onChange={setText} autoFocus />
      <ErrorAlert message={error} />
      <FormActions saving={saving} label="Guardar" onCancel={onDone} />
    </form>
  );
}

// Precio del dólar que escribió la persona, con un botón para cambiarlo
export default function DollarRate() {
  const { precioDolar } = useAuth().user;
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  return (
    <div className="flex flex-wrap items-center gap-x-4 text-sm text-muted">
      {precioDolar && <span>1 dólar = <strong className="text-ink">{formatExact(precioDolar)}</strong></span>}
      <button onClick={() => setOpen(true)} className={precioDolar ? 'link-btn !mx-0' : 'btn-ghost'}>{precioDolar ? 'Cambiar precio' : 'Ver también en dólares'}</button>
      {open && <Modal title="Precio del dólar" onClose={close}><RateForm current={precioDolar} onDone={close} /></Modal>}
    </div>
  );
}
