const token = (name) => `rgb(var(--${name}) / <alpha-value>)`;
const tokens = ['page', 'surface', 'soft', 'line', 'ink', 'muted', 'brand', 'brand-soft', 'on-brand', 'primary', 'primary-strong', 'on-primary', 'accent', 'in', 'out', 'gain', 'good', 'good-soft', 'warn', 'warn-soft', 'bad', 'bad-soft'];

/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  darkMode: ['selector', '[data-theme="dark"]'],
  theme: {
    extend: {
      colors: Object.fromEntries(tokens.map((name) => [name, token(name)])),
      fontFamily: {
        sans: ['"Manrope Variable"', 'ui-sans-serif', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
