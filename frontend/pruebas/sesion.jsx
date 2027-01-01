import { vi } from 'vitest';
import { render } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AuthContext } from '../src/context/AuthContext.jsx';
import { ToastProvider } from '../src/context/ToastContext.jsx';

export const usuario = {
  id: 'u1', nombre: 'Ana Prueba', email: 'ana@ejemplo.test', saldoInicial: null,
  categorias: { egreso: ['Alimentación', 'Salud', 'Mascotas', 'Otros'], ingreso: ['Salario', 'Otros'] },
  propias: { egreso: ['Mascotas'], ingreso: [] },
};

// Muestra un componente como si Ana hubiera iniciado sesión
export const sesion = (contenido, auth = {}) =>
  render(
    <MemoryRouter>
      <AuthContext.Provider value={{ user: usuario, setUser: vi.fn(), updateMe: vi.fn(), ...auth }}>
        <ToastProvider>{contenido}</ToastProvider>
      </AuthContext.Provider>
    </MemoryRouter>
  );
