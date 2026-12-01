// Pont Python local : le Python de l'ordinateur exécute le programme du site et rend le même rapport JSON.
import { readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import os from 'node:os';
import { beforeAll, describe, expect, it } from 'vitest';
import { CHECK_TOO_LONG, parsePythonCheckResult } from '../../lib/python-check';

const require = createRequire(import.meta.url);
const { runPython, sanitizePayload, childEnv } = require('../src/python/run.js');
const { candidates, detectPython, probe, versionOk } = require('../src/python/detect.js');

let python;

beforeAll(async () => {
  const found = await detectPython({ configured: process.env.NSI_TEST_PYTHON || null });
  if (!found) throw new Error('Ces tests demandent Python 3.9 ou plus sur l\'ordinateur (ou NSI_TEST_PYTHON).');
  python = found.executable;
}, 20_000);

async function report(payload, options) {
  const result = await runPython(python, payload, options);
  expect(result.ok, JSON.stringify(result)).toBe(true);
  return parsePythonCheckResult(result.report);
}

describe('exécution', () => {
  it('rend ce que le programme affiche, accents compris', async () => {
    const next = await report({ mode: 'execute', user: 'print("Bonjour, élève")\nprint(2 + 3)', inputs: [], seed: 1 });
    expect(next.status).toBe('success');
    expect(next.prints).toBe('Bonjour, élève\n5\n');
    expect(next.tests).toEqual([]);
  });

  it('signale une erreur avec la ligne du programme de l\'élève', async () => {
    const next = await report({ mode: 'execute', user: 'x = 1\nprint(y)', inputs: [], seed: 1 });
    expect(next.status).toBe('error');
    expect(next.error).toContain('« y »');
    expect(next.error).toContain('ligne 2');
  });

  it('garde le rapport lisible quand le programme écrit directement sur la sortie standard', async () => {
    const next = await report({ mode: 'execute', user: 'import sys\nsys.__stdout__.write("bruit\\n")\nprint("ok")', inputs: [], seed: 1 });
    expect(next.prints).toBe('ok\n');
  });
});

describe('fichiers de l\'exercice', () => {
  it('écrit les fichiers avant le programme, à chaque exécution', async () => {
    const files = [{ name: 'villes.csv', content: 'nom;population\nLille;236000\n' }];
    const user = 'import csv\nwith open("villes.csv", encoding="utf-8") as f:\n    print(list(csv.DictReader(f, delimiter=";"))[0]["nom"])';
    const next = await report({ mode: 'execute', user, inputs: [], seed: 1, files });
    expect(next.status).toBe('success');
    expect(next.prints).toBe('Lille\n');
    const checked = await report({ mode: 'check', user: 'lignes = open("villes.csv", encoding="utf-8").read().splitlines()', tests: 'assert lignes[1] == "Lille;236000"', files });
    expect(checked.validated).toBe(true);
  });
});

describe('jeu de tests', () => {
  const user = 'def carre(x):\n    return x * x\n';

  it('valide quand tous les tests passent', async () => {
    const next = await report({ mode: 'check', user, tests: 'assert carre(3) == 9\nassert carre(-2) == 4' });
    expect(next.status).toBe('success');
    expect(next.validated).toBe(true);
    expect(next.tests.map((test) => test.ok)).toEqual([true, true]);
  });

  it('donne Attendu et Obtenu pour un test raté, et continue avec les suivants', async () => {
    const next = await report({ mode: 'check', user, tests: 'assert carre(2) == 5, "carre(2)"\nassert carre(1) == 1' });
    expect(next.status).toBe('failure');
    expect(next.validated).toBe(false);
    expect(next.tests[0]).toMatchObject({ ok: false, label: 'carre(2)', actual: '4', expected: '5' });
    expect(next.tests[1].ok).toBe(true);
  });

  it('passe les réponses de ENTREES à input() et lit l\'affichage dans SORTIE', async () => {
    const next = await report({
      mode: 'check',
      user: 'nom = input("Nom ? ")\nprint("Bonjour", nom)',
      tests: 'ENTREES = ["Ada"]\nassert "Bonjour Ada" in SORTIE',
    });
    expect(next.validated).toBe(true);
    expect(next.prints).toBe('Nom ? Ada\nBonjour Ada\n');
  });
});

describe('input() en exécution libre', () => {
  const user = 'import random\nn = random.randint(1, 10**9)\nnom = input("Nom ? ")\nprint(nom, n)';

  it('s\'arrête sur la question sans réponse, puis reprend avec la réponse et le même hasard', async () => {
    const first = await report({ mode: 'execute', user, inputs: [], seed: 42 });
    expect(first.needsInput).toBe(true);
    expect(first.inputPrompt).toBe('Nom ? ');

    const second = await report({ mode: 'execute', user, inputs: ['Ada'], seed: 42 });
    const third = await report({ mode: 'execute', user, inputs: ['Ada'], seed: 42 });
    expect(second.needsInput).toBeUndefined();
    expect(second.prints).toMatch(/^Nom \? Ada\nAda \d+\n$/);
    expect(third.prints).toBe(second.prints);
  });
});

describe('limites', () => {
  const tempDirs = () => readdirSync(os.tmpdir()).filter((name) => name.startsWith('nsi-run-')).length;

  it('arrête une boucle sans fin au bout du délai et supprime le dossier temporaire', async () => {
    const before = tempDirs();
    const started = Date.now();
    const result = await runPython(python, { mode: 'execute', user: 'while True:\n    pass', inputs: [], seed: 1 }, { timeout: 1500 });
    expect(result).toEqual({ ok: false, reason: 'too-long' });
    expect(Date.now() - started).toBeLessThan(6000);
    expect(tempDirs()).toBeLessThanOrEqual(before);
    // La page affiche alors le message actuel du site sur les boucles while.
    expect(CHECK_TOO_LONG).toContain('boucle');
  }, 10_000);

  it('arrête un programme qui affiche trop de texte', async () => {
    const user = 'import sys\nwhile True:\n    sys.__stdout__.write("x" * 10000)';
    const result = await runPython(python, { mode: 'execute', user, inputs: [], seed: 1 }, { timeout: 8000 });
    expect(result).toEqual({ ok: false, reason: 'overflow' });
  }, 12_000);

  it('signale un arrêt brutal sans rapport', async () => {
    const result = await runPython(python, { mode: 'execute', user: 'import os\nos._exit(3)', inputs: [], seed: 1 });
    expect(result.ok).toBe(false);
    expect(result.reason).toBe('crashed');
  });

  it('indique les modules absents, pour passer à Pyodide', async () => {
    const result = await runPython(python, { mode: 'execute', user: 'print(1)', packages: ['json', 'module_absent_nsi'], inputs: [], seed: 1 });
    expect(result).toEqual({ ok: false, reason: 'missing-packages', missing: ['module_absent_nsi'] });
  });
});

describe('isolation', () => {
  it('ne transmet aucune variable de l\'application et travaille dans un dossier temporaire', async () => {
    const env = { ...process.env, NSI_SECRET_DE_TEST: 'ne-doit-pas-passer', PYTHONSTARTUP: 'inexistant.py' };
    const user = [
      'import os, sys',
      'print(os.environ.get("NSI_SECRET_DE_TEST"))',
      'print(os.path.basename(os.getcwd()).startswith("nsi-run-"))',
      'print(os.listdir("."))',
      'print("" in sys.path)',
    ].join('\n');
    const next = await report({ mode: 'execute', user, inputs: [], seed: 1 }, { env });
    expect(next.prints).toBe('None\nTrue\n[]\nFalse\n');
  });

  it('garde seulement les variables nécessaires au démarrage de Python', () => {
    const env = childEnv({ PATH: '/bin', HOME: '/home/eleve', SUPABASE_KEY: 'x', TMPDIR: '/tmp' }, 'linux');
    expect(env).toEqual({ PATH: '/bin', TMPDIR: '/tmp', LANG: 'C.UTF-8' });
    const win = childEnv({ PATH: 'C:\\Python', SystemRoot: 'C:\\Windows', TEMP: 'C:\\T', USERPROFILE: 'C:\\Users\\e' }, 'win32');
    expect(win).toEqual({ PATH: 'C:\\Python', SystemRoot: 'C:\\Windows', TEMP: 'C:\\T' });
  });

  it('réduit la demande de la page à ce que le programme attend', () => {
    const payload = sanitizePayload({
      mode: 'autre',
      user: 42,
      tests: 'assert True',
      packages: ['pandas', '../evil', 'a b'],
      inputs: [1, 'deux'],
      seed: 1.5,
      program: 'print("remplacé")',
    });
    expect(payload).toEqual({ mode: 'execute', user: '', tests: 'assert True', packages: ['pandas'], inputs: ['1', 'deux'], seed: 0 });
  });

  it('ne garde que les fichiers au nom simple', () => {
    const payload = sanitizePayload({
      mode: 'execute',
      user: '',
      files: [
        { name: 'villes.csv', content: 'nom\nLille\n' },
        { name: '../evil.py', content: 'x' },
        { name: 'sous/dossier.csv', content: 'x' },
        { name: 'nombre.txt', content: 42 },
      ],
    });
    expect(payload.files).toEqual([{ name: 'villes.csv', content: 'nom\nLille\n' }]);
  });
});

describe('recherche de Python', () => {
  it('essaie le chemin choisi, puis les commandes du système', () => {
    expect(candidates('win32', 'C:\\Python312\\python.exe').map((c) => [c.command, ...c.args].join(' ')))
      .toEqual(['C:\\Python312\\python.exe', 'py -3', 'python', 'python3']);
    expect(candidates('darwin').map((c) => c.command)).toEqual(['python3', 'python']);
  });

  it('refuse une version trop ancienne', () => {
    expect(versionOk([3, 8, 10])).toBe(false);
    expect(versionOk([3, 9, 0])).toBe(true);
    expect(versionOk([4, 0, 0])).toBe(true);
  });

  it('ignore une commande qui n\'existe pas', async () => {
    expect(await probe({ command: 'python-introuvable-nsi', args: [] })).toBeNull();
  });

  it('trouve l\'interpréteur et son vrai chemin', async () => {
    const found = await detectPython();
    expect(found?.executable).toMatch(/python/i);
    expect(found?.version).toMatch(/^3\.\d+\.\d+$/);
  });
});
