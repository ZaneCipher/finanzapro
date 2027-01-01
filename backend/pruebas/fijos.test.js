const { test, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const { iniciar } = require('./preparar');
const { registrarPendientes } = require('../services/fijos');
const { hoy, periodoDe, mesSiguiente, fechaEnPeriodo } = require('../utils/fechas');

let api, token, id;
const pedir = (method, ruta, body, t = token) => api.pedir(method, ruta, { token: t, body });
const dia = (texto) => new Date(`${texto}T00:00:00Z`);
const fechas = async () => (await mongoose.model('Transaction').find({ usuario: id }).sort({ fecha: 1 })).map((t) => t.fecha.toISOString().slice(0, 10));
const crearFijo = (datos) => mongoose.model('Recurring').create({ usuario: id, tipo: 'egreso', monto: 100, categoria: 'Vivienda', dia: 31, proximo: '2026-01', ...datos });

before(async () => { api = await iniciar(); });
after(() => api.cerrar());
beforeEach(async () => {
  ({ token } = await api.crearUsuario());
  id = new mongoose.Types.ObjectId((await pedir('GET', '/auth/me')).data.user.id);
});

test('los meses y días se calculan bien en los bordes', () => {
  assert.equal(mesSiguiente('2026-12'), '2027-01');
  assert.equal(fechaEnPeriodo('2026-02', 31).toISOString().slice(0, 10), '2026-02-28');
  assert.equal(fechaEnPeriodo('2028-02', 30).toISOString().slice(0, 10), '2028-02-29');
  assert.equal(periodoDe(hoy(new Date(2026, 11, 31, 23, 59))), '2026-12');
});

test('registra los meses pendientes, con el último día en los cortos, y ni uno de más', async () => {
  await crearFijo();
  await registrarPendientes(id, dia('2026-04-29'));
  assert.deepEqual(await fechas(), ['2026-01-31', '2026-02-28', '2026-03-31']);
  await registrarPendientes(id, dia('2026-04-30'));
  await registrarPendientes(id, dia('2026-04-30'));
  assert.deepEqual(await fechas(), ['2026-01-31', '2026-02-28', '2026-03-31', '2026-04-30']);
});

test('abrir la app en varias pestañas a la vez no duplica', async () => {
  await crearFijo();
  await Promise.all(Array.from({ length: 5 }, () => registrarPendientes(id, dia('2026-03-31'))));
  assert.equal((await fechas()).length, 3);
});

test('borrar un movimiento ya registrado no hace que vuelva a salir', async () => {
  await crearFijo();
  await registrarPendientes(id, dia('2026-01-31'));
  await mongoose.model('Transaction').deleteMany({ usuario: id });
  await registrarPendientes(id, dia('2026-02-01'));
  assert.deepEqual(await fechas(), []);
});

test('crear uno con fecha de hoy lo registra y calcula la próxima', async () => {
  const { status, data } = await pedir('POST', '/recurring', { tipo: 'ingreso', monto: 900, categoria: 'Salario', proximaFecha: hoy().toISOString() });
  assert.equal(status, 201);
  assert.equal(data.proximo, mesSiguiente(periodoDe(hoy())));
  const { transacciones } = (await pedir('GET', '/transactions')).data;
  assert.equal(transacciones.length, 1);
  assert.equal(transacciones[0].fijo, data._id);
});

test('en pausa no registra, y al reanudar no recupera los meses pausados', async () => {
  const fijo = await crearFijo({ activo: false });
  await pedir('GET', '/transactions');
  assert.deepEqual(await fechas(), []);
  const { data } = await pedir('PUT', `/recurring/${fijo.id}`, { activo: true });
  assert.ok(new Date(data.proximaFecha) >= hoy());
  assert.ok((await fechas()).length <= 1);
});

test('rechaza fechas inválidas o muy antiguas, y montos negativos', async () => {
  const base = { tipo: 'egreso', monto: 10, categoria: 'Ocio' };
  for (const cambio of [{}, { proximaFecha: 'x' }, { proximaFecha: '2001-01-01' }, { proximaFecha: '2030-01-01', monto: -1 }]) {
    assert.equal((await pedir('POST', '/recurring', { ...base, ...cambio })).status, 400, JSON.stringify(cambio));
  }
});

test('otra persona no puede editar ni borrar un fijo ajeno', async () => {
  const fijo = await crearFijo({ proximo: '2999-01' });
  const otra = (await api.crearUsuario()).token;
  assert.equal((await pedir('PUT', `/recurring/${fijo.id}`, { monto: 1 }, otra)).status, 404);
  assert.equal((await pedir('DELETE', `/recurring/${fijo.id}`, undefined, otra)).status, 404);
  assert.equal((await pedir('DELETE', `/recurring/${fijo.id}`)).status, 200);
});
