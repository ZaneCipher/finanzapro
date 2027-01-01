import { useCallback, useState } from 'react';
import { CalendarClock, Pause, Pencil, Play, Trash2 } from 'lucide-react';
import api, { getErrorMessage } from '../services/api.js';
import { toRecurring } from '../services/transactions.js';
import useLoad from '../hooks/useLoad.js';
import { formatDate } from '../utils/format.js';
import Modal from './Modal.jsx';
import TransactionForm from './TransactionForm.jsx';
import TransactionRow from './TransactionRow.jsx';
import Spinner from './Spinner.jsx';
import ErrorAlert from './ErrorAlert.jsx';
import EmptyState from './EmptyState.jsx';

export default function RecurringList({ version }) {
  const [editing, setEditing] = useState(null);
  const fetcher = useCallback(() => api.get('/recurring'), [version]);
  const { data, loading, error, load, setError } = useLoad(fetcher);

  const attempt = async (action) => {
    try { await action(); await load(); } catch (err) { setError(getErrorMessage(err)); }
  };
  const save = async (payload) => {
    await api.put(`/recurring/${editing._id}`, toRecurring(payload));
    setEditing(null);
    await load();
  };
  const remove = (item) => {
    if (!window.confirm(`¿Eliminar "${item.descripcion || item.categoria}"? Los movimientos ya registrados se conservan.`)) return;
    attempt(() => api.delete(`/recurring/${item._id}`));
  };

  return (
    <>
      <p className="text-sm text-muted">Sueldo, alquiler, internet… Se registran solos en su fecha.</p>
      <ErrorAlert message={error} onRetry={load} />
      {loading && !data && <Spinner label="Cargando…" />}
      {data && (
        <section className="card !py-3">
          {data.length === 0 ? (
            <EmptyState icon={CalendarClock} title="Sin movimientos fijos" text="Agrega lo que se repite cada mes y deja de anotarlo a mano." />
          ) : (
            <ul className="divide-y divide-line">
              {data.map((f) => (
                <TransactionRow key={f._id} item={f} muted={!f.activo} detail={f.activo ? `Próximo: ${formatDate(f.proximaFecha)}` : 'En pausa'}>
                  <button onClick={() => attempt(() => api.put(`/recurring/${f._id}`, { activo: !f.activo }))} aria-label={f.activo ? 'Pausar' : 'Reanudar'} title={f.activo ? 'Pausar' : 'Reanudar'} className="btn-icon">
                    {f.activo ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                  </button>
                  <button onClick={() => setEditing(f)} aria-label="Editar" className="btn-icon"><Pencil className="h-4 w-4" /></button>
                  <button onClick={() => remove(f)} aria-label="Eliminar" className="btn-icon hover:!text-bad"><Trash2 className="h-4 w-4" /></button>
                </TransactionRow>
              ))}
            </ul>
          )}
        </section>
      )}
      {editing && (
        <Modal title="Editar movimiento fijo" onClose={() => setEditing(null)}>
          <TransactionForm initial={editing} recurring onSubmit={save} onCancel={() => setEditing(null)} />
        </Modal>
      )}
    </>
  );
}
