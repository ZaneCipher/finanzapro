import { useCallback, useEffect, useRef, useState } from 'react';
import { getErrorMessage } from '../services/api.js';

// Carga datos y los mantiene en pantalla mientras se actualizan. Si cambia el filtro antes de
// que llegue la respuesta, la respuesta vieja se descarta. `fetcher` debe venir de useCallback.
export default function useLoad(fetcher) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const last = useRef(0);

  const load = useCallback(async () => {
    const id = ++last.current;
    setLoading(true);
    setError('');
    try {
      const res = await fetcher();
      if (id === last.current) setData(res.data);
    } catch (err) {
      if (id === last.current) setError(getErrorMessage(err));
    } finally {
      if (id === last.current) setLoading(false);
    }
  }, [fetcher]);

  useEffect(() => { load(); }, [load]);
  return { data, loading, error, load, setError };
}
