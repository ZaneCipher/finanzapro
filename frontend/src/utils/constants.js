import {
  Target, Plane, Home, Car, GraduationCap, Laptop, HeartPulse, Gift, Umbrella, PiggyBank,
  Utensils, Bus, Clapperboard, Briefcase, TrendingUp, Tag,
} from 'lucide-react';

export const CATEGORIAS_EGRESO = ['Alimentación', 'Transporte', 'Vivienda', 'Salud', 'Educación', 'Ocio', 'Otros'];
export const CATEGORIAS_INGRESO = ['Salario', 'Inversiones', 'Otros'];
export const TODAS_LAS_CATEGORIAS = ['Alimentación', 'Transporte', 'Vivienda', 'Salud', 'Educación', 'Ocio', 'Salario', 'Inversiones', 'Otros'];

export const CATEGORY_ICONS = {
  Alimentación: Utensils,
  Transporte: Bus,
  Vivienda: Home,
  Salud: HeartPulse,
  Educación: GraduationCap,
  Ocio: Clapperboard,
  Salario: Briefcase,
  Inversiones: TrendingUp,
  Otros: Tag,
};

export const GOAL_ICONS = { Target, Plane, Home, Car, GraduationCap, Laptop, HeartPulse, Gift, Umbrella, PiggyBank };

// Clases completas (no dinámicas) para que Tailwind las incluya en el build
export const GOAL_COLORS = {
  emerald: { nombre: 'Verde', bar: 'bg-emerald-600 dark:bg-emerald-400', soft: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300', dot: 'bg-emerald-600' },
  indigo: { nombre: 'Índigo', bar: 'bg-indigo-500 dark:bg-indigo-400', soft: 'bg-indigo-100 text-indigo-800 dark:bg-indigo-950 dark:text-indigo-300', dot: 'bg-indigo-500' },
  sky: { nombre: 'Celeste', bar: 'bg-sky-500 dark:bg-sky-400', soft: 'bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-300', dot: 'bg-sky-500' },
  amber: { nombre: 'Ámbar', bar: 'bg-amber-500 dark:bg-amber-400', soft: 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300', dot: 'bg-amber-500' },
  rose: { nombre: 'Rosa', bar: 'bg-rose-500 dark:bg-rose-400', soft: 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300', dot: 'bg-rose-500' },
  violet: { nombre: 'Violeta', bar: 'bg-violet-500 dark:bg-violet-400', soft: 'bg-violet-100 text-violet-800 dark:bg-violet-950 dark:text-violet-300', dot: 'bg-violet-500' },
};
