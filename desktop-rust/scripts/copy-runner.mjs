// Copie le programme de vérification du site (lib/python-check-runner.ts) dans python-runner/runner.py.
// Le site reste la seule source : l'application exécute le même Python que Pyodide et le serveur.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const source = path.resolve(here, '..', '..', 'lib', 'python-check-runner.ts');
const target = path.resolve(here, '..', 'python-runner', 'runner.py');

const text = readFileSync(source, 'utf8');
const start = text.indexOf('String.raw`');
const end = text.lastIndexOf('`;');
if (start === -1 || end <= start) throw new Error(`PYTHON_CHECK_RUNNER introuvable dans ${source}`);
const runner = text.slice(start + 'String.raw`'.length, end);
if (runner.includes('`') || runner.includes('${')) throw new Error('Le runner contient un accent grave ou ${ : la copie ne serait pas fidèle.');

mkdirSync(path.dirname(target), { recursive: true });
writeFileSync(target, `# Fichier généré par scripts/copy-runner.mjs depuis lib/python-check-runner.ts : ne pas modifier ici.\n${runner}`, 'utf8');
console.log(`runner.py copié (${runner.length} caractères)`);
