import { useEffect } from 'react';
import Logo from '../components/Logo.jsx';

export default function AuthShell({ title, subtitle, children, footer }) {
  useEffect(() => { document.title = `${title} · FinanzaPro`; }, [title]);

  return (
    <div className="grid min-h-screen lg:grid-cols-[1fr_1.1fr]">
      <aside className="flex flex-col justify-between gap-16 bg-brand px-6 py-6 text-on-brand lg:p-12">
        <Logo />
        <div className="hidden lg:block">
          <h2 className="max-w-md text-4xl font-extrabold leading-tight tracking-tight">Sabe a dónde va tu dinero y cuándo llegas a tu meta.</h2>
          <p className="mt-5 max-w-sm text-brand-soft">Anota lo que entra y lo que sale, ponle límite a tus gastos y ahorra para lo que quieres.</p>
        </div>
        <p className="hidden text-sm text-brand-soft lg:block">Solo tú ves tus movimientos y tus metas.</p>
      </aside>

      <section className="flex items-start justify-center px-6 py-10 lg:items-center">
        <div className="w-full max-w-sm">
          <h1 className="text-2xl font-extrabold tracking-tight">{title}</h1>
          <p className="mt-1 text-sm text-muted">{subtitle}</p>
          <div className="mt-7">{children}</div>
          <p className="mt-6 text-sm text-muted">{footer}</p>
        </div>
      </section>
    </div>
  );
}
