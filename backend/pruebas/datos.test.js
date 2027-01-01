// Saldo inicial, copias de seguridad, deshacer y categorías propias
const { test, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const { iniciar } = require('./preparar');

let api, token;
const pedir = async (method, ruta, body, t = token) => api.pedir(method, ruta, { token: t, body });
const bien = async (...args) => {
  const r = await pedir(...args);
  assert.ok(r.status < 300, `${args[0]} ${args[1]}: ${r.status} ${JSON.stringify(r.data)}`);
  return r.data;
};
const gasto = (datos) => bien('POST', '/transactions', { tipo: 'egreso', monto: 50, categoria: 'Ocio', fecha: '2026-12-10', ...datos });
const balance = async () => (await bien('GET', '/dashboard')).kpis.balanceTotal;

// Todo lo visible de una cuenta, sin los ids, para comparar antes y después
const foto = async (t = token) => {
  const [mov, metas, pres, fijos, aho, me] = await Promise.all(['/transactions', '/goals', '/budgets?anio=2026&mes=12', '/recurring', '/savings', '/auth/me'].map((r) => bien('GET', r, undefined, t)));
  const metaDe = Object.fromEntries(metas.map((m) => [m._id, m.titulo]));
  const sinIds = (o) => JSON.parse(JSON.stringify(o, (k, v) => (['_id', 'id', 'usuario', '__v', 'updatedAt', 'fijo', 'email', 'nombre'].includes(k) ? undefined : k === 'meta' ? metaDe[v] : v)));
  return sinIds({ mov, metas, pres, fijos, aho, saldo: me.user.saldoInicial, categorias: me.user.categorias });
};

const llenar = async () => {
  await bien('POST', '/categories', { tipo: 'egreso', nombre: 'Mascotas' });
  await bien('PUT', '/auth/me', { balanceActual: 1000 });
  await gasto({ categoria: 'Mascotas', descripcion: 'Veterinario' });
  const meta = await bien('POST', '/goals', { titulo: 'Viaje', montoObjetivo: 500, fechaLimite: '2030-01-01' });
  await bien('POST', `/goals/${meta.id}/contribute`, { monto: 120, registrarMovimiento: true, fecha: '2026-12-12' });
  await bien('PUT', '/budgets/Mascotas', { limite: 80 });
  await bien('POST', '/recurring', { tipo: 'ingreso', monto: 3000, categoria: 'Salario', proximaFecha: '2090-01-31' });
  const ahorro = await bien('POST', '/savings', { nombre: 'Banco', tasa: 6, monto: 1000, fecha: '2026-06-01' });
  await bien('POST', `/savings/${ahorro.id}/movimientos`, { tipo: 'quitar', monto: 200, fecha: '2026-07-01' });
  return { meta, ahorro };
};

before(async () => { api = await iniciar(); });
after(() => api.cerrar());
beforeEach(async () => { ({ token } = await api.crearUsuario()); });

test('el saldo inicial hace que el balance sea lo que la persona tiene, sin inflar los ingresos del mes', async () => {
  await gasto({ monto: 200 });
  assert.equal(await balance(), -200);
  assert.equal((await bien('GET', '/auth/me')).user.saldoInicial, null);
  await bien('PUT', '/auth/me', { balanceActual: 1500.5 });
  const { kpis, inicio } = await bien('GET', '/dashboard');
  assert.deepEqual([kpis.balanceTotal, kpis.ingresosMes, inicio.saldo], [1500.5, 0, true]);
  await gasto({ monto: 0.5 });
  assert.equal(await balance(), 1500);
  await bien('PUT', '/auth/me', { balanceActual: -300 });
  assert.equal(await balance(), -300, 'se puede deber dinero');
  for (const malo of ['100', null, 1e15]) assert.equal((await pedir('PUT', '/auth/me', { balanceActual: malo })).status, 400, String(malo));
  assert.equal(await balance(), -300);
  await bien('PUT', '/auth/me', { nombre: 'Otro nombre' });
  assert.equal(await balance(), -300, 'cambiar el nombre no toca el saldo');
});

test('una copia restaurada deja todo igual, en la misma cuenta o en otra', async () => {
  await llenar();
  const original = await foto();
  const copia = await bien('GET', '/backup');
  assert.equal(JSON.stringify(copia).includes('password'), false);

  await bien('DELETE', `/goals/${(await bien('GET', '/goals'))[0].id}`);
  await gasto({ monto: 999 });
  await bien('POST', '/backup', copia);
  assert.deepEqual(await foto(), original);

  const { token: otra } = await api.crearUsuario();
  await bien('POST', '/backup', copia, otra);
  assert.deepEqual(await foto(otra), original);
  assert.deepEqual(await foto(), original, 'la primera cuenta no cambia');

  // El abono restaurado sigue unido a su meta
  const abono = (await bien('GET', '/transactions', undefined, otra)).transacciones.find((t) => t.meta);
  await bien('DELETE', `/transactions/${abono._id}`, undefined, otra);
  assert.equal((await bien('GET', '/goals', undefined, otra))[0].montoActual, 0);
  assert.equal((await bien('GET', '/goals'))[0].montoActual, 120);
});

test('una copia dañada no cambia nada', async () => {
  await llenar();
  const original = await foto();
  const copia = await bien('GET', '/backup');
  const danos = {
    'otro archivo': () => ({ hola: 1 }),
    'versión nueva': (c) => ({ ...c, version: 99 }),
    'monto negativo': (c) => { c.movimientos[0].monto = -5; },
    'monto de texto': (c) => { c.movimientos[0].monto = { $gt: 0 }; },
    'categoría desconocida': (c) => { c.movimientos[0].categoria = 'Inventada'; },
    'lista que no es lista': (c) => { c.metas = 'x'; },
    'registro vacío': (c) => { c.metas[0] = null; },
    'retiro sin fondos': (c) => { c.ahorros[0].movimientos[1].monto = -99999; },
    'tasa ausente': (c) => { c.ahorros[0].tasas = []; },
    'fecha imposible': (c) => { c.ahorros[0].movimientos[0].fecha = '0001-01-01'; },
    'dos presupuestos iguales': (c) => { c.presupuestos.push({ ...c.presupuestos[0] }); },
    'categorías repetidas': (c) => { c.cuenta.categorias.egreso = ['Uno', 'uno']; },
  };
  for (const [nombre, danar] of Object.entries(danos)) {
    const mala = structuredClone(copia);
    const { status } = await pedir('POST', '/backup', danar(mala) ?? mala);
    assert.ok(status >= 400 && status < 500, `${nombre}: ${status}`);
    assert.deepEqual(await foto(), original, nombre);
  }
  assert.equal((await pedir('POST', '/backup', copia, 'token-falso')).status, 401);
});

test('una copia no puede escribir en la cuenta de otra persona', async () => {
  const copia = await bien('GET', '/backup');
  const { token: otra } = await api.crearUsuario();
  const ajeno = (await bien('GET', '/auth/me', undefined, otra)).user.id;
  copia.movimientos = [{ id: 'x', usuario: ajeno, tipo: 'ingreso', monto: 5, categoria: 'Otros', fecha: '2026-12-01' }];
  await bien('POST', '/backup', copia);
  assert.equal((await bien('GET', '/transactions', undefined, otra)).cantidad, 0);
  assert.equal((await bien('GET', '/transactions')).cantidad, 1);
});

test('deshacer recupera cada cosa eliminada tal como estaba', async () => {
  const { meta, ahorro } = await llenar();
  const original = await foto();
  const abono = (await bien('GET', '/transactions')).transacciones.find((t) => t.meta);
  const fijo = (await bien('GET', '/recurring'))[0];
  const retiro = (await bien('GET', '/savings')).ahorros[0].movimientos.find((m) => m.monto < 0);
  for (const ruta of [`/transactions/${abono._id}`, `/goals/${meta.id}`, `/recurring/${fijo._id}`, `/savings/${ahorro.id}/movimientos/${retiro.id}`, `/savings/${ahorro.id}`]) {
    const { deshacer } = await bien('DELETE', ruta);
    assert.notDeepEqual(await foto(), original, ruta);
    await bien('POST', `/undo/${deshacer}`);
    assert.deepEqual(await foto(), original, ruta);
    assert.equal((await pedir('POST', `/undo/${deshacer}`)).status, 404, 'solo una vez');
  }
});

test('deshacer un abono devuelve a la meta solo lo que se le quitó', async () => {
  const { meta } = await llenar();
  await mongoose.model('Goal').updateOne({ _id: meta.id }, { montoActual: 20 }); // el abono era de 120
  const abono = (await bien('GET', '/transactions')).transacciones.find((t) => t.meta);
  const { deshacer } = await bien('DELETE', `/transactions/${abono._id}`);
  assert.equal((await bien('GET', '/goals'))[0].montoActual, 0);
  await bien('POST', `/undo/${deshacer}`);
  assert.equal((await bien('GET', '/goals'))[0].montoActual, 20);
});

test('nadie puede deshacer lo de otra persona, ni recuperar un retiro que ya no alcanza', async () => {
  const { ahorro } = await llenar();
  const { _id } = (await bien('GET', '/transactions')).transacciones[0];
  const { deshacer } = await bien('DELETE', `/transactions/${_id}`);
  const { token: otra } = await api.crearUsuario();
  assert.equal((await pedir('POST', `/undo/${deshacer}`, undefined, otra)).status, 404);
  await bien('POST', `/undo/${deshacer}`);

  const retiro = (await bien('GET', '/savings')).ahorros[0].movimientos.find((m) => m.monto < 0);
  const borrado = await bien('DELETE', `/savings/${ahorro.id}/movimientos/${retiro.id}`);
  await bien('POST', `/savings/${ahorro.id}/movimientos`, { tipo: 'quitar', monto: 1000 });
  const r = await pedir('POST', `/undo/${borrado.deshacer}`);
  assert.equal(r.status, 400);
  assert.match(r.data.message, /No alcanza/);
});

test('las categorías propias se usan, cambian de nombre y se eliminan sin perder movimientos', async () => {
  const { user } = await bien('POST', '/categories', { tipo: 'egreso', nombre: '  Mascotas ' });
  assert.deepEqual(user.propias, { egreso: ['Mascotas'], ingreso: [] });
  assert.equal(user.categorias.egreso.at(-1), 'Otros');
  for (const nombre of ['mascotas', 'Alimentacion', '', 'x'.repeat(31)]) assert.ok((await pedir('POST', '/categories', { tipo: 'egreso', nombre })).status >= 400, nombre);
  assert.equal((await pedir('POST', '/categories', { tipo: 'constructor', nombre: 'x' })).status, 400);

  await gasto({ categoria: 'Mascotas' });
  await bien('PUT', '/budgets/Mascotas', { limite: 40 });
  await bien('PUT', `/categories/egreso/${encodeURIComponent('Mascotas')}`, { nombre: 'Perro y gato' });
  const { presupuestos } = await bien('GET', '/budgets?anio=2026&mes=12');
  assert.deepEqual(presupuestos.find((p) => p.categoria === 'Perro y gato'), { categoria: 'Perro y gato', limite: 40, gastado: 50, porcentaje: 125, estado: 'superado' });
  assert.equal((await pedir('POST', '/transactions', { tipo: 'egreso', monto: 1, categoria: 'Mascotas' })).status, 400);

  const { movidos } = await bien('DELETE', `/categories/egreso/${encodeURIComponent('Perro y gato')}`);
  assert.equal(movidos, 1);
  assert.equal((await bien('GET', '/transactions')).transacciones[0].categoria, 'Otros');
  assert.equal((await pedir('DELETE', '/categories/egreso/Ocio')).status, 404, 'las de siempre no se eliminan');

  const { token: otra } = await api.crearUsuario();
  await bien('POST', '/categories', { tipo: 'egreso', nombre: 'Secreta' });
  assert.equal((await pedir('POST', '/transactions', { tipo: 'egreso', monto: 1, categoria: 'Secreta' }, otra)).status, 400);
});

test('el resumen incluye el dinero con interés sin sumarlo al balance', async () => {
  await bien('PUT', '/auth/me', { balanceActual: 100 });
  await bien('POST', '/savings', { nombre: 'Banco', tasa: 0, monto: 700 });
  const { kpis, conInteres } = await bien('GET', '/dashboard');
  assert.equal(kpis.balanceTotal, 100);
  const { desde, dolares, ...resto } = conInteres;
  assert.equal(dolares.valor, 0);
  assert.deepEqual(resto, { cantidad: 1, valor: 700, aportado: 700, ganado: 0, porDia: 0 });
});

test('un ahorro en dólares va aparte, necesita el precio del dólar y viaja en la copia', async () => {
  const enDolares = { nombre: 'Aplicación', moneda: 'USD', tasa: 0, monto: 1.000937369 };
  assert.equal((await pedir('POST', '/savings', enDolares)).status, 400, 'falta el precio');
  for (const malo of [0, -1, '11', null]) assert.equal((await pedir('PUT', '/auth/me', { precioDolar: malo })).status, 400, String(malo));
  assert.equal((await bien('PUT', '/auth/me', { precioDolar: 11.9 })).user.precioDolar, 11.9);
  const ahorro = await bien('POST', '/savings', enDolares);
  await bien('POST', '/savings', { nombre: 'Banco', tasa: 0, monto: 100 });
  const { conInteres } = await bien('GET', '/dashboard');
  assert.deepEqual([conInteres.cantidad, conInteres.valor, conInteres.dolares.valor], [2, 100, 1.000937369]);

  const original = await foto();
  const copia = await bien('GET', '/backup');
  const { token: otra } = await api.crearUsuario();
  await bien('POST', '/backup', copia, otra);
  assert.deepEqual(await foto(otra), original);
  assert.equal((await bien('GET', '/auth/me', undefined, otra)).user.precioDolar, 11.9);
  delete copia.cuenta.precioDolar;
  assert.equal((await pedir('POST', '/backup', copia)).status, 400, 'dólares sin precio');

  assert.equal((await bien('PUT', `/savings/${ahorro.id}`, { moneda: 'principal' })).valor, 1.000937369, 'cambiar la moneda no convierte');
  assert.equal((await pedir('PUT', `/savings/${ahorro.id}`, { moneda: 'XXX' })).status, 400);
});
