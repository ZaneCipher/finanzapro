const { test, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const { iniciar } = require('./preparar');
const { simular } = require('../utils/interes');
const { hoy } = require('../utils/fechas');

let api, token;
const pedir = (method, ruta, body, t = token) => api.pedir(method, `/savings${ruta}`, { token: t, body });
const hace = (dias) => new Date(hoy().getTime() - dias * 86400000).toISOString().slice(0, 10);
const en = (datos, ...fechas) => simular({ tasas: [{ desde: '2025-01-01', valor: 12 }], ...datos }, fechas).puntos;
const mil = [{ fecha: '2025-01-01', monto: 1000 }];

before(async () => { api = await iniciar(); });
after(() => api.cerrar());
beforeEach(async () => { ({ token } = await api.crearUsuario()); });

test('un año al 12 % según cada cuánto se paga el interés', () => {
  const unAnio = (pago) => en({ pago, movimientos: mil }, '2026-01-01')[0].valor;
  assert.equal(unAnio('anual'), 1120);
  assert.equal(unAnio('efectiva'), 1120);
  assert.equal(unAnio('diario'), 1127.47); // 1000 × (1 + 0,12/365)^365
  // Producto de los doce meses, cada uno con sus días
  const meses = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31].reduce((n, d) => n * (1 + (0.12 * d) / 365), 1000);
  assert.equal(unAnio('mensual'), Math.round(meses * 100) / 100);
});

test('con pago anual, el segundo año gana interés sobre el interés', () => {
  assert.equal(en({ pago: 'anual', movimientos: mil }, '2027-01-01')[0].valor, 1254.4);
});

test('agregar y quitar dinero cambia el crecimiento desde esa fecha', () => {
  const movimientos = [...mil, { fecha: '2025-07-02', monto: 1000 }, { fecha: '2025-10-01', monto: -500 }];
  const [junio, diciembre] = en({ pago: 'anual', movimientos }, '2025-07-01', '2026-01-01');
  assert.deepEqual(junio, { valor: 1059.51, aportado: 1000, ganado: 59.51 }); // 181 días de 1000
  // 365 días de 1000 + 183 de 1000 − 92 de 500
  const ganado = Math.round(((0.12 / 365) * (365 * 1000 + 183 * 1000 - 92 * 500)) * 100) / 100;
  assert.deepEqual(diciembre, { valor: 1500 + ganado, aportado: 1500, ganado });
});

test('cambiar la tasa no altera lo que ya se ganó', () => {
  const tasas = [{ desde: '2025-01-01', valor: 12 }, { desde: '2025-07-02', valor: 0 }];
  const [antes, despues] = en({ pago: 'anual', movimientos: mil, tasas }, '2025-07-02', '2025-12-31');
  assert.equal(antes.ganado, 59.84); // 182 días
  assert.equal(despues.ganado, 59.84);
});

test('guarda el ahorro, suma y resta dinero, y no deja quitar más de lo que hay', async () => {
  const { status, data } = await pedir('POST', '', { nombre: 'Banco', tasa: 12, pago: 'diario', monto: 1000, fecha: hace(365) });
  assert.equal(status, 201);
  assert.equal(data.valor, 1127.47);

  const retiro = await pedir('POST', `/${data.id}/movimientos`, { tipo: 'quitar', monto: 2000 });
  assert.equal(retiro.status, 400);
  assert.match(retiro.data.message, /No alcanza/);

  await pedir('POST', `/${data.id}/movimientos`, { tipo: 'agregar', monto: 500 });
  const todo = await pedir('POST', `/${data.id}/movimientos`, { tipo: 'quitar', monto: 1627.47 });
  assert.equal(todo.status, 201);
  assert.equal(todo.data.valor, 0);
  assert.equal(todo.data.ganado, 127.47, 'lo ganado se conserva aunque se retire');

  // Borrar el primer aporte dejaría el retiro sin fondos
  const primero = todo.data.movimientos.at(-1);
  assert.equal((await pedir('DELETE', `/${data.id}/movimientos/${primero.id}`)).status, 400);
  const ultimo = todo.data.movimientos.find((m) => m.monto < 0);
  assert.equal((await pedir('DELETE', `/${data.id}/movimientos/${ultimo.id}`)).data.valor, 1627.47);
});

test('la tasa nueva vale desde hoy, o desde el inicio si era un error', async () => {
  const { data } = await pedir('POST', '', { nombre: 'App', tasa: 12, pago: 'diario', monto: 1000, fecha: hace(365) });
  const nueva = (await pedir('PUT', `/${data.id}`, { tasa: 5 })).data;
  assert.deepEqual([nueva.tasa, nueva.valor], [5, 1127.47]);
  const corregida = (await pedir('PUT', `/${data.id}`, { tasa: 0, tasaDesde: 'inicio' })).data;
  assert.deepEqual([corregida.tasa, corregida.valor], [0, 1000]);
});

test('la proyección suma lo de cada mes y se detiene en cero al quitar', async () => {
  const { data } = await pedir('POST', '', { nombre: 'App', tasa: 0, monto: 1000 });
  const proyectar = async (q) => (await pedir('GET', `/${data.id}/proyeccion?${q}`)).data.puntos;
  const anio = await proyectar('anios=1&plan=100');
  assert.equal(anio.length, 13);
  assert.deepEqual([anio[0].valor, anio.at(-1).valor], [1000, 2200]);
  const cinco = await proyectar('anios=5&plan=-300');
  assert.equal(cinco.length, 6);
  assert.deepEqual([cinco.at(-1).valor, cinco.at(-1).aportado], [0, 0]);
  await pedir('PUT', `/${data.id}`, { tasa: 10, pago: 'efectiva' });
  const conInteres = await proyectar('anios=10');
  assert.ok(Math.abs(conInteres.at(-1).valor - 1000 * 1.1 ** 10) < 3, String(conInteres.at(-1).valor));
});

test('rechaza datos que no sirven y es de cada persona', async () => {
  const bueno = { nombre: 'Banco', tasa: 5, monto: 100 };
  const malos = [{ tasa: -1 }, { tasa: '' }, { tasa: 'x' }, { monto: 0 }, { monto: -5 }, { nombre: ' ' }, { pago: 'semanal' }, { fecha: hace(-2) }, { fecha: 'ayer' }];
  for (const malo of malos) assert.equal((await pedir('POST', '', { ...bueno, ...malo })).status, 400, JSON.stringify(malo));
  const { data } = await pedir('POST', '', bueno);
  assert.equal((await pedir('GET', `/${data.id}/proyeccion?anios=500`)).status, 400);
  const { token: otra } = await api.crearUsuario();
  for (const [m, r, b] of [['PUT', '', { nombre: 'x' }], ['DELETE', ''], ['GET', '/proyeccion'], ['POST', '/movimientos', { tipo: 'agregar', monto: 1 }]]) {
    assert.equal((await pedir(m, `/${data.id}${r}`, b, otra)).status, 404, m + r);
  }
  assert.deepEqual((await pedir('GET', '', undefined, otra)).data.ahorros, []);
});

test('guarda y calcula montos con nueve decimales, sin cambiar los que tienen dos', async () => {
  const { data: a } = await pedir('POST', '', { nombre: 'Aplicación', tasa: 0, monto: 10.123456789 });
  assert.deepEqual([a.valor, a.aportado, a.ganado], [10.123456789, 10.123456789, 0]);
  const agregar = await pedir('POST', `/${a.id}/movimientos`, { tipo: 'agregar', monto: 0.000000001 });
  assert.equal(agregar.data.valor, 10.12345679);
  assert.equal((await pedir('POST', `/${a.id}/movimientos`, { tipo: 'quitar', monto: 10.1235 })).status, 400, 'no se quita más de lo que hay');
  assert.equal((await pedir('POST', `/${a.id}/movimientos`, { tipo: 'quitar', monto: 10.12345679 })).data.valor, 0, 'se puede quitar todo');

  // Un día al 10 %: 100,5 más lo ganado. Con dos decimales, el resultado sigue redondeado a centavos
  const unDia = (monto) => simular({ pago: 'diario', tasas: [{ desde: '2026-01-01', valor: 10 }], movimientos: [{ fecha: '2026-01-01', monto }] }, ['2026-01-02']).puntos[0];
  assert.equal(unDia(100.5).valor, 100.53);
  assert.equal(unDia(100.123456789).valor, Number((100.123456789 * (1 + 0.1 / 365)).toFixed(9)));
});

test('lo que gana por día lleva justo al valor del día siguiente, y lo ganado hoy se puede quitar', async () => {
  const datos = { pago: 'diario', tasas: [{ desde: '2026-01-01', valor: 10 }, { desde: '2026-03-01', valor: 20 }], movimientos: [{ fecha: '2026-01-01', monto: 1000.123456789 }] };
  for (const [dia, siguiente] of [['2026-01-01', '2026-01-02'], ['2026-02-28', '2026-03-01'], ['2026-03-01', '2026-03-02']]) {
    const { puntos, porDia } = simular(datos, [dia]);
    assert.ok(Math.abs(puntos[0].valor + porDia - simular(datos, [siguiente]).puntos[0].valor) < 3e-9, dia);
  }

  const { data: a } = await pedir('POST', '', { nombre: 'Aplicación', tasa: 36.5, pago: 'diario', monto: 1000 });
  assert.equal(a.porDia, 1);
  assert.equal(new Date(a.desde).getHours(), 0);
  assert.equal((await pedir('POST', `/${a.id}/movimientos`, { tipo: 'quitar', monto: 1001.5 })).status, 400);
  const { data } = await pedir('POST', `/${a.id}/movimientos`, { tipo: 'quitar', monto: 1000.75 });
  assert.deepEqual([data.valor, data.ganado, data.porDia], [0, 0.75, 0]);
});
