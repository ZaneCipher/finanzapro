import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { getErrorMessage } from '../services/api.js';
import ErrorAlert from '../components/ErrorAlert.jsx';
import AuthShell from './AuthShell.jsx';

// El paquete descargable trae un archivo para esto; desde el código se usa un comando
const RECUPERAR = import.meta.env.VITE_RECUPERAR;

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(email, password);
      navigate(location.state?.from?.pathname || '/', { replace: true });
    } catch (err) {
      setError(getErrorMessage(err));
      setLoading(false);
    }
  };

  return (
    <AuthShell
      title="Inicia sesión"
      subtitle="Entra para ver tu resumen financiero."
      footer={<>¿No tienes cuenta? <Link to="/registro" className="link">Crea una gratis</Link></>}
    >
      <form onSubmit={submit} className="space-y-4">
        <div>
          <label htmlFor="email" className="label">Email</label>
          <input id="email" type="email" required autoComplete="email" className="input" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="tu@email.com" />
        </div>
        <div>
          <label htmlFor="password" className="label">Contraseña</label>
          <input id="password" type="password" required autoComplete="current-password" className="input" value={password} onChange={(e) => setPassword(e.target.value)} />
        </div>
        {import.meta.env.VITE_API_URL === '/api' && (
          <details className="text-sm text-muted">
            <summary className="w-fit cursor-pointer font-semibold hover:text-ink">Olvidé mi contraseña</summary>
            <p className="mt-2">Cierra FinanzaPro y, en su carpeta, {RECUPERAR ? 'abre' : 'ejecuta'} <code className="rounded bg-soft px-1.5 py-0.5 text-ink">{RECUPERAR || 'npm run clave'}</code>. Te dará una contraseña nueva sin borrar tus datos.</p>
          </details>
        )}
        <ErrorAlert message={error} />
        <button type="submit" disabled={loading} className="btn-primary w-full">
          {loading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
          Entrar
        </button>
      </form>
    </AuthShell>
  );
}
