import { useEffect, useRef } from 'react';
import { parseAmount } from '../utils/amount.js';
import { formatExact } from '../utils/format.js';

// Campo de texto y no type="number": según el idioma del navegador, ese campo borra la coma
// y convierte 12,50 en 1250. Aquí se acepta coma o punto y se muestra cómo se entendió.
export default function AmountInput({ id, value, onChange, decimals = 2, currency, percent = false, allowZero = false, negative = false, required = false, className = '', ...props }) {
  const ref = useRef(null);
  const options = percent ? { decimals, grouping: false } : { decimals, negative };
  const amount = parseAmount(value, options);
  const tooLow = amount !== null && !allowZero && !negative && amount <= 0;
  const invalid = Number.isNaN(amount) || tooLow;

  useEffect(() => {
    let message = '';
    if (Number.isNaN(amount)) message = percent ? 'Escribe un porcentaje, como 5,5' : `Escribe un monto con ${decimals} decimales como máximo, como 1250,50`;
    else if (tooLow) message = 'Debe ser mayor a 0';
    ref.current.setCustomValidity(message);
  }, [amount, tooLow, percent, decimals]);

  const showReading = !percent && !invalid && /[.,]/.test(value);
  return (
    <div>
      <div className="relative">
        <input
          ref={ref}
          id={id}
          type="text"
          // El teclado decimal del celular no trae el signo menos
          inputMode={negative ? undefined : 'decimal'}
          autoComplete="off"
          required={required}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          aria-invalid={Number.isNaN(amount) || undefined}
          aria-describedby={`${id}-lectura`}
          placeholder={percent ? 'Ej.: 5,5' : '0,00'}
          className={`input ${percent ? '!pr-9' : ''} ${className}`}
          {...props}
        />
        {percent && <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm text-muted" aria-hidden="true">%</span>}
      </div>
      <p id={`${id}-lectura`} aria-live="polite" className={`text-xs ${Number.isNaN(amount) ? 'mt-1 text-bad' : 'text-muted'} ${showReading ? 'mt-1' : ''}`}>
        {showReading && formatExact(amount, currency)}
        {Number.isNaN(amount) && (percent ? 'No es un porcentaje válido' : 'No se entiende este monto')}
      </p>
    </div>
  );
}
