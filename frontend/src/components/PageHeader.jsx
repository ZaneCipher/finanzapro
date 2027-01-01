import { useEffect } from 'react';

// tab: título de la pestaña del navegador, si no es el mismo de la página
export default function PageHeader({ title, tab = title, subtitle, children }) {
  useEffect(() => { document.title = `${tab} · FinanzaPro`; }, [tab]);

  return (
    <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-4">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-ink sm:text-[1.75rem]">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-muted">{subtitle}</p>}
      </div>
      {children && <div className="flex flex-wrap items-center gap-3">{children}</div>}
    </div>
  );
}
