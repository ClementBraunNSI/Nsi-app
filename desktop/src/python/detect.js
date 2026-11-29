'use strict';
// Recherche d'un interpréteur Python 3.9 ou plus récent sur l'ordinateur.

const { spawn } = require('node:child_process');

const MIN_VERSION = [3, 9];
const PROBE_TIMEOUT = 5000;

// Affiche le vrai chemin de l'interpréteur : l'application lance ensuite ce fichier directement,
// sans passer par le lanceur `py` de Windows (un processus de moins à arrêter en cas de boucle sans fin).
const PROBE = 'import sys, json; print(json.dumps({"exe": sys.executable, "version": list(sys.version_info[:3])}))';

/** Candidats dans l'ordre : le chemin choisi dans les réglages, puis les commandes habituelles du système. */
function candidates(platform = process.platform, configured = null) {
  const list = [];
  if (configured) list.push({ command: configured, args: [] });
  if (platform === 'win32') {
    list.push({ command: 'py', args: ['-3'] }, { command: 'python', args: [] }, { command: 'python3', args: [] });
  } else {
    list.push({ command: 'python3', args: [] }, { command: 'python', args: [] });
  }
  return list;
}

function versionOk(version) {
  const [major, minor] = version;
  return major > MIN_VERSION[0] || (major === MIN_VERSION[0] && minor >= MIN_VERSION[1]);
}

/**
 * Lance une commande avec PROBE. Résout `{ executable, version }`, ou `null` si la commande n'existe pas,
 * ne répond pas, ou n'est pas un Python assez récent. Sous Windows, l'alias du Microsoft Store
 * (WindowsApps\python.exe sans Python installé) ouvre le Store au lieu d'afficher la version : il échoue ici.
 */
function probe({ command, args }, timeout = PROBE_TIMEOUT) {
  return new Promise((resolve) => {
    let child;
    try {
      child = spawn(command, [...args, '-I', '-c', PROBE], {
        windowsHide: true,
        stdio: ['ignore', 'pipe', 'ignore'],
      });
    } catch {
      resolve(null);
      return;
    }
    let out = '';
    let done = false;
    const finish = (value) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      resolve(value);
    };
    const timer = setTimeout(() => {
      child.kill();
      finish(null);
    }, timeout);
    child.stdout.on('data', (chunk) => {
      out += chunk.toString('utf8');
      if (out.length > 10_000) child.kill();
    });
    child.on('error', () => finish(null));
    child.on('close', (code) => {
      if (code !== 0) return finish(null);
      try {
        const data = JSON.parse(out.trim().split(/\r?\n/).pop());
        const version = Array.isArray(data.version) ? data.version.map(Number) : [];
        if (typeof data.exe !== 'string' || !data.exe || version.length < 2 || !versionOk(version)) {
          return finish(null);
        }
        finish({ executable: data.exe, version: version.join('.') });
      } catch {
        finish(null);
      }
    });
  });
}

/** Premier candidat qui répond, ou `null` : la page utilise alors Pyodide. */
async function detectPython({ configured = null, platform = process.platform, timeout } = {}) {
  for (const candidate of candidates(platform, configured)) {
    const found = await probe(candidate, timeout);
    if (found) return { ...found, configured: Boolean(configured && candidate.command === configured) };
  }
  return null;
}

module.exports = { candidates, detectPython, probe, versionOk, MIN_VERSION };
