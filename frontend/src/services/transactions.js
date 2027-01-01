import api from './api.js';
import { download } from './download.js';

// Los fijos guardan la fecha como "próxima fecha"
export const toRecurring = ({ fecha, ...payload }) => ({ ...payload, proximaFecha: fecha });

export const saveNewTransaction = (payload, repeat) =>
  repeat ? api.post('/recurring', toRecurring(payload)) : api.post('/transactions', payload);

export const downloadCsv = (params) => download('/transactions/exportar', `finanzapro-${params.anio ? `${params.anio}-${params.mes}` : 'movimientos'}.csv`, params);
