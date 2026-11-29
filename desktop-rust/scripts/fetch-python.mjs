// Prépare le Python de l'application : CPython 3.12 compilé pour WebAssembly (WASI).
//
// Source : version publiée par Brett Cannon (développeur de CPython) à partir des sources officielles,
// https://github.com/brettcannon/cpython-wasi-build. L'archive est vérifiée par son empreinte SHA-256
// (la même que celle enregistrée par GitHub pour cette version) avant d'être utilisée.
//
// Résultat dans src-tauri/python/ :
//   python.wasm      l'interpréteur
//   python312.zip    la bibliothèque standard, sans les modules inutiles dans le bac à sable
//
// Python 3.12 comme Pyodide 0.27 sur le serveur : le code des tests compilé par le serveur (bytecode) se charge
// tel quel dans l'application.
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { unzipSync, zipSync } from 'fflate';

export const PYTHON_VERSION = '3.12.12';
const ARCHIVE = `python-${PYTHON_VERSION}-wasi_sdk-20.zip`;
const URL_ARCHIVE = `https://github.com/brettcannon/cpython-wasi-build/releases/download/v${PYTHON_VERSION}/${ARCHIVE}`;
const SHA256 = 'e40dac3ae68c988b9dcbf2ff6a1fb1b84435aa05b20defcd155801339f35feb2';

// Modules absents du bac à sable : interface graphique, tests de CPython, installation de paquets,
// et ceux qui servent à fouiller l'interpréteur (le runner bloque aussi leur import).
const SKIP_DIRS = new Set([
  'test', 'tests', 'idlelib', 'tkinter', 'turtledemo', 'ensurepip', 'lib2to3', 'venv', 'pydoc_data',
  '__pycache__', 'lib-dynload', 'site-packages', 'config-3.12-wasm32-wasi',
]);
const SKIP_FILES = new Set(['turtle.py', 'pdb.py', 'pydoc.py', 'antigravity.py', 'this.py']);

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const cacheDir = path.join(root, '.cache');
const outDir = path.join(root, 'src-tauri', 'python');

function sha256(buffer) {
  return createHash('sha256').update(buffer).digest('hex');
}

async function archiveBytes() {
  const cached = path.join(cacheDir, ARCHIVE);
  if (existsSync(cached)) {
    const bytes = readFileSync(cached);
    if (sha256(bytes) === SHA256) return bytes;
  }
  console.log(`Téléchargement de ${URL_ARCHIVE}`);
  const response = await fetch(URL_ARCHIVE, { headers: { 'User-Agent': 'taniere-du-code-build' } });
  if (!response.ok) throw new Error(`Téléchargement impossible : HTTP ${response.status}`);
  const bytes = Buffer.from(await response.arrayBuffer());
  const digest = sha256(bytes);
  if (digest !== SHA256) throw new Error(`Empreinte inattendue pour ${ARCHIVE} : ${digest}`);
  mkdirSync(cacheDir, { recursive: true });
  writeFileSync(cached, bytes);
  return bytes;
}

function keep(relative) {
  const parts = relative.split('/');
  if (parts.some((part) => SKIP_DIRS.has(part))) return false;
  if (!relative.endsWith('.py')) return false;
  return !(parts.length === 1 && SKIP_FILES.has(parts[0]));
}

export async function preparePython({ quiet = false } = {}) {
  // python.wasm à part : seul le dossier lib/ est visible du programme, en lecture, sous le nom /lib.
  const wasmOut = path.join(outDir, 'python.wasm');
  const libDir = path.join(outDir, 'lib');
  const zipOut = path.join(libDir, 'python312.zip');
  const stamp = path.join(outDir, 'VERSION');
  if (existsSync(wasmOut) && existsSync(zipOut) && existsSync(stamp) && readFileSync(stamp, 'utf8').trim() === `${PYTHON_VERSION} ${SHA256}`) {
    if (!quiet) console.log(`Python ${PYTHON_VERSION} déjà prêt`);
    return outDir;
  }
  const files = unzipSync(new Uint8Array(await archiveBytes()));
  const stdlib = {};
  const prefix = 'lib/python3.12/';
  for (const [name, data] of Object.entries(files)) {
    if (!name.startsWith(prefix) || name.endsWith('/')) continue;
    const relative = name.slice(prefix.length);
    if (keep(relative)) stdlib[relative] = [data, { level: 0 }];
  }
  if (!files['python.wasm']) throw new Error('python.wasm absent de l\'archive');
  mkdirSync(outDir, { recursive: true });
  writeFileSync(wasmOut, files['python.wasm']);
  // Sans compression : zipimport lit les fichiers sans le module zlib, et l'installateur compresse déjà.
  mkdirSync(libDir, { recursive: true });
  writeFileSync(zipOut, zipSync(stdlib, { level: 0 }));
  // Dossier attendu par CPython au démarrage (modules natifs, aucun ici) : sans lui, un avertissement s'affiche.
  const dynload = path.join(libDir, 'python3.12', 'lib-dynload');
  mkdirSync(dynload, { recursive: true });
  writeFileSync(path.join(dynload, 'LISEZMOI.txt'), 'Vide : CPython WebAssembly n\'a pas de module natif à charger.\n');
  writeFileSync(stamp, `${PYTHON_VERSION} ${SHA256}\n`);
  if (!quiet) console.log(`Python ${PYTHON_VERSION} prêt : ${Object.keys(stdlib).length} modules dans python312.zip`);
  return outDir;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  preparePython().catch((error) => {
    console.error(error.message);
    process.exit(1);
  });
}
