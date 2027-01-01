import { afterEach, expect, test, vi } from 'vitest';
import { act, render } from '@testing-library/react';
import LiveMoney from '../src/components/LiveMoney.jsx';

afterEach(() => vi.useRealTimers());
const numero = (el) => Number(el.textContent.replace(/[^\d,]/g, '').replace(',', '.'));

test('el dinero con interés sube a la vista y al acabar el día ganó lo de un día', () => {
  vi.useFakeTimers();
  const desde = new Date(2026, 11, 1).getTime();
  vi.setSystemTime(desde + 12 * 3600e3);
  const { container } = render(<LiveMoney valor={1000} porDia={0.864} desde={desde} />);
  expect(numero(container)).toBeCloseTo(1000.432, 9);
  act(() => vi.advanceTimersByTime(1000));
  expect(numero(container)).toBeCloseTo(1000.43201, 9);
  act(() => vi.advanceTimersByTime(12 * 3600e3 - 1000));
  expect(numero(container)).toBeCloseTo(1000.864, 8);
});

test('sin interés no hay contador', () => {
  const { container } = render(<LiveMoney valor={1000} porDia={0} desde={0} />);
  expect(container.textContent).toMatch(/1\.000,00$/);
});
