export default function Logo({ className = '' }) {
  return (
    <span className={`flex items-center gap-2.5 ${className}`}>
      <svg viewBox="0 0 32 32" className="h-8 w-8 shrink-0" aria-hidden="true">
        <rect width="32" height="32" rx="8" className="fill-accent" />
        <path d="M9 22v-6M16 22V10M23 22v-9" stroke="#0d3f37" strokeWidth="3.5" strokeLinecap="round" />
      </svg>
      <span className="text-lg font-extrabold tracking-tight">FinanzaPro</span>
    </span>
  );
}
