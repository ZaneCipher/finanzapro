import api from './api.js';

// Los fijos guardan la fecha como "próxima fecha"
export const toRecurring = ({ fecha, ...payload }) => ({ ...payload, proximaFecha: fecha });

export const saveNewTransaction = (payload, repeat) =>
  repeat ? api.post('/recurring', toRecurring(payload)) : api.post('/transactions', payload);

export async function downloadCsv(params) {
  const { data } = await api.get('/transactions/exportar', { params, responseType: 'blob' });
  const url = URL.createObjectURL(data);
  const link = Object.assign(document.createElement('a'), { href: url, download: `finanzapro-${params.anio ? `${params.anio}-${params.mes}` : 'movimientos'}.csv` });
  link.click();
  URL.revokeObjectURL(url);
}
