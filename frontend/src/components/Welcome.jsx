import { Link } from 'react-router-dom';
import { Check } from 'lucide-react';
import BalanceForm from './BalanceForm.jsx';

function Step({ number, done, title, text, children }) {
  return (
    <li className="flex gap-4 py-5">
      <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-extrabold ${done ? 'bg-good-soft text-good' : 'bg-soft text-ink'}`}>
        {done ? <><Check className="h-4 w-4" aria-hidden="true" /><span className="sr-only">Hecho:</span></> : number}
      </span>
      <div className="min-w-0 flex-1 pt-1">
        <h3 className={`font-bold ${done ? 'text-muted' : ''}`}>{title}</h3>
        {!done && <>{text && <p className="mt-1 text-sm text-muted">{text}</p>}<div className="mt-3">{children}</div></>}
      </div>
    </li>
  );
}

// Primeros pasos. Desaparece al completarlos o al ocultarla.
export default function Welcome({ inicio, onBalanceSaved, onAdd, onHide }) {
  const hechos = Object.values(inicio).filter(Boolean).length;
  return (
    <section className="card !pb-1">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-lg font-extrabold">Empieza en tres pasos</h2>
          <p className="text-sm text-muted">{hechos === 0 ? 'Toma un par de minutos.' : `Llevas ${hechos} de 3.`}</p>
        </div>
        <button onClick={onHide} className="link-btn">Ocultar</button>
      </div>
      <ol className="mt-2 divide-y divide-line">
        <Step number={1} done={inicio.saldo} title="Di cuánto dinero tienes">
          <div className="max-w-md"><BalanceForm onSaved={onBalanceSaved} /></div>
        </Step>
        <Step number={2} done={inicio.movimiento} title="Anota tu primer gasto o ingreso" text="Por ejemplo, lo último que compraste hoy.">
          <button onClick={onAdd} className={inicio.saldo ? 'btn-primary' : 'btn-ghost'}>Nuevo movimiento</button>
        </Step>
        <Step number={3} done={inicio.meta} title="Ponte una meta de ahorro" text="Te decimos cuánto guardar al mes para llegar a tiempo.">
          <Link to="/metas" state={{ nueva: true }} className={inicio.saldo && inicio.movimiento ? 'btn-primary' : 'btn-ghost'}>Crear meta</Link>
        </Step>
      </ol>
    </section>
  );
}
