const { test, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const { iniciar } = require('./preparar');

let api, token;
const pedir = (method, ruta, body, t = token) => api.pedir(method, ruta, { token: t, body });
const gasto = (monto, categoria, descripcion, fecha = '2026-12-10', tipo = 'egreso') =>
  pedir('POST', '/transactions', { tipo, monto, categoria, descripcion, fecha });

before(async () => { api = await iniciar(); });
after(() => api.cerrar());
beforeEach(async () => { ({ token } = await api.crearUsuario()); });

test('la búsqueda ignora tildes y mayúsculas, y los símbolos no la rompen', async () => {
  await gasto(10, 'Alimentación', 'Café con Ana');
  await gasto(20, 'Ocio', 'Cine (estreno)');
  const buscar = async (q) => (await pedir('GET', `/transactions?q=${encodeURIComponent(q)}`)).data.transacciones.map((t) => t.monto);
  assert.deepEqual(await buscar('CAFE'), [10]);
  assert.deepEqual(await buscar('café'), [10]);
  assert.deepEqual(await buscar('alimentacion'), [10]);
  assert.deepEqual(await buscar('(estreno)'), [20]);
  assert.deepEqual(await buscar('.*'), []);
});

test('exporta con el filtro puesto, sin límite de filas ni fórmulas', async () => {
  await gasto(1234.5, 'Ocio', '=1+1; "dos"');
  await gasto(5, 'Salud', 'Farmacia');
  const { status, data } = await pedir('GET', '/transactions/exportar?categoria=Ocio');
  assert.equal(status, 200);
  assert.deepEqual(data.replace('\uFEFF', '').trim().split('\r\n'), [
    'Fecha;Tipo;Categoría;Descripción;Monto',
    '2026-12-10;Gasto;"Ocio";"\'=1+1; ""dos""";1234,50',
  ]);
});

test('los presupuestos avisan al acercarse y al pasarse', async () => {
  await gasto(85, 'Ocio');
  await gasto(200, 'Salud');
  await gasto(999, 'Ocio', 'Otro mes', '2026-11-30');
  for (const [categoria, limite] of [['Ocio', 100], ['Salud', 150], ['Transporte', 50]]) {
    assert.equal((await pedir('PUT', `/budgets/${categoria}`, { limite })).status, 200);
  }
  const ver = async () => Object.fromEntries((await pedir('GET', '/budgets?anio=2026&mes=12')).data.presupuestos.map((p) => [p.categoria, p]));
  const p = await ver();
  assert.deepEqual([p.Ocio.estado, p.Ocio.porcentaje, p.Ocio.gastado], ['cerca', 85, 85]);
  assert.equal(p.Salud.estado, 'superado');
  assert.equal(p.Transporte.estado, 'bien');
  assert.equal(p.Vivienda.limite, null);
  const { avisos } = (await pedir('GET', '/dashboard?anio=2026&mes=12')).data;
  assert.deepEqual(avisos.map((a) => a.categoria), ['Salud', 'Ocio']);
  await pedir('PUT', '/budgets/Ocio', { limite: null });
  assert.equal((await ver()).Ocio.limite, null);
});

test('los presupuestos rechazan montos y categorías que no sirven, y son de cada persona', async () => {
  for (const limite of [0, -5, 'x']) assert.equal((await pedir('PUT', '/budgets/Ocio', { limite })).status, 400);
  assert.equal((await pedir('PUT', '/budgets/Salario', { limite: 5 })).status, 400);
  await pedir('PUT', '/budgets/Ocio', { limite: 70 });
  const otra = (await api.crearUsuario()).token;
  assert.ok((await pedir('GET', '/budgets', undefined, otra)).data.presupuestos.every((p) => p.limite === null));
});

test('el resumen trae los seis meses anteriores en orden, aunque estén vacíos', async () => {
  await gasto(40, 'Ocio', '', '2026-11-05');
  await gasto(700, 'Salario', '', '2027-01-01', 'ingreso');
  const { evolucion, kpis } = (await pedir('GET', '/dashboard?anio=2027&mes=1')).data;
  assert.deepEqual(evolucion.map((m) => m.periodo), ['2026-08', '2026-09', '2026-10', '2026-11', '2026-12', '2027-01']);
  assert.deepEqual(evolucion[3], { periodo: '2026-11', ingresos: 0, gastos: 40 });
  assert.equal(kpis.ingresosMes, 700);
  assert.equal((await pedir('GET', '/dashboard?anio=2027&mes=99')).status, 200);
});
