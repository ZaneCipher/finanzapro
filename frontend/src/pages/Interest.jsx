import { useCallback, useState } from 'react';
import { ArrowDownLeft, ArrowUpRight, Landmark, Minus, Pencil, Plus, Trash2 } from 'lucide-react';
import api from '../services/api.js';
import useDelete from '../hooks/useDelete.js';
import useLoad from '../hooks/useLoad.js';
import { formatDate, formatExact } from '../utils/format.js';
import { convertir, enDolares, monedaDe, sumarDivisas } from '../utils/divisas.js';
import { useAuth } from '../context/AuthContext.jsx';
import DollarRate from '../components/DollarRate.jsx';
import PageHeader from '../components/PageHeader.jsx';
import Tabs, { AHORRO_TABS } from '../components/Tabs.jsx';
import Modal from '../components/Modal.jsx';
import LiveMoney from '../components/LiveMoney.jsx';
import Projection from '../components/Projection.jsx';
import { PAGOS, SavingForm, SavingMovementForm } from '../components/SavingForm.jsx';
import Spinner from '../components/Spinner.jsx';
import ErrorAlert from '../components/ErrorAlert.jsx';
import EmptyState from '../components/EmptyState.jsx';

const porcentaje = (n) => `${n.toLocaleString('es-BO', { maximumFractionDigits: 9 })}%`;
const VISIBLES = 8;

function Value({ label, children }) {
  return (
    <div>
      <dt className="text-sm text-muted">{label}</dt>
      <dd className="mt-0.5 font-bold">{children}</dd>
    </div>
  );
}

function Movements({ ahorro, onRemove }) {
  const [all, setAll] = useState(false);
  const items = all ? ahorro.movimientos : ahorro.movimientos.slice(0, VISIBLES);
  return (
    <section className="card">
      <h2 className="card-title mb-2">Dinero que pusiste y quitaste</h2>
      <ul className="divide-y divide-line">
        {items.map((m) => {
          const entra = m.monto > 0;
          const Icon = entra ? ArrowDownLeft : ArrowUpRight;
          return (
            <li key={m.id} className="flex items-center gap-3 py-3 text-sm">
              <span className="rounded-full bg-soft p-2.5 text-muted"><Icon className="h-4 w-4" aria-hidden="true" /></span>
              <div className="min-w-0 flex-1">
                <p className="font-bold">{entra ? 'Agregaste' : 'Quitaste'}</p>
                <p className="text-muted">{formatDate(m.fecha)}</p>
              </div>
              <span className={`font-bold tabular-nums ${entra ? 'text-good' : ''}`}>{entra ? '+' : '−'}{formatExact(Math.abs(m.monto), monedaDe(ahorro))}</span>
              <button onClick={() => onRemove(m)} aria-label={`Eliminar movimiento del ${formatDate(m.fecha)}`} className="btn-icon -mr-2 hover:!text-bad"><Trash2 className="h-4 w-4" /></button>
            </li>
          );
        })}
        {ahorro.movimientos.length === 0 && <li className="py-8 text-center text-sm text-muted">Sin movimientos.</li>}
      </ul>
      {ahorro.movimientos.length > VISIBLES && !all && <button onClick={() => setAll(true)} className="link-btn mt-1">Ver los {ahorro.movimientos.length}</button>}
    </section>
  );
}

export default function Interest() {
  const { data, loading, error, load } = useLoad(useCallback(() => api.get('/savings'), []));
  const [selected, setSelected] = useState(null);
  const [modal, setModal] = useState(null); // 'nuevo' | 'editar' | 'agregar' | 'quitar'
  const [plans, setPlans] = useState({});
  const close = () => setModal(null);

  const ahorros = data?.ahorros || [];
  const elegido = ahorros.find((a) => a.id === selected) || ahorros[0];
  const ahorro = elegido && { ...elegido, planMensual: plans[elegido.id] ?? elegido.planMensual };

  // El mismo dinero en la otra moneda, con el precio del dólar que puso la persona
  const { precioDolar } = useAuth().user;
  const verDolares = precioDolar && !enDolares();
  const currency = ahorro && monedaDe(ahorro);
  const otra = ahorro && verDolares && (currency ? convertir(ahorro, precioDolar) : { ...convertir(ahorro, 1 / precioDolar), currency: 'USD' });
  const total = data && sumarDivisas(data.total, precioDolar);

  const create = async (payload) => {
    const { data: nuevo } = await api.post('/savings', payload);
    setSelected(nuevo.id);
    close();
    await load();
  };
  const update = async (payload) => { await api.put(`/savings/${ahorro.id}`, payload); close(); await load(); };
  const move = async (payload) => { await api.post(`/savings/${ahorro.id}/movimientos`, payload); close(); await load(); };
  // Recuerda el plan sin volver a cargar todo
  const savePlan = useCallback((saved) => setPlans((p) => ({ ...p, [saved.id]: saved.planMensual })), []);
  const erase = useDelete(load);
  const removeMovement = (m) => erase(`/savings/${ahorro.id}/movimientos/${m.id}`, 'Eliminado. El valor se recalculó');

  return (
    <div className="space-y-5">
      <PageHeader title="Ahorro" tab="Dinero con interés" subtitle="Mira cuánto crece lo que tienes en bancos y aplicaciones.">
        {ahorros.length > 0 && <button onClick={() => setModal('nuevo')} className="btn-primary"><Plus className="h-4 w-4" aria-hidden="true" /> Otro banco o app</button>}
      </PageHeader>
      <Tabs label="Ahorro" items={AHORRO_TABS} />

      <ErrorAlert message={error} onRetry={load} />
      {loading && !data && <Spinner label="Calculando…" />}

      {data && !ahorro && (
        <div className="card">
          <EmptyState icon={Landmark} title="Agrega tu primer banco o aplicación" text="Escribe cuánto pones y qué porcentaje anual te pagan. Aquí verás cuánto llevas ganado y cuánto tendrías en unos años."
            action={<button onClick={() => setModal('nuevo')} className="btn-primary">Agregar banco o app</button>} />
        </div>
      )}

      {ahorro && (
        <>
          {!enDolares() && <DollarRate />}
          {ahorros.length > 1 && (
            <section aria-label="Tus bancos y aplicaciones">
              <p className="mb-3 text-sm text-muted">En total tienes <strong className="text-ink"><LiveMoney {...total} detail={false} /></strong>{verDolares && <> (≈ <LiveMoney {...convertir(total, 1 / precioDolar)} currency="USD" detail={false} />)</>}, con <strong className="text-ink"><LiveMoney {...total} valor={total.ganado} detail={false} /></strong> de interés ganado.</p>
              <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {ahorros.map((a) => (
                  <li key={a.id}>
                    <button onClick={() => setSelected(a.id)} aria-pressed={a.id === ahorro.id}
                      className={`flex w-full items-center justify-between gap-3 rounded-xl border bg-surface px-4 py-3 text-left text-sm transition-colors ${a.id === ahorro.id ? 'border-primary ring-1 ring-primary' : 'border-line hover:bg-soft'}`}>
                      <span className="min-w-0"><span className="block truncate font-bold">{a.nombre}</span><span className="text-muted">{porcentaje(a.tasa)} anual</span></span>
                      <span className="shrink-0 font-bold tabular-nums"><LiveMoney {...a} currency={monedaDe(a)} detail={false} /></span>
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-5">
            <div className="space-y-5 lg:col-span-2">
              <section className="card">
                <div className="flex items-start gap-3">
                  <div className="min-w-0 flex-1">
                    <h2 className="break-words font-bold leading-snug">{ahorro.nombre}</h2>
                    <p className="text-sm text-muted">{porcentaje(ahorro.tasa)} anual{ahorro.pago === 'efectiva' ? ' efectivo' : `, pagado ${PAGOS[ahorro.pago].toLowerCase()}`}</p>
                  </div>
                  <div className="-mr-2 -mt-1 flex">
                    <button onClick={() => setModal('editar')} aria-label={`Editar ${ahorro.nombre}`} className="btn-icon"><Pencil className="h-4 w-4" /></button>
                    <button onClick={() => erase(`/savings/${ahorro.id}`, `${ahorro.nombre} eliminado`)} aria-label={`Eliminar ${ahorro.nombre}`} className="btn-icon hover:!text-bad"><Trash2 className="h-4 w-4" /></button>
                  </div>
                </div>
                <p className="mt-5 text-sm text-muted">Hoy tienes</p>
                <p className="break-words text-3xl font-extrabold tracking-tight"><LiveMoney {...ahorro} currency={currency} /></p>
                {otra && <p className="mt-1 font-semibold text-muted">≈ <LiveMoney {...otra} /></p>}
                <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-line pt-4">
                  <Value label={ahorro.aportado < 0 ? 'Quitaste de más' : 'Pusiste'}>{formatExact(Math.abs(ahorro.aportado), currency)}</Value>
                  <Value label="Interés ganado"><span className="text-good">+<LiveMoney {...ahorro} valor={ahorro.ganado} currency={currency} /></span></Value>
                </dl>
                <div className="mt-5 grid grid-cols-2 gap-2">
                  <button onClick={() => setModal('agregar')} className="btn-primary !px-3"><Plus className="h-4 w-4" aria-hidden="true" /> Agregar</button>
                  <button onClick={() => setModal('quitar')} className="btn-ghost !px-3"><Minus className="h-4 w-4" aria-hidden="true" /> Quitar</button>
                </div>
              </section>
              <div className="hidden lg:block"><Movements key={ahorro.id} ahorro={ahorro} onRemove={removeMovement} /></div>
            </div>
            <div className="lg:col-span-3"><Projection key={ahorro.id} ahorro={ahorro} onPlanSaved={savePlan} /></div>
            <div className="lg:hidden"><Movements key={ahorro.id} ahorro={ahorro} onRemove={removeMovement} /></div>
          </div>
          <p className="text-sm text-muted">Esta sección es aparte: lo que anotes aquí no cambia tu balance ni tus movimientos.</p>
        </>
      )}

      {modal === 'nuevo' && <Modal title="Banco o aplicación" onClose={close}><SavingForm onSubmit={create} onCancel={close} /></Modal>}
      {modal === 'editar' && <Modal title="Editar" onClose={close}><SavingForm initial={ahorro} onSubmit={update} onCancel={close} /></Modal>}
      {['agregar', 'quitar'].includes(modal) && (
        <Modal title={modal === 'quitar' ? 'Quitar dinero' : 'Agregar dinero'} onClose={close}>
          <SavingMovementForm saving={ahorro} tipo={modal} onSubmit={move} onCancel={close} />
        </Modal>
      )}
    </div>
  );
}
