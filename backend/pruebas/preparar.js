// Levanta la API con una base MongoDB temporal. No usa .env ni toca datos reales.
process.env.JWT_SECRET = 'secreto-solo-para-pruebas';
const mongoose = require('mongoose');
const { MongoMemoryReplSet } = require('mongodb-memory-server');
const app = require('../app');

exports.iniciar = async () => {
  const mongo = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  await mongoose.connect(mongo.getUri('pruebas'));
  await Promise.all(Object.values(mongoose.models).map((m) => m.init()));
  const server = await new Promise((ok) => { const s = app.listen(0, '127.0.0.1', () => ok(s)); });
  const base = `http://127.0.0.1:${server.address().port}/api`;

  const pedir = async (method, ruta, { token, body } = {}) => {
    const res = await fetch(base + ruta, {
      method,
      headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) },
      body: body && JSON.stringify(body),
    });
    const texto = await res.text();
    const esJson = res.headers.get('content-type')?.includes('json');
    return { status: res.status, data: esJson ? JSON.parse(texto) : texto };
  };

  let n = 0;
  const crearUsuario = async () => {
    const email = `persona${++n}@ejemplo.test`;
    const { data } = await pedir('POST', '/auth/register', { body: { nombre: 'Persona', email, password: 'clave-de-prueba' } });
    return { email, token: data.token };
  };

  const cerrar = async () => {
    await new Promise((ok) => { server.close(ok); server.closeAllConnections(); });
    await mongoose.disconnect();
    await mongo.stop();
  };
  return { pedir, crearUsuario, cerrar };
};
