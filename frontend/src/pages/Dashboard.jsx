import { useCallback, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, Plus, Receipt, Target } from 'lucide-react';
import api from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import useLoad from '../hooks/useLoad.js';
import { currentMonthInput, formatDate, formatMoney, monthName, shiftMonth } from '../utils/format.js';
import { GOAL_COLORS, GOAL_ICONS } from '../utils/constants.js';
import { saveNewTransaction } from '../services/transactions.js';
import PageHeader from '../components/PageHeader.jsx';
import MonthPicker from '../components/MonthPicker.jsx';
import { convertir, enDolares, sumarDivisas } from '../utils/divisas.js';
import LiveMoney from '../components/LiveMoney.jsx';
import Welcome from '../components/Welcome.jsx';
import EvolutionChart from '../components/EvolutionChart.jsx';
import CategoryBars from '../components/CategoryBars.jsx';
import ProgressBar from '../components/ProgressBar.jsx';
import TransactionRow from '../components/TransactionRow.jsx';
import TransactionForm from '../components/TransactionForm.jsx';
import Modal from '../components/Modal.jsx';
import Spinner from '../components/Spinner.jsx';
import ErrorAlert from '../components/ErrorAlert.jsx';
import EmptyState from '../components/EmptyState.jsx';

function comparacion(actual, anterior, mesAnterior) {
  if (!anterior) return null;
  const cambio = Math.round(((actual - anterior) / anterior) * 100);
  if (cambio === 0) return `Igual que en ${mesAnterior}`;
  return `${Math.abs(cambio)}% ${cambio > 0 ? 'más' : 'menos'} que en ${mesAnterior}`;
}

function Stat({ label, value, hint }) {
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-x-4 border-white/15 sm:block sm:border-l sm:pl-5">
      <dt className="text-sm text-brand-soft">{label}</dt>
      <dd className="font-bold sm:mt-1 sm:text-lg">{value}</dd>
      {hint && <dd className="w-full text-xs text-brand-soft sm:mt-0.5">{hint}</dd>}
    </div>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const [month, setMonth] = useState(currentMonthInput());
  const [adding, setAdding] = useState(false);
  const fetcher = useCallback(() => {
    const [anio, mes] = month.split('-');
    return api.get('/dashboard', { params: { anio, mes } });
  }, [month]);
  const { data, loading, error, load } = useLoad(fetcher);

  const add = async (payload, repeat) => {
    await saveNewTransaction(payload, repeat);
    setAdding(false);
    await load();
  };

  const mes = monthName(month);
  const kpis = data?.kpis;
  const conInteres = data && sumarDivisas(data.conInteres, user.precioDolar);
  const verDolares = user.precioDolar && !enDolares();
  const key = `finanzapro_bienvenida_${user.id}`;
  const [hidden, setHidden] = useState(() => localStorage.getItem(key) === 'oculta');
  const hide = () => { localStorage.setItem(key, 'oculta'); setHidden(true); };
  const bienvenida = data && !hidden && Object.values(data.inicio).includes(false);
  // Sin nada anotado, los cuadros vacíos solo estorban
  const vacio = bienvenida && !data.inicio.movimiento && !data.inicio.meta;
  const sinHistorial = data && data.evolucion.every((m) => !m.ingresos && !m.gastos);

  return (
    <div className="space-y-6">
      <PageHeader title={`Hola, ${user?.nombre?.split(' ')[0]}`} tab="Resumen" subtitle="Así va tu dinero.">
        <MonthPicker value={month} onChange={setMonth} />
        <button onClick={() => setAdding(true)} aria-label="Nuevo movimiento" className="btn-primary"><Plus className="h-4 w-4" aria-hidden="true" /> Nuevo<span className="-ml-1 hidden sm:inline">movimiento</span></button>
      </PageHeader>

      <ErrorAlert message={error} onRetry={load} />
      {loading && !data && <Spinner label="Calculando tu resumen…" />}

      {data && (
        <div className={`space-y-6 transition-opacity ${loading ? 'opacity-60' : ''}`}>
          <section className="grid grid-cols-1 gap-6 rounded-2xl bg-brand p-6 text-on-brand sm:p-8 xl:grid-cols-[1fr_1.5fr] xl:items-center" aria-label="Indicadores">
            <div>
              <p className="text-sm text-brand-soft">Balance total</p>
              <p className="mt-1 break-words text-4xl font-extrabold tracking-tight sm:text-5xl">{formatMoney(kpis.balanceTotal)}</p>
            </div>
            <dl className={`grid grid-cols-1 gap-3 border-t border-white/15 pt-5 sm:gap-5 sm:border-0 sm:pt-0 ${data.conInteres.cantidad ? 'sm:grid-cols-2' : 'sm:grid-cols-3'}`}>
              <Stat label={`Ingresos de ${mes}`} value={formatMoney(kpis.ingresosMes)} />
              <Stat label={`Gastos de ${mes}`} value={formatMoney(kpis.gastosMes)} hint={comparacion(kpis.gastosMes, kpis.gastosMesAnterior, monthName(shiftMonth(month, -1)))} />
              <Stat label="Ahorrado en metas" value={formatMoney(kpis.totalAhorrado)} hint={`${data.totalMetas} ${data.totalMetas === 1 ? 'meta' : 'metas'}`} />
              {data.conInteres.cantidad > 0 && <Stat label="Dinero con interés" value={<LiveMoney {...conInteres} />} hint={<>{verDolares && <>≈ <LiveMoney {...convertir(conInteres, 1 / user.precioDolar)} currency="USD" detail={false} />. </>}<LiveMoney {...conInteres} valor={conInteres.ganado} detail={false} /> ganados. Va aparte del balance</>} />}
            </dl>
          </section>

          {bienvenida && <Welcome inicio={data.inicio} onBalanceSaved={load} onAdd={() => setAdding(true)} onHide={hide} />}

          {data.avisos.length > 0 && (
            <ul className="space-y-2" aria-label="Avisos de presupuesto">
              {data.avisos.map((a) => (
                <li key={a.categoria} className={`flex items-start gap-3 rounded-xl px-4 py-3 text-sm ${a.estado === 'superado' ? 'bg-bad-soft text-bad' : 'bg-warn-soft text-warn'}`}>
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <p className="flex-1">
                    <strong>{a.categoria}:</strong>{' '}
                    {a.estado === 'superado'
                      ? `te pasaste ${formatMoney(a.gastado - a.limite)} de tu presupuesto.`
                      : `te quedan ${formatMoney(a.limite - a.gastado)} de tu presupuesto.`}
                  </p>
                  <Link to="/presupuestos" className="-mx-2 -my-3 inline-flex min-h-11 items-center px-2 font-bold underline underline-offset-4">Ver</Link>
                </li>
              ))}
            </ul>
          )}

          {!vacio && <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
            <section className="card lg:col-span-3">
              <h2 className="card-title mb-4">Últimos seis meses</h2>
              {sinHistorial ? (
                <EmptyState icon={Receipt} title="Todavía no hay movimientos" text="Registra tu primer ingreso o gasto y aquí verás cómo cambia mes a mes."
                  action={<button onClick={() => setAdding(true)} className="btn-primary">Nuevo movimiento</button>} />
              ) : <EvolutionChart items={data.evolucion} />}
            </section>

            <section className="card lg:col-span-2">
              <h2 className="card-title mb-5">Gastos de {mes}</h2>
              {data.gastosPorCategoria.length ? <CategoryBars items={data.gastosPorCategoria} /> : <p className="py-10 text-center text-sm text-muted">Sin gastos en {mes}.</p>}
            </section>

            <section className="card lg:col-span-3">
              <div className="mb-2 flex items-center justify-between">
                <h2 className="card-title">Últimos movimientos</h2>
                <Link to="/movimientos" className="link-btn">Ver todos</Link>
              </div>
              {data.recientes.length ? (
                <ul className="divide-y divide-line">
                  {data.recientes.map((t) => <TransactionRow key={t._id} item={t} detail={`${t.categoria}, ${formatDate(t.fecha)}`} />)}
                </ul>
              ) : <p className="py-10 text-center text-sm text-muted">Aquí aparecerán tus movimientos.</p>}
            </section>

            <section className="card lg:col-span-2">
              <div className="mb-5 flex items-center justify-between">
                <h2 className="card-title">Metas</h2>
                <Link to="/metas" className="link-btn">Ver todas</Link>
              </div>
              {data.metasActivas.length ? (
                <ul className="space-y-6">
                  {data.metasActivas.map((g) => {
                    const Icon = GOAL_ICONS[g.icono] || Target;
                    const color = GOAL_COLORS[g.color] || GOAL_COLORS.emerald;
                    return (
                      <li key={g.id}>
                        <div className="mb-2 flex items-center gap-2.5 text-sm">
                          <Icon className="h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
                          <span className="flex-1 truncate font-bold">{g.titulo}</span>
                          <span className="font-bold">{Math.floor(g.progreso)}%</span>
                        </div>
                        <ProgressBar value={g.progreso} barClass={color.bar} label={`Progreso de ${g.titulo}`} />
                        <p className="mt-1.5 text-sm text-muted">{formatMoney(g.montoActual)} de {formatMoney(g.montoObjetivo)}</p>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <EmptyState icon={Target} title="Sin metas activas" text="Ponte una meta y mira cuánto te falta."
                  action={<Link to="/metas" className="btn-ghost">Crear meta</Link>} />
              )}
            </section>
          </div>}
        </div>
      )}

      {adding && (
        <Modal title="Nuevo movimiento" onClose={() => setAdding(false)}>
          <TransactionForm onSubmit={add} onCancel={() => setAdding(false)} />
        </Modal>
      )}
    </div>
  );
}
