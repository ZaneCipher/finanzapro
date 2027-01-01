import { useState } from 'react';
import { Pencil, Trash2 } from 'lucide-react';
import api from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import useSubmit from '../hooks/useSubmit.js';
import Modal from './Modal.jsx';
import ConfirmModal from './ConfirmModal.jsx';
import ErrorAlert from './ErrorAlert.jsx';
import FormActions from './FormActions.jsx';
import Segmented from './Segmented.jsx';

const pathOf = ({ tipo, nombre }) => `/categories/${tipo}/${encodeURIComponent(nombre)}`;

function CategoryForm({ current, onSaved, onCancel }) {
  const { setUser } = useAuth();
  const [tipo, setTipo] = useState(current?.tipo || 'egreso');
  const [nombre, setNombre] = useState(current?.nombre || '');
  const { saving, error, submit } = useSubmit(async () => {
    const { data } = current ? await api.put(pathOf(current), { nombre }) : await api.post('/categories', { tipo, nombre });
    setUser(data.user);
    onSaved();
  });
  return (
    <form onSubmit={submit} className="space-y-4">
      {!current && <Segmented label="Para qué es" options={[['egreso', 'Gastos'], ['ingreso', 'Ingresos']]} value={tipo} onChange={setTipo} />}
      <div>
        <label htmlFor="categoria-nombre" className="label">Nombre</label>
        <input id="categoria-nombre" required maxLength={30} autoFocus className="input" value={nombre} onChange={(e) => setNombre(e.target.value)} placeholder="Ej.: Mascotas" />
      </div>
      <ErrorAlert message={error} />
      <FormActions saving={saving} label="Guardar" onCancel={onCancel} />
    </form>
  );
}

export default function CategoriesPanel() {
  const { user, setUser } = useAuth();
  const notify = useToast();
  const [modal, setModal] = useState(null); // { type: 'form' | 'delete', item }
  const close = () => setModal(null);
  const propias = ['egreso', 'ingreso'].flatMap((tipo) => user.propias[tipo].map((nombre) => ({ tipo, nombre })));

  const remove = async () => {
    const { data } = await api.delete(pathOf(modal.item));
    setUser(data.user);
    close();
    notify('Categoría eliminada');
  };

  return (
    <div>
      {propias.length > 0 && (
        <ul className="mb-4 divide-y divide-line">
          {propias.map((c) => (
            <li key={c.tipo + c.nombre} className="flex items-center gap-2 py-1.5">
              <span className="min-w-0 flex-1 text-sm"><strong className="break-words">{c.nombre}</strong> <span className="text-muted">{c.tipo === 'egreso' ? 'gastos' : 'ingresos'}</span></span>
              <button onClick={() => setModal({ type: 'form', item: c })} aria-label={`Cambiar nombre de ${c.nombre}`} className="btn-icon"><Pencil className="h-4 w-4" /></button>
              <button onClick={() => setModal({ type: 'delete', item: c })} aria-label={`Eliminar ${c.nombre}`} className="btn-icon hover:!text-bad"><Trash2 className="h-4 w-4" /></button>
            </li>
          ))}
        </ul>
      )}
      <button onClick={() => setModal({ type: 'form' })} className="btn-ghost">Nueva categoría</button>

      {modal?.type === 'form' && (
        <Modal title={modal.item ? 'Cambiar nombre' : 'Nueva categoría'} onClose={close}>
          <CategoryForm current={modal.item} onSaved={close} onCancel={close} />
        </Modal>
      )}
      {modal?.type === 'delete' && (
        <ConfirmModal title={`Eliminar ${modal.item.nombre}`} label="Eliminar categoría" onConfirm={remove} onClose={close}>
          <p>Lo que anotaste en ella no se borra: pasa a la categoría Otros. Su presupuesto sí se elimina.</p>
          <p>Esto no se puede deshacer.</p>
        </ConfirmModal>
      )}
    </div>
  );
}
