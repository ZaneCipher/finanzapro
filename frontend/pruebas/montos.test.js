import { describe, expect, test } from 'vitest';
import { amountText, parseAmount } from '../src/utils/amount.js';
import { formatExact, setCurrency } from '../src/utils/format.js';

describe('montos escritos a mano', () => {
  test.each([
    ['12,50', 12.5], ['12.50', 12.5], ['12,5', 12.5], ['1250', 1250], [',5', 0.5],
    ['1.234,50', 1234.5], ['1,234.50', 1234.5], ['1.234', 1234], ['1.234.567', 1234567], ['12.345.678,9', 12345678.9],
    ['Bs 300', 300], ['$ 1 500,25', 1500.25], ['0.50', 0.5], ['0', 0],
  ])('%s se lee como %d', (texto, esperado) => expect(parseAmount(texto)).toBe(esperado));

  test.each(['1,234', '12,505', '1.23.4', '1.234.56', '12,3,4', 'abc', '12a', '-5', '12,', '1,23.456', '0.500'])(
    '%s no se adivina: se pide corregirlo',
    (texto) => expect(parseAmount(texto)).toBeNaN()
  );

  test('vacío no es cero', () => expect(parseAmount('  ')).toBeNull());

  test('con una moneda que usa punto decimal, la coma separa los miles', () => {
    setCurrency('MXN');
    expect(parseAmount('1,234')).toBe(1234);
    expect(parseAmount('12,50')).toBe(12.5);
    expect(parseAmount('1.234')).toBeNaN();
    expect(amountText(12.5)).toBe('12.5');
  });

  test('en un porcentaje, punto y coma siempre son decimales', () => {
    const porcentaje = { decimals: 4, grouping: false };
    expect(parseAmount('11,5', porcentaje)).toBe(11.5);
    expect(parseAmount('3.125', porcentaje)).toBe(3.125);
    expect(parseAmount('1.234,5', porcentaje)).toBeNaN();
  });

  test('con nueve decimales para el dinero con interés', () => {
    const interes = { decimals: 9 };
    expect(parseAmount('10,123456789', interes)).toBe(10.123456789);
    expect(parseAmount('0.000000001', interes)).toBe(0.000000001);
    expect(parseAmount('1.234,5678', interes)).toBe(1234.5678);
    expect(parseAmount('10,1234567891', interes)).toBeNaN();
    for (const n of [0.000000001, 0.0000012, 10.123456789]) expect(parseAmount(amountText(n), interes)).toBe(n);
    expect(formatExact(10.123456789)).toMatch(/10,123456789$/);
    expect(formatExact(10.5)).toMatch(/10,50$/);
  });

  test('un monto guardado vuelve a leerse igual al editarlo', () => {
    for (const n of [0.01, 12.5, 1234.56, 1000000]) expect(parseAmount(amountText(n))).toBe(n);
  });
});
