// Jeux de tests compilés par Pyodide (comme le serveur), pour les tests Rust du bac à sable.
// Résultat : crates/nsi-core/tests/fixtures/compiled.json. À relancer si lib/python-check-runner.ts change.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const site = path.resolve(root, '..');
const require = createRequire(import.meta.url);
const { loadPyodide } = require(path.join(site, 'node_modules', 'pyodide'));

const SETS = {
  carre_ok: 'assert carre(3) == 9\nassert carre(-2) == 4, "carre(-2)"',
  carre_rate: 'assert carre(2) == 5, "carre(2)"\nassert carre(1) == 1',
  bonjour_entrees: 'ENTREES = ["Ada"]\nassert "Bonjour Ada" in SORTIE',
  illisible: 'assert (',
  secret: '# commentaire des tests\nSECRET_DES_TESTS = "ne-doit-pas-sortir"\nassert carre(3) == 9',
};

const py = await loadPyodide({ stdout: () => {}, stderr: () => {} });
py.runPython(readFileSync(path.join(root, 'python-runner', 'runner.py'), 'utf8'));
const out = {};
for (const [name, tests] of Object.entries(SETS)) {
  py.globals.set('__t', tests);
  out[name] = JSON.parse(py.runPython('json.dumps(_nsi_compiled_tests_payload(__t))'));
}
const target = path.join(root, 'crates', 'nsi-core', 'tests', 'fixtures', 'compiled.json');
mkdirSync(path.dirname(target), { recursive: true });
writeFileSync(target, `${JSON.stringify(out, null, 1)}\n`);
console.log(`${Object.keys(out).length} jeux compilés -> ${path.relative(root, target)}`);
