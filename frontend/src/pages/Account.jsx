import { useState } from 'react';
import { LogOut } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import useSubmit from '../hooks/useSubmit.js';
import useTheme from '../hooks/useTheme.js';
import { MONEDAS, formatMoney, getCurrency, setCurrency } from '../utils/format.js';
import BalanceForm from '../components/BalanceForm.jsx';
import CategoriesPanel from '../components/CategoriesPanel.jsx';
import BackupPanel from '../components/BackupPanel.jsx';
import PageHeader from '../components/PageHeader.jsx';
import Segmented from '../components/Segmented.jsx';
import FormActions from '../components/FormActions.jsx';
import ErrorAlert from '../components/ErrorAlert.jsx';

const TEMAS = [['system', 'Automático'], ['light', 'Claro'], ['dark', 'Oscuro']];

function Section({ title, text, children }) {
  return (
    <section className="card grid grid-cols-1 gap-5 md:grid-cols-[1fr_1.6fr] md:gap-8">
      <div>
        <h2 className="card-title">{title}</h2>
        {text && <p className="mt-1 text-sm text-muted">{text}</p>}
      </div>
      <div>{children}</div>
    </section>
  );
}

const Saved = ({ children }) => <p role="status" className="text-sm font-semibold text-good">{children}</p>;

function NameForm() {
  const { user, updateMe } = useAuth();
  const [nombre, setNombre] = useState(user.nombre);
  const [done, setDone] = useState(false);
  const { saving, error, submit } = useSubmit(async () => { await updateMe({ nombre }); setDone(true); });
  return (
    <form onSubmit={submit} className="space-y-4">
      <div>
        <label htmlFor="nombre" className="label">Nombre</label>
        <input id="nombre" required maxLength={80} autoComplete="name" className="input" value={nombre} onChange={(e) => { setNombre(e.target.value); setDone(false); }} />
      </div>
      <p className="text-sm text-muted">Email: {user.email}</p>
      <ErrorAlert message={error} />
      {done && <Saved>Nombre guardado.</Saved>}
      <FormActions saving={saving} label="Guardar nombre" />
    </form>
  );
}

function PasswordForm() {
  const { changePassword } = useAuth();
  const [form, setForm] = useState({ actual: '', nueva: '' });
  const [done, setDone] = useState(false);
  const { saving, error, submit } = useSubmit(async () => {
    await changePassword(form.actual, form.nueva);
    setForm({ actual: '', nueva: '' });
    setDone(true);
  });
  const set = (k) => (e) => { setForm((f) => ({ ...f, [k]: e.target.value })); setDone(false); };
  return (
    <form onSubmit={submit} className="space-y-4">
      <div>
        <label htmlFor="actual" className="label">Contraseña actual</label>
        <input id="actual" type="password" required autoComplete="current-password" className="input" value={form.actual} onChange={set('actual')} />
      </div>
      <div>
        <label htmlFor="nueva" className="label">Contraseña nueva</label>
        <input id="nueva" type="password" required minLength={8} autoComplete="new-password" className="input" value={form.nueva} onChange={set('nueva')} placeholder="Mínimo 8 caracteres" />
      </div>
      <ErrorAlert message={error} />
      {done && <Saved>Contraseña cambiada. Se cerraron las demás sesiones.</Saved>}
      <FormActions saving={saving} label="Cambiar contraseña" />
    </form>
  );
}

export default function Account() {
  const { logout } = useAuth();
  const notify = useToast();
  const { theme, setTheme } = useTheme();
  const [moneda, setMoneda] = useState(getCurrency());

  return (
    <div className="space-y-6">
      <PageHeader title="Cuenta" />
      <Section title="Tus datos"><NameForm /></Section>
      <Section title="Tu dinero" text="Úsalo si el balance no coincide con lo que tienes de verdad. Tus movimientos no cambian.">
        <BalanceForm label="Ajustar" onSaved={() => notify('Balance ajustado')} />
      </Section>
      <Section title="Categorías" text="Crea las que te falten. Aparecen al anotar y en Presupuestos."><CategoriesPanel /></Section>
      <Section title="Copia de seguridad" text="Guarda todo en un archivo y ponlo en otro lugar, como una memoria USB. Cualquiera que tenga el archivo puede leerlo."><BackupPanel /></Section>
      <Section title="Apariencia" text="Se guarda en este navegador.">
        <div className="space-y-5">
          <div>
            <p className="label">Tema</p>
            <Segmented label="Tema" options={TEMAS} value={theme} onChange={setTheme} />
          </div>
          <div>
            <label htmlFor="moneda" className="label">Moneda</label>
            <select id="moneda" className="input" value={moneda} onChange={(e) => { setCurrency(e.target.value); setMoneda(e.target.value); }}>
              {Object.entries(MONEDAS).map(([code, m]) => <option key={code} value={code}>{m.nombre} ({code})</option>)}
            </select>
            <p className="mt-2 text-sm text-muted">Tus montos se verán así: {formatMoney(1234.5)}. No se convierten.</p>
          </div>
        </div>
      </Section>
      <Section title="Contraseña" text="Al cambiarla se cierran las sesiones abiertas en otros navegadores."><PasswordForm /></Section>
      <button onClick={logout} className="btn-ghost"><LogOut className="h-4 w-4" aria-hidden="true" /> Cerrar sesión</button>
    </div>
  );
}
