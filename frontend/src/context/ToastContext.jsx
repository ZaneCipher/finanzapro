import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { X } from 'lucide-react';

const ToastContext = createContext(null);
const SEGUNDOS = 8;

// Aviso breve abajo de la pantalla. action: { label, run } agrega un botón, como "Deshacer".
export function ToastProvider({ children }) {
  const [toast, setToast] = useState(null);
  const [paused, setPaused] = useState(false);
  const notify = useCallback((message, action) => { setPaused(false); setToast({ message, action, id: Date.now() + Math.random() }); }, []);
  const close = () => setToast(null);

  // No se va mientras se está leyendo o usando
  useEffect(() => {
    if (!toast || paused) return undefined;
    const timer = setTimeout(close, SEGUNDOS * 1000);
    return () => clearTimeout(timer);
  }, [toast, paused]);

  const value = useMemo(() => notify, [notify]);
  return (
    <ToastContext.Provider value={value}>
      {children}
      <div role="status" className="pointer-events-none fixed inset-x-4 bottom-24 z-40 flex justify-center lg:bottom-8 lg:left-64">
        {toast && (
          <div
            key={toast.id}
            onPointerEnter={() => setPaused(true)}
            onPointerLeave={() => setPaused(false)}
            onFocus={() => setPaused(true)}
            onBlur={() => setPaused(false)}
            className="pointer-events-auto flex max-w-md items-center gap-1 rounded-xl bg-ink py-1.5 pl-4 pr-1.5 text-sm font-semibold text-page shadow-xl"
          >
            <span className="py-2 pr-2">{toast.message}</span>
            {toast.action && (
              <button onClick={() => { close(); toast.action.run(); }} className="min-h-11 rounded-lg px-3 font-extrabold underline underline-offset-4 hover:bg-page/15">{toast.action.label}</button>
            )}
            <button onClick={close} aria-label="Cerrar aviso" className="flex h-11 w-9 items-center justify-center rounded-lg hover:bg-page/15"><X className="h-4 w-4" aria-hidden="true" /></button>
          </div>
        )}
      </div>
    </ToastContext.Provider>
  );
}

export const useToast = () => useContext(ToastContext);
