import { NavLink } from 'react-router-dom';

const tabClass = ({ isActive }) =>
  `-mb-px border-b-2 px-1 pb-3 text-sm font-bold ${isActive ? 'border-primary text-ink' : 'border-transparent text-muted hover:text-ink'}`;

export default function Tabs({ label, items }) {
  return (
    <nav className="flex gap-6 border-b border-line" aria-label={label}>
      {items.map(([to, text]) => <NavLink key={to} to={to} end className={tabClass}>{text}</NavLink>)}
    </nav>
  );
}

export const AHORRO_TABS = [['/metas', 'Metas'], ['/metas/interes', 'Dinero con interés']];
