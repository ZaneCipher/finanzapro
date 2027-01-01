// Botones para elegir una opción entre pocas. options: [[valor, texto]]
export default function Segmented({ label, options, value, onChange, className = '' }) {
  return (
    <div className={`grid auto-cols-fr grid-flow-col gap-1 rounded-lg bg-soft p-1 ${className}`} role="group" aria-label={label}>
      {options.map(([option, text]) => (
        <button
          key={option}
          type="button"
          onClick={() => onChange(option)}
          aria-pressed={value === option}
          className={`whitespace-nowrap rounded-md px-3 py-2 text-sm font-bold transition-colors ${value === option ? 'bg-surface text-ink shadow-sm' : 'text-muted hover:text-ink'}`}
        >
          {text}
        </button>
      ))}
    </div>
  );
}
