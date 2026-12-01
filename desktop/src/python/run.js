'use strict';
// Exécution du code de l'élève avec le Python de l'ordinateur.
//
// Même programme que le site (runner.py, copié depuis lib/python-check-runner.ts) et même rapport JSON :
// la page le lit avec parsePythonCheckResult, comme celui de Pyodide.
//
// Chaque exécution a son propre processus, jeté ensuite, dans un dossier temporaire neuf, avec un environnement
// réduit au strict nécessaire. Le code tourne malgré tout avec les droits de l'élève sur son ordinateur, comme
// dans IDLE : c'est pourquoi les épreuves surveillées ne passent jamais par ici (voir main.js).

const { spawn } = require('node:child_process');
const { randomUUID } = require('node:crypto');
const { readFileSync } = require('node:fs');
const { mkdtemp, rm } = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');

const MAX_OUTPUT = 2_000_000;
const STDERR_KEEP = 4000;
const TIMEOUTS = { execute: 10_000, check: 20_000 };

// Lit le programme envoyé sur l'entrée standard et l'exécute dans __main__.
const BOOTSTRAP = [
  'import sys, json',
  '__nsi_payload = json.loads(sys.stdin.buffer.read().decode("utf-8"))',
  'exec(compile(__nsi_payload.pop("program"), "<nsi>", "exec"))',
].join('\n');

let cachedProgram = null;

/** runner.py (copie du site) suivi de entry.py (lecture de la demande, modules, rapport). */
function loadProgram() {
  if (!cachedProgram) {
    const dir = __dirname;
    const runnerPath = path.join(dir, 'runner.py');
    let runner;
    try {
      runner = readFileSync(runnerPath, 'utf8');
    } catch {
      throw new Error('runner.py manque : lancer « npm run copy-runner » dans desktop/.');
    }
    cachedProgram = `${runner}\n${readFileSync(path.join(dir, 'entry.py'), 'utf8')}`;
  }
  return cachedProgram;
}

/** Environnement minimal : rien de l'application ni de la session de l'élève ne passe au programme. */
function childEnv(source = process.env, platform = process.platform) {
  const env = {};
  const keep = platform === 'win32'
    ? ['PATH', 'SystemRoot', 'SYSTEMROOT', 'TEMP', 'TMP', 'WINDIR']
    : ['PATH', 'TMPDIR'];
  for (const key of keep) {
    if (source[key]) env[key] = source[key];
  }
  if (platform !== 'win32') env.LANG = 'C.UTF-8';
  return env;
}

function killTree(child) {
  if (child.exitCode !== null || child.signalCode !== null) return;
  if (process.platform === 'win32' && child.pid) {
    // Emporte aussi les processus lancés par le programme de l'élève (subprocess, os.system…).
    try {
      spawn('taskkill', ['/pid', String(child.pid), '/T', '/F'], { windowsHide: true, stdio: 'ignore' }).on('error', () => {});
    } catch {}
  }
  child.kill('SIGKILL');
}

function asStringList(value, limit) {
  return Array.isArray(value) ? value.slice(0, limit).map((item) => String(item)) : [];
}

/** La demande venue de la page, réduite à ce que le runner attend. */
function sanitizePayload(raw) {
  const data = raw && typeof raw === 'object' ? raw : {};
  const text = (value, limit) => (typeof value === 'string' ? value.slice(0, limit) : '');
  const payload = {
    mode: data.mode === 'check' ? 'check' : 'execute',
    user: text(data.user, 200_000),
    tests: text(data.tests, 200_000),
    packages: asStringList(data.packages, 20).filter((name) => /^[A-Za-z0-9_.-]{1,60}$/.test(name)),
  };
  if (Array.isArray(data.inputs)) {
    payload.inputs = asStringList(data.inputs, 500).map((item) => item.slice(0, 10_000));
    payload.seed = Number.isInteger(data.seed) ? data.seed : 0;
  }
  // Fichiers de l'exercice (<Fichier>) : le runner les écrit dans le dossier temporaire, avant le programme.
  // Un nom simple seulement : rien ne sort du dossier.
  if (Array.isArray(data.files)) {
    payload.files = data.files
      .slice(0, 20)
      .filter((file) => file && typeof file.name === 'string' && /^[A-Za-z0-9_][A-Za-z0-9_.-]{0,99}$/.test(file.name) && typeof file.content === 'string')
      .map((file) => ({ name: file.name, content: file.content.slice(0, 2_000_000) }));
  }
  return payload;
}

/**
 * Lance le programme. Résultats possibles :
 * - `{ ok: true, report }` : le rapport JSON du runner, en texte, tel que Pyodide le donne ;
 * - `{ ok: false, reason: 'too-long' }` : délai dépassé, le plus souvent une boucle sans fin ;
 * - `{ ok: false, reason: 'overflow' }` : trop de texte affiché ;
 * - `{ ok: false, reason: 'missing-packages', missing }` : modules absents, la page passe à Pyodide ;
 * - `{ ok: false, reason: 'crashed', message }` : Python s'est arrêté sans rapport (os._exit, plantage) ;
 * - `{ ok: false, reason: 'unavailable', message }` : Python n'a pas pu être lancé.
 */
async function runPython(executable, rawPayload, options = {}) {
  const payload = sanitizePayload(rawPayload);
  const timeout = options.timeout ?? TIMEOUTS[payload.mode];
  const marker = `NSI_REPORT_${randomUUID()}`;
  let program;
  try {
    program = loadProgram();
  } catch (error) {
    return { ok: false, reason: 'unavailable', message: error.message };
  }
  const cwd = await mkdtemp(path.join(os.tmpdir(), 'nsi-run-'));
  try {
    return await new Promise((resolve) => {
      let child;
      try {
        // -I : mode isolé (ni PYTHONPATH, ni variables PYTHON*, ni dossier courant dans sys.path).
        // -B : pas de fichiers .pyc. -X utf8 : accents corrects dans les deux sens, sous Windows aussi.
        child = spawn(executable, ['-I', '-B', '-X', 'utf8', '-c', BOOTSTRAP], {
          cwd,
          env: childEnv(options.env ?? process.env),
          stdio: ['pipe', 'pipe', 'pipe'],
          windowsHide: true,
        });
      } catch (error) {
        resolve({ ok: false, reason: 'unavailable', message: String(error?.message || error) });
        return;
      }
      const chunks = [];
      let size = 0;
      let stderr = '';
      let settled = false;
      // Arrêt décidé ici (délai, trop de texte) : on attend la fin du processus avant de supprimer son dossier.
      let stopped = null;
      const finish = (result) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        resolve(result);
      };
      const stop = (result) => {
        if (stopped) return;
        stopped = result;
        killTree(child);
        setTimeout(() => finish(result), 3000).unref?.();
      };
      const timer = setTimeout(() => stop({ ok: false, reason: 'too-long' }), timeout);
      child.stdout.on('data', (chunk) => {
        if (stopped) return;
        size += chunk.length;
        if (size > MAX_OUTPUT) {
          stop({ ok: false, reason: 'overflow' });
          return;
        }
        chunks.push(chunk);
      });
      child.stderr.on('data', (chunk) => {
        stderr = (stderr + chunk.toString('utf8')).slice(-STDERR_KEEP);
      });
      child.on('error', (error) => finish({ ok: false, reason: 'unavailable', message: String(error?.message || error) }));
      child.stdin.on('error', () => {});
      child.on('close', () => {
        if (stopped) {
          finish(stopped);
          return;
        }
        const out = Buffer.concat(chunks).toString('utf8');
        // Sous Windows, la sortie texte de Python écrit \r\n : seul le repère sert à trouver le rapport.
        const at = out.lastIndexOf(marker);
        if (at === -1) {
          finish({ ok: false, reason: 'crashed', message: stderr.trim() });
          return;
        }
        const report = out.slice(at + marker.length).trim();
        try {
          const data = JSON.parse(report);
          if (Array.isArray(data.missingPackages)) {
            finish({ ok: false, reason: 'missing-packages', missing: data.missingPackages.map(String) });
            return;
          }
        } catch {
          finish({ ok: false, reason: 'crashed', message: stderr.trim() });
          return;
        }
        finish({ ok: true, report });
      });
      child.stdin.end(JSON.stringify({ ...payload, program, marker }));
    });
  } finally {
    await rm(cwd, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 }).catch(() => {});
  }
}

module.exports = { runPython, sanitizePayload, childEnv, TIMEOUTS, MAX_OUTPUT };
