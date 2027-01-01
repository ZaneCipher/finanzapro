import { expect, test, vi } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { sesion, usuario } from './sesion.jsx';
import api from '../src/services/api.js';
import { setCurrency } from '../src/utils/format.js';
import { sumarDivisas } from '../src/utils/divisas.js';
import { SavingForm } from '../src/components/SavingForm.jsx';
import Interest from '../src/pages/Interest.jsx';

const nada = { valor: 0, aportado: 0, ganado: 0, porDia: 0, desde: 0 };
const ahorro = { id: 'a1', nombre: 'Mi aplicación', tasa: 5, pago: 'diario', planMensual: 0, movimientos: [], ...nada, valor: 10, aportado: 10 };
const mostrar = (datos, precioDolar) => {
  vi.spyOn(api, 'get').mockImplementation(async (url) => ({ data: url === '/savings' ? { ahorros: [{ ...ahorro, ...datos }], total: { ...nada, dolares: nada } } : { puntos: [{ ...nada, fecha: '2027-01-01' }, { ...nada, fecha: '2028-01-01' }] } }));
  sesion(<Interest />, { user: { ...usuario, precioDolar } });
};
const texto = () => document.body.textContent.replace(/\s/g, ' ');

test('un ahorro en dólares se ve también en bolivianos', async () => {
  mostrar({ moneda: 'USD' }, 11.9);
  await waitFor(() => expect(texto()).toContain('≈ Bs 119,00'));
  expect(texto()).toContain('USD 10,00');
});

test('un ahorro en bolivianos se ve también en dólares', async () => {
  mostrar({ moneda: 'principal', valor: 119 }, 11.9);
  await waitFor(() => expect(texto()).toContain('≈ USD 10,00'));
  expect(texto()).toContain('Bs 119,00');
});

test('sin precio del dólar se ofrece escribirlo', async () => {
  mostrar({ moneda: 'principal' }, null);
  expect(await screen.findByRole('button', { name: 'Ver también en dólares' })).toBeTruthy();
  expect(texto()).not.toContain('≈');
});

test('al elegir dólares pide su precio y lo guarda antes que el ahorro', async () => {
  const pasos = [];
  sesion(<SavingForm onSubmit={async (d) => pasos.push(d)} />, { user: { ...usuario, precioDolar: null }, updateMe: async (d) => pasos.push(d) });
  await userEvent.type(screen.getByLabelText('Banco o aplicación'), 'Mi aplicación');
  await userEvent.selectOptions(screen.getByLabelText('¿En qué moneda está?'), 'USD');
  await userEvent.type(screen.getByLabelText('¿Cuánto cuesta un dólar?'), '11,90');
  await userEvent.type(screen.getByLabelText('Dinero que pones'), '1,000937369');
  await userEvent.type(screen.getByLabelText('Porcentaje anual'), '5');
  await userEvent.click(screen.getByRole('button', { name: 'Guardar' }));
  await waitFor(() => expect(pasos).toHaveLength(2));
  expect(pasos[0]).toEqual({ precioDolar: 11.9 });
  expect(pasos[1]).toMatchObject({ moneda: 'USD', monto: 1.000937369 });
});

test('el total suma las dos monedas, y no convierte si todo está en dólares', () => {
  const total = { ...nada, valor: 100, dolares: { ...nada, valor: 10 } };
  expect(sumarDivisas(total, 12).valor).toBe(220);
  setCurrency('USD');
  expect(sumarDivisas(total, 12).valor).toBe(110);
});
