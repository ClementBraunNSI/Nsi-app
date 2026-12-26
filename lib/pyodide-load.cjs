// Chargement de Pyodide côté serveur, commun à lib/pyodide-check-child.cjs et scripts/pyodide-snapshot.mjs.
//
// Démarrer Python coûte plus de 2 s de processeur, le code d'un élève quelques millisecondes. L'image de la mémoire,
// prise juste après ce démarrage au moment du build, est restaurée à chaque vérification : environ 0,4 s.
// Elle ne contient que Python et quelques modules standard, jamais un code d'élève ni un test.
"use strict";

const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { loadPyodide, version } = require("pyodide");

// Une image ne vaut que pour la version exacte de Pyodide qui l'a produite.
const SNAPSHOT_FILE = path.join(__dirname, "pyodide-snapshot", `${version}.bin`);

const options = () => ({
  jsglobals: Object.create(null),
  packageCacheDir: path.join(os.tmpdir(), "nsi-pyodide-packages"),
  stdout: () => {},
  stderr: () => {},
});

/** Python prêt à l'emploi ; sans image, ou si elle est refusée, il démarre normalement. */
async function loadServerPyodide() {
  let snapshot = null;
  try {
    snapshot = fs.readFileSync(SNAPSHOT_FILE);
  } catch {}
  if (snapshot) {
    try {
      const pyodide = await loadPyodide({ ...options(), _loadSnapshot: snapshot });
      // Le hasard ne doit pas repartir du même point à chaque vérification.
      pyodide.runPython("import sys\nif 'random' in sys.modules: sys.modules['random'].seed()\ndel sys");
      return pyodide;
    } catch {}
  }
  return loadPyodide(options());
}

/** Modules du programme de vérification (lib/python-check-runner.ts), chargés une fois pour toutes dans l'image. */
async function makeSnapshot() {
  const pyodide = await loadPyodide({ ...options(), _makeSnapshot: true });
  pyodide.runPython("import ast, base64, builtins, io, json, marshal, re, sys, traceback");
  return pyodide.makeMemorySnapshot();
}

module.exports = { SNAPSHOT_FILE, loadServerPyodide, makeSnapshot };
