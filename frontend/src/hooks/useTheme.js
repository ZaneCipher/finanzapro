import { useSyncExternalStore } from 'react';

const KEY = 'finanzapro_tema';
const listeners = new Set();
const system = window.matchMedia('(prefers-color-scheme: dark)');

// 'light', 'dark' o 'system' (seguir a la computadora)
const preference = () => localStorage.getItem(KEY) || 'system';

function apply() {
  const choice = preference();
  const dark = choice === 'dark' || (choice === 'system' && system.matches);
  if (dark) document.documentElement.dataset.theme = 'dark';
  else delete document.documentElement.dataset.theme;
  listeners.forEach((fn) => fn());
}

system.addEventListener('change', apply);

function setTheme(choice) {
  if (choice === 'system') localStorage.removeItem(KEY);
  else localStorage.setItem(KEY, choice);
  apply();
}

const subscribe = (fn) => {
  listeners.add(fn);
  return () => listeners.delete(fn);
};

export default function useTheme() {
  const theme = useSyncExternalStore(subscribe, preference);
  const isDark = useSyncExternalStore(subscribe, () => document.documentElement.dataset.theme === 'dark');
  return { theme, isDark, setTheme };
}
