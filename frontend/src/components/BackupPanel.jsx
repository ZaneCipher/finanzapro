import { useRef, useState } from 'react';
import { Download, Upload } from 'lucide-react';
import api, { getErrorMessage } from '../services/api.js';
import { downloadBackup, lastBackup } from '../services/download.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { formatDate } from '../utils/format.js';
import ConfirmModal from './ConfirmModal.jsx';
import ErrorAlert from './ErrorAlert.jsx';

const contar = (lista, uno, varios) => `${lista?.length || 0} ${lista?.length === 1 ? uno : varios}`;

export default function BackupPanel() {
  const { setUser } = useAuth();
  const notify = useToast();
  const input = useRef(null);
  const [copia, setCopia] = useState(null);
  const [error, setError] = useState('');
  const [last, setLast] = useState(lastBackup());

  const save = async () => {
    setError('');
    try {
      await downloadBackup();
      setLast(lastBackup());
      notify('Copia guardada en tus descargas');
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const choose = async (e) => {
    const [file] = e.target.files;
    e.target.value = '';
    if (!file) return;
    setError('');
    try {
      const data = JSON.parse(await file.text());
      if (data?.app !== 'finanzapro') throw new Error();
      setCopia(data);
    } catch {
      setError('Ese archivo no es una copia de FinanzaPro.');
    }
  };

  const restore = async () => {
    // Por si se eligió la copia equivocada, antes se descarga lo que hay ahora
    await downloadBackup('finanzapro-antes-de-restaurar');
    const { data } = await api.post('/backup', copia, { timeout: 120000 });
    setUser(data.user);
    setCopia(null);
    notify('Copia restaurada');
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        <button onClick={save} className="btn-primary"><Download className="h-4 w-4" aria-hidden="true" /> Guardar copia</button>
        <button onClick={() => input.current.click()} className="btn-ghost"><Upload className="h-4 w-4" aria-hidden="true" /> Restaurar</button>
        <input ref={input} type="file" accept=".json,application/json" onChange={choose} className="hidden" aria-label="Archivo de la copia" />
      </div>
      <p className="text-sm text-muted">{last ? `Última copia desde este navegador: ${formatDate(last)}.` : 'Todavía no guardaste ninguna copia desde este navegador.'}</p>
      <ErrorAlert message={error} />
      {copia && (
        <ConfirmModal title="Restaurar copia" label="Reemplazar y restaurar" onConfirm={restore} onClose={() => setCopia(null)}>
          <p>
            Es {copia.creada ? `del ${formatDate(copia.creada)}` : 'una copia sin fecha'} y trae {contar(copia.movimientos, 'movimiento', 'movimientos')}, {contar(copia.metas, 'meta', 'metas')} y {contar(copia.ahorros, 'ahorro con interés', 'ahorros con interés')}.
          </p>
          <p><strong className="text-ink">Reemplaza todo lo que hay ahora en tu cuenta.</strong> Antes se descargará una copia de lo actual, por si quieres volver.</p>
        </ConfirmModal>
      )}
    </div>
  );
}
