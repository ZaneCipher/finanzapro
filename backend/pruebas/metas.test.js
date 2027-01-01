const { test, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const { iniciar } = require('./preparar');

let api, token, meta;
const pedir = (method, ruta, body, t = token) => api.pedir(method, ruta, { token: t, body });
const ahorrado = async () => (await pedir('GET', '/goals')).data.find((g) => g.id === meta.id)?.montoActual;
const abonar = async (monto, extra = {}) =>
  pedir('POST', `/goals/${meta.id}/contribute`, { monto, registrarMovimiento: true, ...extra });

before(async () => { api = await iniciar(); ({ token } = await api.crearUsuario()); });
after(() => api.cerrar());
beforeEach(async () => {
  const res = await pedir('POST', '/goals', { titulo: 'Viaje', montoObjetivo: 1000, montoActual: 50, fechaLimite: '2030-01-01' });
  assert.equal(res.status, 201);
  meta = res.data;
});

test('abonar suma a la meta y registra el movimiento con la fecha enviada', async () => {
  const { status, data } = await abonar(100, { fecha: '2026-12-31' });
  assert.equal(status, 200);
  assert.equal(data.meta.montoActual, 150);
  assert.equal(data.transaccion.meta, meta.id);
  assert.equal(data.transaccion.fecha, '2026-12-31T00:00:00.000Z');
});

test('abonar sin registrar movimiento solo cambia la meta', async () => {
  const { data } = await abonar(20, { registrarMovimiento: false });
  assert.equal(data.transaccion, null);
  assert.equal(await ahorrado(), 70);
});

test('editar el monto de un abono corrige la meta, hacia arriba y hacia abajo', async () => {
  const { transaccion } = (await abonar(100)).data;
  await pedir('PUT', `/transactions/${transaccion._id}`, { monto: 130.1 });
  assert.equal(await ahorrado(), 180.1);
  await pedir('PUT', `/transactions/${transaccion._id}`, { monto: 30 });
  assert.equal(await ahorrado(), 80);
  await pedir('PUT', `/transactions/${transaccion._id}`, { descripcion: 'Otro texto' });
  assert.equal(await ahorrado(), 80);
});

test('borrar un abono lo resta de la meta una sola vez', async () => {
  const { transaccion } = (await abonar(100)).data;
  const res = await Promise.all([1, 2].map(() => pedir('DELETE', `/transactions/${transaccion._id}`)));
  assert.deepEqual(res.map((r) => r.status).sort(), [200, 404]);
  assert.equal(await ahorrado(), 50);
});

test('un abono no se puede convertir en ingreso ni guardar con monto inválido', async () => {
  const { transaccion } = (await abonar(100)).data;
  assert.equal((await pedir('PUT', `/transactions/${transaccion._id}`, { tipo: 'ingreso' })).status, 400);
  assert.equal((await pedir('PUT', `/transactions/${transaccion._id}`, { monto: -5 })).status, 400);
  assert.equal(await ahorrado(), 150);
});

test('si el movimiento no se puede guardar, la meta tampoco cambia', async () => {
  assert.notEqual((await abonar(100, { fecha: 'no es una fecha' })).status, 200);
  assert.equal(await ahorrado(), 50);
});

test('varios abonos a la vez no se pierden', async () => {
  const res = await Promise.all(Array.from({ length: 8 }, () => abonar(10)));
  assert.ok(res.every((r) => r.status === 200));
  assert.equal(await ahorrado(), 130);
});

test('un abono de una meta ya eliminada se puede editar y borrar', async () => {
  const { transaccion } = (await abonar(100)).data;
  await pedir('DELETE', `/goals/${meta.id}`);
  assert.equal((await pedir('PUT', `/transactions/${transaccion._id}`, { monto: 5 })).status, 200);
  assert.equal((await pedir('DELETE', `/transactions/${transaccion._id}`)).status, 200);
});

test('los movimientos normales no cambian ninguna meta', async () => {
  const { data } = await pedir('POST', '/transactions', { tipo: 'egreso', monto: 40, categoria: 'Ocio', fecha: '2026-12-01' });
  await pedir('PUT', `/transactions/${data._id}`, { monto: 10, tipo: 'ingreso', categoria: 'Otros' });
  assert.equal((await pedir('DELETE', `/transactions/${data._id}`)).status, 200);
  assert.equal(await ahorrado(), 50);
});

test('otra persona no puede ver, abonar ni borrar lo ajeno', async () => {
  const otra = (await api.crearUsuario()).token;
  const { transaccion } = (await abonar(100)).data;
  assert.equal((await pedir('POST', `/goals/${meta.id}/contribute`, { monto: 1 }, otra)).status, 404);
  assert.equal((await pedir('PUT', `/transactions/${transaccion._id}`, { monto: 1 }, otra)).status, 404);
  assert.equal((await pedir('DELETE', `/transactions/${transaccion._id}`, undefined, otra)).status, 404);
  assert.deepEqual((await pedir('GET', '/goals', undefined, otra)).data, []);
  assert.equal(await ahorrado(), 150);
});

test('el resumen cuenta el abono en el balance, pero no como gasto del mes', async () => {
  const { token: t } = await api.crearUsuario();
  await pedir('POST', '/transactions', { tipo: 'ingreso', monto: 500, categoria: 'Salario', fecha: '2026-12-01' }, t);
  await pedir('POST', '/transactions', { tipo: 'egreso', monto: 80, categoria: 'Ocio', fecha: '2026-12-02' }, t);
  const g = (await pedir('POST', '/goals', { titulo: 'Fondo', montoObjetivo: 300, fechaLimite: '2030-01-01' }, t)).data;
  await pedir('POST', `/goals/${g.id}/contribute`, { monto: 100, registrarMovimiento: true, fecha: '2026-12-03' }, t);
  const { kpis } = (await pedir('GET', '/dashboard?anio=2026&mes=12', undefined, t)).data;
  assert.deepEqual(kpis, { balanceTotal: 320, ingresosMes: 500, gastosMes: 80, gastosMesAnterior: 0, totalAhorrado: 100 });
});
