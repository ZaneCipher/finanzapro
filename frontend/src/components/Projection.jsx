import { useCallback, useEffect, useState } from 'react';
import api from '../services/api.js';
import useLoad from '../hooks/useLoad.js';
import { formatMoney } from '../utils/format.js';
import { amountText, DECIMALES_INTERES as decimals, parseAmount } from '../utils/amount.js';
import { monedaDe } from '../utils/divisas.js';
import AmountInput from './AmountInput.jsx';
import GrowthChart from './GrowthChart.jsx';
import Segmented from './Segmented.jsx';
import Spinner from './Spinner.jsx';
import ErrorAlert from './ErrorAlert.jsx';

const PLAZOS = [[1, '1 año'], [5, '5 años'], [10, '10 años'], [20, '20 años']];

export default function Projection({ ahorro, onPlanSaved }) {
  const currency = monedaDe(ahorro);
  const [anios, setAnios] = useState(5);
  const [quitar, setQuitar] = useState(ahorro.planMensual < 0);
  const [monto, setMonto] = useState(ahorro.planMensual ? amountText(Math.abs(ahorro.planMensual)) : '');
  const [plan, setPlan] = useState(ahorro.planMensual);

  // Espera a que se deje de escribir y recuerda el plan para la próxima vez
  useEffect(() => {
    const amount = parseAmount(monto, { decimals });
    const next = (quitar ? -1 : 1) * (amount || 0) || 0;
    if (Number.isNaN(amount) || next === plan) return undefined;
    const timer = setTimeout(() => {
      setPlan(next);
      api.put(`/savings/${ahorro.id}`, { planMensual: next }).then(({ data }) => onPlanSaved(data)).catch(() => {});
    }, 400);
    return () => clearTimeout(timer);
  }, [monto, quitar, plan, ahorro.id, onPlanSaved]);

  const fetcher = useCallback(
    () => api.get(`/savings/${ahorro.id}/proyeccion`, { params: { anios, plan } }),
    // Al cambiar el valor de hoy, el porcentaje o el pago hay que volver a calcular
    [ahorro.id, ahorro.valor, ahorro.aportado, ahorro.tasa, ahorro.pago, anios, plan]
  );
  const { data, loading, error, load } = useLoad(fetcher);
  const fin = data?.puntos.at(-1);
  const extra = fin ? fin.ganado - data.puntos[0].ganado : 0;
  const plazo = data ? (data.puntos.length === 13 ? 1 : data.puntos.length - 1) : anios;

  return (
    <section className="card">
      <h2 className="card-title">Cómo puede crecer</h2>
      <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-[auto_1fr] sm:items-start sm:gap-6">
        <div>
          <p className="label">En cuánto tiempo</p>
          <Segmented label="Plazo" options={PLAZOS} value={anios} onChange={setAnios} />
        </div>
        <div>
          <label htmlFor="plan-monto" className="label">Cada mes</label>
          <div className="flex gap-2">
            <select aria-label="Agregar o quitar cada mes" className="input !w-auto" value={quitar ? 'quitar' : 'agregar'} onChange={(e) => setQuitar(e.target.value === 'quitar')}>
              <option value="agregar">Agrego</option>
              <option value="quitar">Quito</option>
            </select>
            <div className="min-w-0 flex-1"><AmountInput id="plan-monto" currency={currency} decimals={decimals} allowZero value={monto} onChange={setMonto} /></div>
          </div>
        </div>
      </div>

      <ErrorAlert message={error} onRetry={load} />
      {loading && !data && <Spinner label="Calculando…" />}
      {data && (
        <div className={`mt-6 transition-opacity ${loading ? 'opacity-60' : ''}`}>
          <p className="text-sm text-muted" aria-live="polite">
            {fin.valor > 0 ? (
              <>
                En {plazo} {plazo === 1 ? 'año' : 'años'} tendrías
                <strong className="my-1 block text-3xl font-extrabold tracking-tight text-ink">{formatMoney(fin.valor, currency)}</strong>
                Desde hoy ganarías {formatMoney(extra, currency)} solo de interés.
              </>
            ) : (
              <strong className="text-base text-ink">Quitando esa cantidad, el dinero se acaba antes de {plazo} {plazo === 1 ? 'año' : 'años'}.</strong>
            )}
          </p>
          <div className="mt-6"><GrowthChart items={data.puntos} currency={currency} /></div>
        </div>
      )}
      <p className="mt-5 text-sm text-muted">Es un cálculo aproximado, con el porcentaje actual y sin contar impuestos ni comisiones.</p>
    </section>
  );
}
