import useSubmit from '../hooks/useSubmit.js';
import Modal from './Modal.jsx';
import ErrorAlert from './ErrorAlert.jsx';
import FormActions from './FormActions.jsx';

// Para lo que no se puede deshacer
export default function ConfirmModal({ title, label, onConfirm, onClose, children }) {
  const { saving, error, submit } = useSubmit(onConfirm);
  return (
    <Modal title={title} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <div className="space-y-2 text-sm text-muted">{children}</div>
        <ErrorAlert message={error} />
        <FormActions saving={saving} label={label} onCancel={onClose} />
      </form>
    </Modal>
  );
}
