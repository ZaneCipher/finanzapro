// Arranca FinanzaPro completo en esta computadora: instala lo necesario, prepara la base de datos
// y abre la aplicación. Uso: npm start
// Para recuperar el acceso a una cuenta: npm run clave
// Todo queda en esta computadora: los datos se guardan aquí y no se puede entrar desde otra.
const { spawn, spawnSync } = require('child_process');
const crypto = require('crypto');
const fs = require('fs');
const os = require('os');
const path = require('path');

const en = (...p) => path.join(__dirname, ...p);

// El paquete descargable ya trae todo instalado y guarda los datos en la carpeta del usuario,
// así que se puede cambiar por uno más nuevo sin perderlos. Desde el código, quedan junto al programa.
const PAQUETE = fs.existsSync(en('paquete.json'));
function carpetaDelUsuario() {
  if (process.platform === 'win32') return path.join(process.env.LOCALAPPDATA || path.join(os.homedir(), 'AppData', 'Local'), 'FinanzaPro');
  if (process.platform === 'darwin') return path.join(os.homedir(), 'Library', 'Application Support', 'FinanzaPro');
  return path.join(process.env.XDG_DATA_HOME || path.join(os.homedir(), '.local', 'share'), 'finanzapro');
}
const DATOS = path.resolve(process.env.FINANZAPRO_DATOS || (PAQUETE ? path.join(carpetaDelUsuario(), 'datos') : en('datos')));
const MONGODB_DIR = PAQUETE ? path.join(carpetaDelUsuario(), 'mongodb') : en('.mongodb');
const SERVIDOR = path.join(DATOS, 'servidor.json');
// Los datos guardados dependen de esta versión: antes de subirla hay que comprobar que los abre.
const MONGODB = '8.3.16';
const REPLICA = 'finanzapro';

const [mayor, menor] = process.versions.node.split('.').map(Number);
if (mayor < 20 || (mayor === 20 && menor < 19)) {
  console.error(`FinanzaPro necesita Node.js 20.19 o superior y tienes ${process.versions.node}. Descárgalo en https://nodejs.org`);
  process.exit(1);
}

function npm(carpeta, args, env) {
  const cli = process.env.npm_execpath || '';
  const opciones = { cwd: en(carpeta), stdio: ['ignore', 'ignore', 'inherit'], env: { ...process.env, ...env } };
  const r = cli.endsWith('npm-cli.js')
    ? spawnSync(process.execPath, [cli, ...args], opciones)
    : spawnSync(`npm ${args.join(' ')}`, { ...opciones, shell: true });
  if (r.status !== 0) throw new Error(`No se pudo completar "npm ${args.join(' ')}" en ${carpeta}. Revisa tu conexión a internet.`);
}

// Huella del contenido, para repetir un paso solo cuando cambian los archivos de los que depende
function huella(rutas) {
  const hash = crypto.createHash('sha256').update(process.platform + process.arch);
  const agregar = (ruta) => {
    if (fs.statSync(ruta).isDirectory()) fs.readdirSync(ruta).sort().forEach((f) => agregar(path.join(ruta, f)));
    else hash.update(path.relative(__dirname, ruta)).update(fs.readFileSync(ruta));
  };
  rutas.forEach(agregar);
  return hash.digest('hex');
}

function siCambio(marca, rutas, aviso, hacer) {
  const actual = huella(rutas);
  if (fs.existsSync(marca) && fs.readFileSync(marca, 'utf8') === actual) return;
  console.log(aviso);
  hacer();
  fs.writeFileSync(marca, actual);
}

function prepararPrograma() {
  if (PAQUETE) return;
  const instalar = ['ci', '--no-audit', '--no-fund', '--loglevel=error'];
  siCambio(en('backend/node_modules/.finanzapro'), [en('backend/package-lock.json')], 'Instalando el servidor…', () =>
    npm('backend', instalar, { MONGOMS_DISABLE_POSTINSTALL: '1' }));

  siCambio(en('frontend/node_modules/.finanzapro'), [en('frontend/package-lock.json')], 'Instalando la interfaz…', () =>
    npm('frontend', [...instalar, '--omit=dev']));

  const web = ['src', 'index.html', 'package-lock.json', 'vite.config.js', 'tailwind.config.js', 'postcss.config.js'];
  siCambio(en('frontend/dist/.finanzapro'), web.map((f) => en('frontend', f)), 'Preparando la interfaz…', () =>
    npm('frontend', ['run', 'build'], { VITE_API_URL: '/api' }));
}

// La clave que firma las sesiones se crea una vez y se queda en esta computadora
function claveLocal() {
  const archivo = path.join(DATOS, 'clave.txt');
  if (!fs.existsSync(archivo)) fs.writeFileSync(archivo, crypto.randomBytes(48).toString('hex'), { mode: 0o600 });
  return fs.readFileSync(archivo, 'utf8').trim();
}

// MongoDB exige un "replica set" para guardar un abono y su meta a la vez, aunque haya un solo servidor.
// El puerto cambia en cada arranque, así que también hay que actualizar la dirección guardada.
async function configurarReplica(uri, host) {
  const { MongoClient } = require('./backend/node_modules/mongodb');
  const cliente = await MongoClient.connect(uri, { directConnection: true, serverSelectionTimeoutMS: 5000 });
  try {
    const admin = cliente.db('admin');
    const anterior = await admin.command({ replSetGetConfig: 1 }).catch((err) => {
      if (err.codeName === 'NotYetInitialized') return null;
      throw err;
    });
    if (!anterior) {
      await admin.command({ replSetInitiate: { _id: REPLICA, members: [{ _id: 0, host }] } });
    } else if (anterior.config.members[0].host !== host) {
      const { config } = anterior;
      config.version += 1;
      config.members[0].host = host;
      await admin.command({ replSetReconfig: config, force: true });
    }
    return (await admin.command({ hello: 1 })).isWritablePrimary;
  } finally {
    await cliente.close();
  }
}

// Al cambiar de dirección MongoDB corta las conexiones abiertas: se vuelve a intentar hasta que esté listo
async function activarReplica(uri, host) {
  const limite = Date.now() + 60000;
  let ultimo;
  while (Date.now() < limite) {
    try {
      if (await configurarReplica(uri, host)) return;
    } catch (err) {
      ultimo = err;
    }
    await new Promise((ok) => setTimeout(ok, 200));
  }
  throw ultimo || new Error('la base de datos tardó demasiado en responder');
}

async function baseLocal() {
  const dbPath = path.join(DATOS, 'mongodb');
  fs.mkdirSync(dbPath, { recursive: true });
  const { MongoMemoryServer } = require('./backend/node_modules/mongodb-memory-server');
  console.log(fs.existsSync(MONGODB_DIR) ? 'Abriendo la base de datos…' : 'Descargando MongoDB (solo la primera vez)…');
  const mongo = await MongoMemoryServer.create({
    instance: { dbPath, storageEngine: 'wiredTiger', ip: '127.0.0.1', replSet: REPLICA },
    binary: { version: MONGODB, downloadDir: MONGODB_DIR },
  });
  const registro = [];
  mongo.instanceInfo.instance.on('instanceSTDOUT', (linea) => { registro.push(String(linea)); registro.splice(0, registro.length - 60); });
  const host = `127.0.0.1:${mongo.instanceInfo.port}`;
  try {
    await activarReplica(`mongodb://${host}`, host);
  } catch (err) {
    const archivo = path.join(DATOS, 'error-mongodb.txt');
    fs.writeFileSync(archivo, registro.join('\n'));
    throw new Error(`${err.message}. Detalles en ${archivo}`);
  }
  return {
    uri: `mongodb://${host}/finanzapro?replicaSet=${REPLICA}`,
    // doCleanup: false conserva los datos guardados
    detener: () => mongo.stop({ doCleanup: false }),
  };
}

// Solo acepta conexiones de esta computadora. Si el puerto está ocupado, prueba los siguientes.
function escuchar(app, puerto, intentos = 20) {
  return new Promise((ok, mal) => {
    const server = app.listen(puerto, '127.0.0.1');
    server.once('listening', () => ok(server));
    server.once('error', (err) =>
      err.code === 'EADDRINUSE' && intentos > 0 ? ok(escuchar(app, puerto + 1, intentos - 1)) : mal(err));
  });
}

function abrir(url) {
  if (process.env.NO_ABRIR) return;
  const [cmd, args] = { win32: ['cmd', ['/c', 'start', '""', url]], darwin: ['open', [url]] }[process.platform] || ['xdg-open', [url]];
  spawn(cmd, args, { stdio: 'ignore', detached: true }).on('error', () => {}).unref();
}

async function yaAbierto() {
  try {
    const { url } = JSON.parse(fs.readFileSync(SERVIDOR, 'utf8'));
    const res = await fetch(`${url}/api/health`, { signal: AbortSignal.timeout(2000) });
    return (await res.json()).app === 'finanzapro' ? url : null;
  } catch {
    return null;
  }
}

// Quien tiene la carpeta ya tiene los datos, así que aquí no hace falta la contraseña anterior
async function nuevaClave() {
  const User = require('./backend/models/User');
  const rl = require('readline/promises').createInterface({ input: process.stdin, output: process.stdout });
  const email = (await rl.question('\nEmail de tu cuenta: ')).trim().toLowerCase();
  rl.close();
  const user = await User.findOne({ email });
  if (!user) return console.log('No hay ninguna cuenta con ese email en esta computadora.');
  const clave = crypto.randomBytes(9).toString('base64url');
  user.cambiarClave(clave);
  await user.save();
  console.log(`\nTu contraseña nueva es: ${clave}\nEntra con ella y cámbiala en Cuenta.`);
}

// Abierto con doble clic, la ventana se cerraría antes de poder leer el resultado
async function pausa() {
  if (!PAQUETE || !process.stdin.isTTY) return;
  const rl = require('readline/promises').createInterface({ input: process.stdin, output: process.stdout });
  await rl.question('\nPulsa Enter para cerrar.');
  rl.close();
}

// Acceso directo con icono: en el escritorio de Windows o en el menú de aplicaciones de Linux
function crearAcceso() {
  const carpeta = en('..');
  if (process.platform === 'win32') {
    const orden = `$ErrorActionPreference = 'Stop'
      $acceso = (New-Object -ComObject WScript.Shell).CreateShortcut((Join-Path ([Environment]::GetFolderPath('Desktop')) 'FinanzaPro.lnk'))
      $acceso.TargetPath = $env:FP_ABRIR; $acceso.WorkingDirectory = $env:FP_CARPETA; $acceso.IconLocation = $env:FP_ICONO; $acceso.Save()`;
    const env = { ...process.env, FP_ABRIR: path.join(carpeta, 'FinanzaPro.bat'), FP_CARPETA: carpeta, FP_ICONO: en('iconos', 'finanzapro.ico') };
    const r = spawnSync('powershell', ['-NoProfile', '-Command', orden], { env, stdio: ['ignore', 'ignore', 'inherit'] });
    if (r.status !== 0) throw new Error('Windows no dejó crear el acceso directo');
    return console.log('Listo: FinanzaPro está en tu escritorio.');
  }
  const menu = path.join(process.env.XDG_DATA_HOME || path.join(os.homedir(), '.local', 'share'), 'applications');
  // Reglas de los archivos .desktop: primero las comillas del comando, después las del texto
  const comando = path.join(carpeta, 'finanzapro.sh').replace(/["`$\\]/g, '\\$&').replace(/%/g, '%%').replace(/\\/g, '\\\\');
  fs.mkdirSync(menu, { recursive: true });
  fs.writeFileSync(path.join(menu, 'finanzapro.desktop'), ['[Desktop Entry]', 'Type=Application', 'Name=FinanzaPro', 'Comment=Finanzas personales y metas de ahorro',
    `Exec="${comando}"`, `Icon=${en('iconos', 'finanzapro.png').replace(/\\/g, '\\\\')}`, 'Terminal=true', 'Categories=Office;Finance;', ''].join('\n'));
  console.log('Listo: FinanzaPro está en tu menú de aplicaciones.');
}

async function main() {
  if (process.argv[2] === 'acceso' && PAQUETE && process.platform !== 'darwin') {
    crearAcceso();
    return pausa();
  }
  const recuperar = process.argv[2] === 'clave';
  fs.mkdirSync(DATOS, { recursive: true });
  const abierto = await yaAbierto();
  if (abierto && recuperar) throw new Error('la aplicación está abierta. Ciérrala con Ctrl+C y vuelve a intentarlo');
  if (abierto) {
    console.log(`FinanzaPro ya está abierto en ${abierto}`);
    return abrir(abierto);
  }

  prepararPrograma();
  const mongo = await baseLocal();
  process.env.MONGO_URI = mongo.uri;
  process.env.JWT_SECRET = claveLocal();
  // En tu propia computadora no hace falta volver a entrar cada semana
  process.env.JWT_EXPIRES_IN ||= '365d';
  process.env.WEB_DIR = en('frontend/dist');

  const mongoose = require('./backend/node_modules/mongoose');
  await require('./backend/config/db')();
  if (recuperar) {
    await nuevaClave();
    await pausa();
    await mongoose.disconnect();
    await mongo.detener();
    process.exit(0);
  }

  const server = await escuchar(require('./backend/app'), Number(process.env.PORT) || 3000);
  const url = `http://localhost:${server.address().port}`;
  fs.writeFileSync(SERVIDOR, JSON.stringify({ url }));

  let cerrando = false;
  const cerrar = async () => {
    if (cerrando) return;
    cerrando = true;
    console.log('\nCerrando…');
    fs.rmSync(SERVIDOR, { force: true });
    server.close();
    server.closeAllConnections();
    await mongoose.disconnect().catch(() => {});
    await mongo.detener().catch(() => {});
    process.exit(0);
  };
  ['SIGINT', 'SIGTERM', 'SIGHUP'].forEach((s) => process.on(s, cerrar));

  console.log(`\nFinanzaPro está listo en ${url}`);
  console.log(`Tus datos se guardan solo en esta computadora: ${DATOS}`);
  console.log('Para cerrarlo, pulsa Ctrl+C.');
  abrir(url);
}

main().catch(async (err) => {
  console.error(`\nNo se pudo iniciar FinanzaPro: ${err.message}`);
  await pausa();
  process.exit(1);
});
