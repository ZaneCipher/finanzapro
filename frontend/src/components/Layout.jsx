import { NavLink, Outlet } from 'react-router-dom';
import { LayoutDashboard, ArrowLeftRight, Gauge, PiggyBank, UserRound, LogOut, Moon, Sun } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import useTheme from '../hooks/useTheme.js';
import Logo from './Logo.jsx';

const links = [
  { to: '/', label: 'Resumen', icon: LayoutDashboard, end: true },
  { to: '/movimientos', label: 'Movimientos', icon: ArrowLeftRight },
  { to: '/presupuestos', label: 'Presupuestos', icon: Gauge },
  { to: '/metas', label: 'Ahorro', icon: PiggyBank },
  { to: '/cuenta', label: 'Cuenta', icon: UserRound },
];

const sideLink = ({ isActive }) =>
  `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-semibold transition-colors ${
    isActive ? 'bg-white/15 text-on-brand' : 'text-brand-soft hover:bg-white/10 hover:text-on-brand'
  }`;

const sideButton = 'flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-semibold text-brand-soft transition-colors hover:bg-white/10 hover:text-on-brand';

export default function Layout() {
  const { user, logout } = useAuth();
  const { isDark, setTheme } = useTheme();
  const ThemeIcon = isDark ? Sun : Moon;
  const themeLabel = isDark ? 'Modo claro' : 'Modo oscuro';
  const toggleTheme = () => setTheme(isDark ? 'light' : 'dark');

  return (
    <div className="min-h-screen lg:pl-60">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 flex-col bg-brand px-4 py-6 text-on-brand lg:flex">
        <Logo className="px-3" />
        <nav className="mt-8 space-y-1" aria-label="Principal">
          {links.map(({ to, label, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end} className={sideLink}>
              <Icon className="h-5 w-5" aria-hidden="true" />
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="mt-auto space-y-1 border-t border-white/15 pt-4">
          <p className="truncate px-3 pb-2 text-sm font-semibold" title={user?.email}>{user?.nombre}</p>
          <button onClick={toggleTheme} className={sideButton}>
            <ThemeIcon className="h-5 w-5" aria-hidden="true" /> {themeLabel}
          </button>
          <button onClick={logout} className={sideButton}>
            <LogOut className="h-5 w-5" aria-hidden="true" /> Cerrar sesión
          </button>
        </div>
      </aside>

      <header className="flex items-center justify-between bg-brand px-4 py-3 text-on-brand lg:hidden">
        <Logo />
        <button onClick={toggleTheme} aria-label={themeLabel} className="rounded-lg p-2 hover:bg-white/10">
          <ThemeIcon className="h-5 w-5" aria-hidden="true" />
        </button>
      </header>

      <main className="mx-auto max-w-6xl px-4 pb-28 pt-6 sm:px-6 lg:px-8 lg:pb-12 lg:pt-10">
        <Outlet />
      </main>

      <nav className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] lg:hidden" aria-label="Principal">
        {links.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              `flex flex-col items-center gap-1 border-t-2 py-2 text-[11px] font-semibold ${isActive ? 'border-primary text-primary' : 'border-transparent text-muted'}`
            }
          >
            <Icon className="h-5 w-5" aria-hidden="true" />
            {label}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
