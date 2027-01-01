import api from './api.js';
import { todayInput } from '../utils/format.js';

export async function download(url, filename, params) {
  const { data } = await api.get(url, { params, responseType: 'blob', timeout: 60000 });
  const href = URL.createObjectURL(data);
  Object.assign(document.createElement('a'), { href, download: filename }).click();
  // Algunos navegadores leen el archivo un momento después del clic
  setTimeout(() => URL.revokeObjectURL(href), 10000);
}

const LAST_BACKUP = 'finanzapro_ultima_copia';
export const lastBackup = () => localStorage.getItem(LAST_BACKUP);

export async function downloadBackup(prefix = 'finanzapro-copia') {
  await download('/backup', `${prefix}-${todayInput()}.json`);
  localStorage.setItem(LAST_BACKUP, todayInput());
}
