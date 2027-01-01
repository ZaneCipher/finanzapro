import { expect, test, vi } from 'vitest';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { sesion } from './sesion.jsx';
import TransactionForm from '../src/components/TransactionForm.jsx';

test('un gasto de 12,50 se guarda como 12,5 y no como 1250', async () => {
  const guardar = vi.fn();
  sesion(<TransactionForm onSubmit={guardar} />);
  await userEvent.type(screen.getByLabelText('Monto'), '12,50');
  expect(screen.getByText(/12,50/)).toBeTruthy();
  await userEvent.click(screen.getByRole('button', { name: 'Guardar' }));
  expect(guardar).toHaveBeenCalledOnce();
  expect(guardar.mock.calls[0][0].monto).toBe(12.5);
});

test('un monto que no se entiende no se guarda', async () => {
  const guardar = vi.fn();
  sesion(<TransactionForm onSubmit={guardar} />);
  await userEvent.type(screen.getByLabelText('Monto'), '12,505');
  await userEvent.click(screen.getByRole('button', { name: 'Guardar' }));
  expect(guardar).not.toHaveBeenCalled();
  expect(screen.getByText('No se entiende este monto')).toBeTruthy();
});

test('al editar, el monto sale con coma y se conserva si no se toca', async () => {
  const guardar = vi.fn();
  sesion(<TransactionForm initial={{ tipo: 'egreso', monto: 1234.5, categoria: 'Salud', fecha: '2026-12-01T00:00:00Z' }} onSubmit={guardar} />);
  expect(screen.getByLabelText('Monto').value).toBe('1234,5');
  await userEvent.click(screen.getByRole('button', { name: 'Guardar' }));
  expect(guardar.mock.calls[0][0]).toMatchObject({ monto: 1234.5, categoria: 'Salud', fecha: '2026-12-01' });
});
