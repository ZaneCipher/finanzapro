import { useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { todayInput, toInputDate } from '../utils/format.js';
import { amountText, parseAmount } from '../utils/amount.js';
import useSubmit from '../hooks/useSubmit.js';
import AmountInput from './AmountInput.jsx';
import ErrorAlert from './ErrorAlert.jsx';
import Segmented from './Segmented.jsx';
import FormActions from './FormActions.jsx';

// Sirve para movimientos normales y fijos. onSubmit recibe los datos y si se repite cada mes.
export default function TransactionForm({ initial, recurring = false, onSubmit, onCancel }) {
  const { categorias: porTipo } = useAuth().user;
  const [form, setForm] = useState({
    tipo: initial?.tipo || 'egreso',
    monto: amountText(initial?.monto),
    categoria: initial?.categoria || 'Alimentación',
    descripcion: initial?.descripcion || '',
    fecha: initial ? toInputDate(initial.proximaFecha || initial.fecha) : todayInput(),
  });
  const [repeat, setRepeat] = useState(recurring);
  const { saving, error, submit } = useSubmit(() => onSubmit({ ...form, monto: parseAmount(form.monto) }, repeat));

  const categorias = porTipo[form.tipo];
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const setTipo = (tipo) => {
    const lista = porTipo[tipo];
    setForm((f) => ({ ...f, tipo, categoria: lista.includes(f.categoria) ? f.categoria : lista[0] }));
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      {initial?.meta ? (
        <p className="rounded-lg bg-soft px-3 py-2.5 text-sm">Es un abono a una meta. Si cambias el monto, también cambia lo ahorrado en ella.</p>
      ) : (
        <Segmented label="Tipo de movimiento" options={[['egreso', 'Gasto'], ['ingreso', 'Ingreso']]} value={form.tipo} onChange={setTipo} />
      )}

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label htmlFor="monto" className="label">Monto</label>
          <AmountInput id="monto" required autoFocus value={form.monto} onChange={(v) => set('monto', v)} />
        </div>
        <div>
          <label htmlFor="fecha" className="label">{repeat ? 'Próxima fecha' : 'Fecha'}</label>
          <input id="fecha" type="date" required className="input" value={form.fecha} onChange={(e) => set('fecha', e.target.value)} />
        </div>
      </div>

      <div>
        <label htmlFor="categoria" className="label">Categoría</label>
        <select id="categoria" className="input" value={form.categoria} onChange={(e) => set('categoria', e.target.value)}>
          {/* Un ingreso antiguo puede tener una categoría de gasto: se conserva */}
          {[...new Set([...categorias, form.categoria])].map((c) => <option key={c}>{c}</option>)}
        </select>
      </div>

      <div>
        <label htmlFor="descripcion" className="label">Descripción <span className="font-normal text-muted">(opcional)</span></label>
        <input id="descripcion" maxLength={200} className="input" value={form.descripcion} onChange={(e) => set('descripcion', e.target.value)} placeholder={repeat ? 'Ej.: Alquiler' : 'Ej.: Compras del supermercado'} />
      </div>

      {!initial && !recurring && (
        <label className="flex cursor-pointer items-start gap-2.5 text-sm">
          <input type="checkbox" checked={repeat} onChange={(e) => setRepeat(e.target.checked)} className="mt-0.5 h-4 w-4 accent-primary" />
          <span><span className="font-semibold">Repetir cada mes</span><span className="block text-muted">Se registrará solo, el mismo día de cada mes.</span></span>
        </label>
      )}

      <ErrorAlert message={error} />
      <FormActions saving={saving} label="Guardar" onCancel={onCancel} />
    </form>
  );
}
