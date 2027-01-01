import { useCallback, useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { PiggyBank, Plus } from 'lucide-react';
import api from '../services/api.js';
import useDelete from '../hooks/useDelete.js';
import useLoad from '../hooks/useLoad.js';
import PageHeader from '../components/PageHeader.jsx';
import Tabs, { AHORRO_TABS } from '../components/Tabs.jsx';
import Modal from '../components/Modal.jsx';
import GoalCard from '../components/GoalCard.jsx';
import GoalForm from '../components/GoalForm.jsx';
import ContributeForm from '../components/ContributeForm.jsx';
import Spinner from '../components/Spinner.jsx';
import ErrorAlert from '../components/ErrorAlert.jsx';
import EmptyState from '../components/EmptyState.jsx';

export default function Goals() {
  // Desde los primeros pasos se llega con la ventana ya abierta
  const nueva = Boolean(useLocation().state?.nueva);
  const navigate = useNavigate();
  const [modal, setModal] = useState(nueva ? { type: 'form', goal: null } : null);
  // Se olvida al abrirla, para que no vuelva a salir al recargar la página
  useEffect(() => { if (nueva) navigate('.', { replace: true, state: null }); }, [nueva, navigate]); // { type: 'form' | 'contribute', goal }
  const { data: goals, loading, error, load } = useLoad(useCallback(() => api.get('/goals'), []));
  const close = () => setModal(null);

  const saveGoal = async (payload) => {
    if (modal.goal) await api.put(`/goals/${modal.goal.id}`, payload);
    else await api.post('/goals', payload);
    close();
    await load();
  };

  const contribute = async (payload) => {
    await api.post(`/goals/${modal.goal.id}/contribute`, payload);
    close();
    await load();
  };

  const erase = useDelete(load);
  const remove = (goal) => erase(`/goals/${goal.id}`, 'Meta eliminada. Sus movimientos se conservan');

  const grupos = [
    ['En progreso', goals?.filter((g) => g.estado !== 'Completada')],
    ['Completadas', goals?.filter((g) => g.estado === 'Completada')],
  ];

  return (
    <div className="space-y-6">
      <PageHeader title="Ahorro" subtitle="Define cuánto quieres ahorrar y para cuándo.">
        <button onClick={() => setModal({ type: 'form', goal: null })} className="btn-primary"><Plus className="h-4 w-4" aria-hidden="true" /> Nueva meta</button>
      </PageHeader>
      <Tabs label="Ahorro" items={AHORRO_TABS} />

      <ErrorAlert message={error} onRetry={load} />
      {loading && !goals && <Spinner label="Cargando metas…" />}

      {goals?.length === 0 && (
        <div className="card">
          <EmptyState icon={PiggyBank} title="Aún no tienes metas" text="Un viaje, un fondo de emergencia, un equipo nuevo. Empieza con una."
            action={<button onClick={() => setModal({ type: 'form', goal: null })} className="btn-primary">Crear meta</button>} />
        </div>
      )}

      {grupos.map(([titulo, lista]) => lista?.length > 0 && (
        <section key={titulo}>
          <h2 className="card-title mb-3">{titulo} ({lista.length})</h2>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {lista.map((g) => (
              <GoalCard
                key={g.id}
                goal={g}
                onContribute={(goal) => setModal({ type: 'contribute', goal })}
                onEdit={(goal) => setModal({ type: 'form', goal })}
                onDelete={remove}
              />
            ))}
          </div>
        </section>
      ))}

      {modal?.type === 'form' && (
        <Modal title={modal.goal ? 'Editar meta' : 'Nueva meta'} onClose={close}>
          <GoalForm initial={modal.goal} onSubmit={saveGoal} onCancel={close} />
        </Modal>
      )}
      {modal?.type === 'contribute' && (
        <Modal title="Abonar a la meta" onClose={close}>
          <ContributeForm goal={modal.goal} onSubmit={contribute} onCancel={close} />
        </Modal>
      )}
    </div>
  );
}
