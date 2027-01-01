// Comprueba el arranque completo como lo haría una persona: abre la app, crea una cuenta, la cierra,
// la vuelve a abrir y revisa que sus datos sigan ahí. Usa una carpeta temporal, no la de datos reales.
// Uso: node pruebas/arranque.js [archivo que se abre con doble clic]
const assert = require('node:assert/strict');
const { spawn, spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const datos = fs.mkdtempSync(path.join(os.tmpdir(), 'finanzapro con espacios-'));
const WINDOWS = process.platform === 'win32';
const lanzador = process.argv[2] && path.resolve(process.argv[2]);
const paquete = Boolean(lanzador) && !lanzador.endsWith('iniciar.bat');
const env = { ...process.env, NO_ABRIR: '1', PORT: '3900' };
if (paquete) {
  // Como en una computadora sin Node.js, y con la carpeta del usuario en un lugar temporal
  for (const k of Object.keys(env)) if (k.toUpperCase() === 'PATH') delete env[k];
  env.PATH = WINDOWS ? `${process.env.SystemRoot}\\System32` : '/usr/bin:/bin';
  Object.assign(env, { HOME: datos, LOCALAPPDATA: datos, XDG_DATA_HOME: path.join(datos, 'share') });
} else env.FINANZAPRO_DATOS = datos;
const esperar = (ms) => new Promise((ok) => setTimeout(ok, ms));
let proceso;

async function abrir() {
  const opciones = { env, stdio: ['ignore', 'pipe', 'inherit'] };
  if (!lanzador) proceso = spawn(process.execPath, [path.join(__dirname, '../iniciar.js')], opciones);
  else if (WINDOWS) proceso = spawn(`"${lanzador}"`, { ...opciones, shell: true });
  else proceso = spawn(lanzador, opciones);
  let salida = '';
  return new Promise((ok, mal) => {
    proceso.stdout.on('data', (d) => {
      process.stdout.write(d);
      salida += d;
      const listo = salida.match(/listo en (\S+)/);
      if (listo) ok(listo[1]);
    });
    proceso.once('exit', (codigo) => mal(new Error(`Se cerró antes de estar listo (código ${codigo})`)));
  });
}

async function cerrar(senal = 'SIGINT') {
  const fin = new Promise((ok) => proceso.once('exit', ok));
  // El .bat abre Node.js aparte: hay que cerrar los dos
  if (WINDOWS && lanzador) spawnSync('taskkill', ['/T', '/F', '/PID', String(proceso.pid)]);
  else proceso.kill(senal);
  await fin;
  // Tras un cierre brusco (en Windows siempre lo es), MongoDB tarda un momento en soltar los archivos
  if (senal === 'SIGKILL' || process.platform === 'win32') await esperar(5000);
}

const pedir = async (url, method, ruta, { token, body } = {}) => {
  const res = await fetch(`${url}/api${ruta}`, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) },
    body: body && JSON.stringify(body),
  });
  return { status: res.status, data: await res.json() };
};

(async () => {
  let url = await abrir();
  for (const ruta of ['/', '/metas']) assert.match(await (await fetch(url + ruta)).text(), /id="root"/, ruta);
  assert.equal((await fetch(`${url}/api/no-existe`)).status, 404);

  // Desde la dirección de red de la computadora no debe responder
  const red = Object.values(os.networkInterfaces()).flat().filter((i) => i.family === 'IPv4' && !i.internal);
  for (const { address } of red) {
    await assert.rejects(fetch(url.replace('localhost', address), { signal: AbortSignal.timeout(3000) }), `responde en ${address}`);
  }

  const { data: { token } } = await pedir(url, 'POST', '/auth/register', { body: { nombre: 'Ana', email: 'ana@ejemplo.test', password: 'clave-de-prueba' } });
  const meta = (await pedir(url, 'POST', '/goals', { token, body: { titulo: 'Viaje', montoObjetivo: 500, fechaLimite: '2030-01-01' } })).data;
  await pedir(url, 'POST', `/goals/${meta.id}/contribute`, { token, body: { monto: 120, registrarMovimiento: true } });

  // Cierre normal y cierre brusco, como un apagón
  for (const senal of ['SIGINT', 'SIGKILL']) {
    await cerrar(senal);
    url = await abrir();
    const metas = await pedir(url, 'GET', '/goals', { token });
    assert.equal(metas.status, 200, 'la sesión sigue activa');
    assert.equal(metas.data[0].montoActual, 120, 'los datos siguen guardados');
  }
  await cerrar();
  console.log('\n✔ Abre, guarda y conserva los datos');
})()
  .catch((err) => {
    console.error(err);
    const registro = path.join(datos, 'error-mongodb.txt');
    if (fs.existsSync(registro)) console.error(fs.readFileSync(registro, 'utf8'));
    proceso?.kill();
    process.exitCode = 1;
  })
  .finally(() => { fs.rmSync(datos, { recursive: true, force: true, maxRetries: 10, retryDelay: 500 }); });
