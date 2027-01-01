import { useCallback, useState } from 'react';
import { AlertTriangle, CheckCircle2, CircleAlert } from 'lucide-react';
import api from '../services/api.js';
import useLoad from '../hooks/useLoad.js';
import { amountText, parseAmount } from '../utils/amount.js';
import useSubmit from '../hooks/useSubmit.js';
import { categoryIcon } from '../utils/constants.js';
import { currentMonthInput, formatMoney } from '../utils/format.js';
import PageHeader from '../components/PageHeader.jsx';
import MonthPicker from '../components/MonthPicker.jsx';
import ProgressBar from '../components/ProgressBar.jsx';
import Modal from '../components/Modal.jsx';
import FormActions from '../components/FormActions.jsx';
import Spinner from '../components/Spinner.jsx';
import AmountInput from '../components/AmountInput.jsx';
import ErrorAlert from '../components/ErrorAlert.jsx';

const ESTADOS = {
  bien: { icon: CheckCircle2, text: 'text-good', bar: 'bg-good', label: (p) => `Quedan ${formatMoney(p.limite - p.gastado)}` },
  cerca: { icon: CircleAlert, text: 'text-warn', bar: 'bg-warn', label: (p) => (p.gastado === p.limite ? 'Llegaste al límite' : `Solo quedan ${formatMoney(p.limite - p.gastado)}`) },
  superado: { icon: AlertTriangle, text: 'text-bad', bar: 'bg-bad', label: (p) => `Te pasaste ${formatMoney(p.gastado - p.limite)}` },
};

function BudgetForm({ item, onSave, onCancel }) {
  const [limite, setLimite] = useState(amountText(item.limite));
  const { saving, error, submit } = useSubmit(() => onSave(parseAmount(limite)));
  return (
    <form onSubmit={submit} className="space-y-4">
      <div>
        <label htmlFor="limite-mes" className="label">Límite por mes</label>
        <AmountInput id="limite-mes" autoFocus value={limite} onChange={setLimite} placeholder="Sin límite" />
        <p className="mt-2 text-sm text-muted">Vale para todos los meses. Déjalo vacío para quitar el límite.</p>
      </div>
      <ErrorAlert message={error} />
      <FormActions saving={saving} label="Guardar" onCancel={onCancel} />
    </form>
  );
}

export default function Budgets() {
  const [month, setMonth] = useState(currentMonthInput());
  const [editing, setEditing] = useState(null);
  const fetcher = useCallback(() => api.get('/budgets', { params: { anio: month.slice(0, 4), mes: month.slice(5) } }), [month]);
  const { data, loading, error, load } = useLoad(fetcher);

  const conLimite = data?.presupuestos.filter((p) => p.limite) || [];
  const total = conLimite.reduce((n, p) => n + p.limite, 0);
  const gastado = conLimite.reduce((n, p) => n + p.gastado, 0);

  const save = async (limite) => {
    await api.put(`/budgets/${encodeURIComponent(editing.categoria)}`, { limite });
    setEditing(null);
    await load();
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Presupuestos" subtitle="Decide cuánto quieres gastar al mes en cada categoría.">
        <MonthPicker value={month} onChange={setMonth} />
      </PageHeader>
      <ErrorAlert message={error} onRetry={load} />
      {loading && !data && <Spinner label="Cargando presupuestos…" />}

      {data && (
        <section className={`card !py-2 transition-opacity ${loading ? 'opacity-60' : ''}`}>
          {conLimite.length > 0 && (
            <p className="border-b border-line py-4 text-sm text-muted">
              Llevas <strong className="text-ink">{formatMoney(gastado)}</strong> de {formatMoney(total)} en las categorías con límite.
            </p>
          )}
          <ul className="divide-y divide-line">
            {data.presupuestos.map((p) => {
              const Icon = categoryIcon(p.categoria);
              const estado = ESTADOS[p.estado];
              return (
                <li key={p.categoria} className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-3 py-4 md:grid-cols-[11rem_1fr_9rem]">
                  <span className="flex items-center gap-2.5 font-semibold"><Icon className="h-4 w-4 text-muted" aria-hidden="true" />{p.categoria}</span>
                  <div className="col-span-2 row-start-2 md:col-span-1 md:row-start-auto">
                    <p className="flex flex-wrap justify-between gap-x-4 text-sm">
                      <span><strong>{formatMoney(p.gastado)}</strong>{p.limite && <span className="text-muted"> de {formatMoney(p.limite)}</span>}</span>
                      {estado && <span className={`flex items-center gap-1.5 font-semibold ${estado.text}`}><estado.icon className="h-4 w-4" aria-hidden="true" />{estado.label(p)}</span>}
                    </p>
                    {estado && <div className="mt-2"><ProgressBar value={p.porcentaje} barClass={estado.bar} label={`${p.categoria}: ${p.porcentaje}% del presupuesto`} /></div>}
                  </div>
                  <button onClick={() => setEditing(p)} aria-label={`${p.limite ? 'Cambiar' : 'Poner'} límite de ${p.categoria}`} className="link-btn justify-self-end">{p.limite ? 'Cambiar' : 'Poner límite'}</button>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {editing && (
        <Modal title={editing.categoria} onClose={() => setEditing(null)}>
          <BudgetForm item={editing} onSave={save} onCancel={() => setEditing(null)} />
        </Modal>
      )}
    </div>
  );
}
