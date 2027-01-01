// Arma una carpeta lista para usar en el sistema donde se ejecuta, con Node.js incluido.
// Uso: npm run paquete. El resultado queda en paquete/
const { spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const SISTEMA = { win32: 'windows', darwin: 'macos', linux: 'linux' }[process.platform];
const RECUPERAR = 'Recuperar clave';
const WINDOWS = SISTEMA === 'windows';
const salida = path.join(__dirname, 'paquete');
const carpeta = path.join(salida, 'FinanzaPro');
const programa = path.join(carpeta, 'programa');

function ejecutar(comando, cwd, env) {
  const r = spawnSync(comando, { cwd, shell: true, stdio: 'inherit', env: { ...process.env, ...env } });
  if (r.status !== 0) throw new Error(`Falló: ${comando}`);
}

const copiar = (origen, destino, filter) => fs.cpSync(path.join(__dirname, origen), path.join(programa, destino ?? origen), { recursive: true, filter });

// En Windows los .bat necesitan finales de línea propios
const escribir = (nombre, lineas) =>
  fs.writeFileSync(path.join(carpeta, nombre), lineas.join(WINDOWS ? '\r\n' : '\n') + (WINDOWS ? '\r\n' : '\n'), { mode: 0o755 });

function copiarNode() {
  const origen = fs.realpathSync(process.execPath);
  fs.copyFileSync(origen, path.join(programa, WINDOWS ? 'node.exe' : 'node'));
  const licencia = ['LICENSE', '../LICENSE'].map((f) => path.resolve(path.dirname(origen), f)).find(fs.existsSync);
  if (!licencia) throw new Error('No se encontró la licencia de Node.js. Usa la versión de https://nodejs.org');
  fs.copyFileSync(licencia, path.join(programa, 'LICENCIA-NODE.txt'));
}

function lanzadores() {
  if (WINDOWS) {
    const correr = (args) => ['@echo off', 'title FinanzaPro', `"%~dp0programa\\node.exe" "%~dp0programa\\iniciar.js" ${args}`];
    escribir('FinanzaPro.bat', correr('%*'));
    escribir('Crear acceso directo.bat', correr('acceso'));
    escribir(`${RECUPERAR}.bat`, correr('clave'));
    return;
  }
  const correr = (args) => ['#!/bin/sh', 'cd "$(dirname "$0")/programa" || exit 1', `exec ./node iniciar.js ${args}`];
  escribir(SISTEMA === 'macos' ? 'FinanzaPro.command' : 'finanzapro.sh', correr('"$@"'));
  escribir(SISTEMA === 'macos' ? `${RECUPERAR}.command` : 'recuperar-clave.sh', correr('clave'));
  if (SISTEMA === 'linux') escribir('crear-acceso-directo.sh', correr('acceso'));
}

function comprimir() {
  const nombre = `FinanzaPro-${SISTEMA}-${process.arch}.${SISTEMA === 'linux' ? 'tar.gz' : 'zip'}`;
  const comando = {
    windows: `"${process.env.SystemRoot}\\System32\\tar.exe" -a -cf ${nombre} FinanzaPro`,
    macos: `zip -qry ${nombre} FinanzaPro`,
    linux: `tar -czf ${nombre} FinanzaPro`,
  }[SISTEMA];
  ejecutar(comando, salida);
  return path.join(salida, nombre);
}

fs.rmSync(salida, { recursive: true, force: true });
fs.mkdirSync(programa, { recursive: true });

copiar('iniciar.js');
copiar('iconos');
copiar('LICENSE');
const sobra = [path.join(__dirname, 'backend/node_modules'), path.join(__dirname, 'backend/pruebas'), path.join(__dirname, 'backend/.env')];
copiar('backend', undefined, (ruta) => !sobra.includes(ruta));
ejecutar('npm ci --no-audit --no-fund', path.join(programa, 'backend'), { MONGOMS_DISABLE_POSTINSTALL: '1' });

const web = path.join(__dirname, 'frontend');
if (!fs.existsSync(path.join(web, 'node_modules'))) ejecutar('npm ci --no-audit --no-fund', web);
ejecutar(`npm run build -- --outDir "${path.join(programa, 'frontend/dist')}"`, web, { VITE_API_URL: '/api', VITE_RECUPERAR: SISTEMA === 'linux' ? 'recuperar-clave.sh' : RECUPERAR });

copiarNode();
// Con este archivo, iniciar.js sabe que no tiene que instalar nada
fs.writeFileSync(path.join(programa, 'paquete.json'), JSON.stringify({ version: require('./package.json').version }));
lanzadores();
console.log(`\nListo: ${comprimir()}`);
