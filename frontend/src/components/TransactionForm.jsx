import { useState } from 'react';
import { CATEGORIAS_EGRESO, CATEGORIAS_INGRESO } from '../utils/constants.js';
import { todayInput, toInputDate } from '../utils/format.js';
import useSubmit from '../hooks/useSubmit.js';
import ErrorAlert from './ErrorAlert.jsx';
import FormActions from './FormActions.jsx';

// Sirve para movimientos normales y fijos. onSubmit recibe los datos y si se repite cada mes.
export default function TransactionForm({ initial, recurring = false, onSubmit, onCancel }) {
  const [form, setForm] = useState({
    tipo: initial?.tipo || 'egreso',
    monto: initial?.monto ?? '',
    categoria: initial?.categoria || 'Alimentación',
    descripcion: initial?.descripcion || '',
    fecha: initial ? toInputDate(initial.proximaFecha || initial.fecha) : todayInput(),
  });
  const [repeat, setRepeat] = useState(recurring);
  const { saving, error, submit } = useSubmit(() => onSubmit({ ...form, monto: Number(form.monto) }, repeat));

  const categorias = form.tipo === 'ingreso' ? CATEGORIAS_INGRESO : CATEGORIAS_EGRESO;
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const setTipo = (tipo) => {
    const lista = tipo === 'ingreso' ? CATEGORIAS_INGRESO : CATEGORIAS_EGRESO;
    setForm((f) => ({ ...f, tipo, categoria: lista.includes(f.categoria) ? f.categoria : lista[0] }));
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      {initial?.meta ? (
        <p className="rounded-lg bg-soft px-3 py-2.5 text-sm">Es un abono a una meta. Si cambias el monto, también cambia lo ahorrado en ella.</p>
      ) : (
        <div className="grid grid-cols-2 gap-1 rounded-lg bg-soft p-1" role="group" aria-label="Tipo de movimiento">
          {[['egreso', 'Gasto'], ['ingreso', 'Ingreso']].map(([tipo, label]) => (
            <button
              key={tipo}
              type="button"
              onClick={() => setTipo(tipo)}
              aria-pressed={form.tipo === tipo}
              className={`rounded-md py-2 text-sm font-bold transition-colors ${form.tipo === tipo ? 'bg-surface text-ink shadow-sm' : 'text-muted hover:text-ink'}`}
            >
              {label}
            </button>
          ))}
        </div>
      )}

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label htmlFor="monto" className="label">Monto</label>
          <input id="monto" type="number" step="0.01" min="0.01" inputMode="decimal" required autoFocus className="input" value={form.monto} onChange={(e) => set('monto', e.target.value)} placeholder="0.00" />
        </div>
        <div>
          <label htmlFor="fecha" className="label">{repeat ? 'Próxima fecha' : 'Fecha'}</label>
          <input id="fecha" type="date" required className="input" value={form.fecha} onChange={(e) => set('fecha', e.target.value)} />
        </div>
      </div>

      <div>
        <label htmlFor="categoria" className="label">Categoría</label>
        <select id="categoria" className="input" value={form.categoria} onChange={(e) => set('categoria', e.target.value)}>
          {categorias.map((c) => <option key={c}>{c}</option>)}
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
