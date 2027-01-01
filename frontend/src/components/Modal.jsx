import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';

// <dialog> nativo: atrapa el foco, lo devuelve al cerrar y se cierra con Escape
export default function Modal({ title, onClose, children }) {
  const ref = useRef(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog.open) dialog.showModal();
    document.body.style.overflow = 'hidden';
    return () => {
      dialog.close();
      document.body.style.overflow = '';
    };
  }, []);

  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={(e) => { e.preventDefault(); onClose(); }}
      onMouseDown={(e) => e.target === ref.current && onClose()}
      className="m-0 mt-auto max-h-[92dvh] w-full max-w-none overflow-y-auto rounded-t-2xl bg-surface p-0 text-ink shadow-xl backdrop:bg-black/55 sm:m-auto sm:max-w-md sm:rounded-2xl"
    >
      <div className="p-6">
        <div className="mb-5 flex items-center justify-between">
          <h2 className="text-lg font-extrabold">{title}</h2>
          <button onClick={onClose} aria-label="Cerrar" className="btn-icon -mr-2"><X className="h-5 w-5" /></button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
