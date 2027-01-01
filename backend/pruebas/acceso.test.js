const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const { iniciar } = require('./preparar');

let api;
const entrar = (email, password) => api.pedir('POST', '/auth/login', { body: { email, password } });
before(async () => { api = await iniciar(); });
after(() => api.cerrar());

test('sin sesión o con un token falso no se ven datos', async () => {
  for (const ruta of ['/auth/me', '/goals', '/transactions', '/dashboard']) {
    assert.equal((await api.pedir('GET', ruta)).status, 401, ruta);
    assert.equal((await api.pedir('GET', ruta, { token: 'falso' })).status, 401, ruta);
  }
});

test('el registro exige de 8 caracteres a 72 bytes y no repite email', async () => {
  const registrar = (email, password) => api.pedir('POST', '/auth/register', { body: { nombre: 'Ana', email, password } });
  assert.equal((await registrar('ana@ejemplo.test', '1234567')).status, 400);
  assert.equal((await registrar('ana@ejemplo.test', 'ñ'.repeat(40))).status, 400);
  const ok = await registrar('ana@ejemplo.test', '12345678');
  assert.equal(ok.status, 201);
  assert.equal(ok.data.user.password, undefined);
  assert.equal((await registrar('ANA@ejemplo.test', '12345678')).status, 409);
});

test('una cuenta antigua con contraseña de 6 caracteres sigue entrando', async () => {
  await mongoose.connection.collection('users').insertOne({ nombre: 'Antigua', email: 'antigua@ejemplo.test', password: await bcrypt.hash('123456', 4) });
  assert.equal((await entrar('antigua@ejemplo.test', '123456')).status, 200);
});

test('tras 10 fallos se bloquea esa cuenta, sin afectar a las demás', async () => {
  const una = await api.crearUsuario();
  const otra = await api.crearUsuario();
  for (let i = 0; i < 12; i++) assert.equal((await entrar(otra.email, 'clave-de-prueba')).status, 200);
  for (let i = 0; i < 10; i++) assert.equal((await entrar(una.email, 'incorrecta')).status, 401);
  const bloqueado = await entrar(una.email.toUpperCase(), 'clave-de-prueba');
  assert.equal(bloqueado.status, 429);
  assert.match(bloqueado.data.message, /Demasiados intentos/);
  assert.equal((await entrar(otra.email, 'clave-de-prueba')).status, 200);
});
