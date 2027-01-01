import { useCallback } from 'react';
import api, { getErrorMessage } from '../services/api.js';
import { useToast } from '../context/ToastContext.jsx';

// Elimina al momento y ofrece deshacerlo. reload vuelve a cargar la lista después de cada cambio.
export default function useDelete(reload) {
  const notify = useToast();
  return useCallback(async (url, message) => {
    try {
      const { data } = await api.delete(url);
      await reload();
      notify(message, {
        label: 'Deshacer',
        run: async () => {
          try {
            await api.post(`/undo/${data.deshacer}`);
            await reload();
            notify('Listo, se recuperó');
          } catch (err) {
            notify(getErrorMessage(err));
          }
        },
      });
    } catch (err) {
      notify(getErrorMessage(err));
    }
  }, [reload, notify]);
}
