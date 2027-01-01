import { useCallback, useEffect, useMemo, useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { ArrowLeftRight, Download, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import api, { getErrorMessage } from '../services/api.js';
import { downloadCsv, saveNewTransaction } from '../services/transactions.js';
import useLoad from '../hooks/useLoad.js';
import { formatDay, formatMoney } from '../utils/format.js';
import { TODAS_LAS_CATEGORIAS } from '../utils/constants.js';
import PageHeader from '../components/PageHeader.jsx';
import MonthPicker from '../components/MonthPicker.jsx';
import Modal from '../components/Modal.jsx';
import TransactionForm from '../components/TransactionForm.jsx';
import TransactionRow from '../components/TransactionRow.jsx';
import RecurringList from '../components/RecurringList.jsx';
import Spinner from '../components/Spinner.jsx';
import ErrorAlert from '../components/ErrorAlert.jsx';
import EmptyState from '../components/EmptyState.jsx';

const SIN_FILTROS = { q: '', tipo: '', categoria: '', mes: '' };

const tabClass = ({ isActive }) =>
  `-mb-px border-b-2 px-1 pb-3 text-sm font-bold ${isActive ? 'border-primary text-ink' : 'border-transparent text-muted hover:text-ink'}`;

function TransactionList({ version }) {
  const [filters, setFilters] = useState(SIN_FILTROS);
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState(null);

  // Espera a que se deje de escribir antes de buscar
  useEffect(() => {
    const timer = setTimeout(() => setFilters((f) => (f.q === search.trim() ? f : { ...f, q: search.trim() })), 300);
    return () => clearTimeout(timer);
  }, [search]);

  const params = useMemo(() => {
    const { mes, ...rest } = filters;
    const activos = Object.fromEntries(Object.entries(rest).filter(([, v]) => v));
    return mes ? { ...activos, anio: mes.slice(0, 4), mes: mes.slice(5) } : activos;
  }, [filters]);
  // version cambia cuando se agrega un movimiento desde el encabezado
  const fetcher = useCallback(() => api.get('/transactions', { params }), [params, version]);
  const { data, loading, error, load, setError } = useLoad(fetcher);

  const setFilter = (k, v) => setFilters((f) => ({ ...f, [k]: v }));
  const hasFilters = Object.keys(params).length > 0;
  const clear = () => { setSearch(''); setFilters(SIN_FILTROS); };

  const attempt = async (action) => {
    try { await action(); } catch (err) { setError(getErrorMessage(err)); }
  };

  const save = async (payload) => {
    await api.put(`/transactions/${editing._id}`, payload);
    setEditing(null);
    await load();
  };

  const remove = (tx) => {
    const aviso = tx.meta ? ' También se restará de lo ahorrado en la meta.' : '';
    if (!window.confirm(`¿Eliminar este movimiento de ${formatMoney(tx.monto)}?${aviso}`)) return;
    attempt(async () => { await api.delete(`/transactions/${tx._id}`); await load(); });
  };

  const dias = useMemo(() => {
    const grupos = new Map();
    data?.transacciones.forEach((t) => {
      const dia = t.fecha.slice(0, 10);
      grupos.set(dia, [...(grupos.get(dia) || []), t]);
    });
    return [...grupos];
  }, [data]);

  return (
    <>
      <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_auto]" aria-label="Filtros">
        <label className="relative block">
          <span className="sr-only">Buscar</span>
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden="true" />
          <input type="search" className="input !pl-9" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Buscar por descripción" maxLength={100} />
        </label>
        <select aria-label="Tipo" className="input" value={filters.tipo} onChange={(e) => setFilter('tipo', e.target.value)}>
          <option value="">Ingresos y gastos</option>
          <option value="ingreso">Solo ingresos</option>
          <option value="egreso">Solo gastos</option>
        </select>
        <select aria-label="Categoría" className="input" value={filters.categoria} onChange={(e) => setFilter('categoria', e.target.value)}>
          <option value="">Todas las categorías</option>
          {TODAS_LAS_CATEGORIAS.map((c) => <option key={c}>{c}</option>)}
        </select>
        <MonthPicker value={filters.mes} onChange={(v) => setFilter('mes', v)} allowAll />
      </section>

      <ErrorAlert message={error} onRetry={load} />
      {loading && !data && <Spinner label="Cargando movimientos…" />}

      {data && (
        <section className={`card transition-opacity ${loading ? 'opacity-60' : ''}`}>
          <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-b border-line pb-4">
            <dl className="flex flex-wrap gap-x-6 gap-y-1 text-sm">
              {[['Ingresos', data.resumen.ingresos], ['Gastos', data.resumen.egresos], ['Balance', data.resumen.balance]].map(([label, value]) => (
                <div key={label} className="flex gap-2"><dt className="text-muted">{label}</dt><dd className="font-bold">{formatMoney(value)}</dd></div>
              ))}
            </dl>
            <div className="flex gap-4">
              {hasFilters && <button onClick={clear} className="link">Quitar filtros</button>}
              {data.cantidad > 0 && (
                <button onClick={() => attempt(() => downloadCsv(params))} className="link inline-flex items-center gap-1.5"><Download className="h-4 w-4" aria-hidden="true" /> Descargar para Excel</button>
              )}
            </div>
          </div>

          {dias.length === 0 ? (
            <EmptyState
              icon={ArrowLeftRight}
              title={hasFilters ? 'Nada coincide con los filtros' : 'Aún no registras movimientos'}
              text={hasFilters ? 'Prueba con otra búsqueda, categoría o mes.' : 'Agrega tu primer ingreso o gasto con el botón de arriba.'}
            />
          ) : (
            dias.map(([dia, items]) => (
              <div key={dia} className="pt-5">
                <h2 className="text-sm font-semibold text-muted">{formatDay(dia)}</h2>
                <ul className="divide-y divide-line">
                  {items.map((t) => (
                    <TransactionRow key={t._id} item={t} detail={[t.categoria, t.meta && 'ahorro', t.fijo && 'fijo'].filter(Boolean).join(', ')}>
                      <button onClick={() => setEditing(t)} aria-label="Editar movimiento" className="btn-icon"><Pencil className="h-4 w-4" /></button>
                      <button onClick={() => remove(t)} aria-label="Eliminar movimiento" className="btn-icon hover:!text-bad"><Trash2 className="h-4 w-4" /></button>
                    </TransactionRow>
                  ))}
                </ul>
              </div>
            ))
          )}
          {data.cantidad > data.transacciones.length && (
            <p className="pt-4 text-center text-sm text-muted">Se muestran los {data.transacciones.length} más recientes de {data.cantidad}. Elige un mes para ver los demás.</p>
          )}
        </section>
      )}

      {editing && (
        <Modal title="Editar movimiento" onClose={() => setEditing(null)}>
          <TransactionForm initial={editing} onSubmit={save} onCancel={() => setEditing(null)} />
        </Modal>
      )}
    </>
  );
}

export default function Transactions() {
  const recurring = useLocation().pathname.endsWith('/fijos');
  const [adding, setAdding] = useState(false);
  const [version, setVersion] = useState(0);

  const add = async (payload, repeat) => {
    await saveNewTransaction(payload, repeat);
    setAdding(false);
    setVersion((v) => v + 1);
  };

  return (
    <div className="space-y-5">
      <PageHeader title="Movimientos">
        <button onClick={() => setAdding(true)} className="btn-primary"><Plus className="h-4 w-4" aria-hidden="true" /> {recurring ? 'Nuevo fijo' : 'Nuevo movimiento'}</button>
      </PageHeader>

      <nav className="flex gap-6 border-b border-line" aria-label="Movimientos">
        <NavLink to="/movimientos" end className={tabClass}>Todos</NavLink>
        <NavLink to="/movimientos/fijos" className={tabClass}>Fijos de cada mes</NavLink>
      </nav>

      {recurring ? <RecurringList version={version} /> : <TransactionList version={version} />}

      {adding && (
        <Modal title={recurring ? 'Nuevo movimiento fijo' : 'Nuevo movimiento'} onClose={() => setAdding(false)}>
          <TransactionForm recurring={recurring} onSubmit={add} onCancel={() => setAdding(false)} />
        </Modal>
      )}
    </div>
  );
}
