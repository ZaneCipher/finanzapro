import { beforeEach, expect, test, vi } from 'vitest';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { sesion, usuario } from './sesion.jsx';
import api from '../src/services/api.js';
import Transactions from '../src/pages/Transactions.jsx';
import Welcome from '../src/components/Welcome.jsx';
import BackupPanel from '../src/components/BackupPanel.jsx';
import CategoriesPanel from '../src/components/CategoriesPanel.jsx';

const boton = (name) => screen.getByRole('button', { name });
const archivo = (contenido) => new File([contenido], 'copia.json', { type: 'application/json' });

beforeEach(() => {
  localStorage.clear();
  URL.createObjectURL = vi.fn(() => 'blob:copia');
  URL.revokeObjectURL = vi.fn();
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
});

test('eliminar un movimiento no pregunta y se puede deshacer', async () => {
  let lista = [{ _id: 't1', tipo: 'egreso', monto: 12.5, categoria: 'Mascotas', descripcion: 'Veterinario', fecha: '2026-12-10T00:00:00Z' }];
  const guardada = lista;
  vi.spyOn(api, 'get').mockImplementation(async () => ({ data: { transacciones: lista, cantidad: lista.length, pagina: 1, paginas: 1, resumen: { ingresos: 0, egresos: 0, balance: 0 } } }));
  vi.spyOn(api, 'delete').mockImplementation(async () => { lista = []; return { data: { deshacer: 'd1' } }; });
  const post = vi.spyOn(api, 'post').mockImplementation(async () => { lista = guardada; return { data: {} }; });

  sesion(<Transactions />);
  await screen.findByText('Veterinario');
  await userEvent.click(screen.getByRole('button', { name: /^Eliminar/ }));
  await waitFor(() => expect(screen.queryByText('Veterinario')).toBeNull());
  await userEvent.click(boton('Deshacer'));
  expect(post).toHaveBeenCalledWith('/undo/d1');
  await screen.findByText('Veterinario');
});

test('la bienvenida guarda el saldo escrito con coma y marca los pasos hechos', async () => {
  const updateMe = vi.fn();
  sesion(<Welcome inicio={{ saldo: false, movimiento: true, meta: false }} />, { updateMe });
  expect(screen.getByText('Llevas 1 de 3.')).toBeTruthy();
  expect(screen.queryByRole('button', { name: 'Nuevo movimiento' })).toBeNull();
  await userEvent.type(screen.getByLabelText('¿Cuánto dinero tienes ahora?'), '-1.500,50');
  await userEvent.click(boton('Guardar'));
  expect(updateMe).toHaveBeenCalledWith({ balanceActual: -1500.5 });
});

test('restaurar descarga antes lo que hay, y si eso falla no reemplaza nada', async () => {
  const get = vi.spyOn(api, 'get').mockRejectedValueOnce(new Error('sin disco')).mockResolvedValue({ data: new Blob(['{}']) });
  const post = vi.spyOn(api, 'post').mockResolvedValue({ data: { user: usuario } });
  sesion(<BackupPanel />);
  const campo = screen.getByLabelText('Archivo de la copia');

  await userEvent.upload(campo, archivo('{"otra":"cosa"}'));
  expect(await screen.findByText('Ese archivo no es una copia de FinanzaPro.')).toBeTruthy();

  await userEvent.upload(campo, archivo('{"app":"finanzapro","version":1,"movimientos":[{}]}'));
  const ventana = await screen.findByRole('dialog');
  expect(within(ventana).getByText(/trae 1 movimiento,/)).toBeTruthy();
  await userEvent.click(boton('Reemplazar y restaurar'));
  await within(ventana).findByText('sin disco');
  expect(post).not.toHaveBeenCalled();

  await userEvent.click(boton('Reemplazar y restaurar'));
  await screen.findByText('Copia restaurada');
  expect(get).toHaveBeenCalledTimes(2);
  expect(post.mock.calls[0][0]).toBe('/backup');
});

test('eliminar una categoría sí pide confirmarlo', async () => {
  const borrar = vi.spyOn(api, 'delete').mockResolvedValue({ data: { user: usuario } });
  sesion(<CategoriesPanel />);
  await userEvent.click(boton('Eliminar Mascotas'));
  expect(borrar).not.toHaveBeenCalled();
  await userEvent.click(boton('Eliminar categoría'));
  expect(borrar).toHaveBeenCalledWith('/categories/egreso/Mascotas');
});
