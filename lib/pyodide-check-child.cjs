// Vérification d'un exercice Python avec Pyodide, dans un processus Node à part.
//
// Lancé par lib/run-exercise-check.ts : lit sur l'entrée standard
// { runner, user, tests, packages, files } et écrit sur la sortie standard le JSON renvoyé par _nsi_run.
// Node existe partout (Vercel compris), contrairement à python3.
//
// Le code de l'élève ne doit atteindre ni les fichiers ni les variables du serveur :
// environnement vide, `import js` pointe vers un objet vide, et les accès de Node
// au système (fs, modules natifs, système de fichiers hôte de Pyodide) sont retirés
// avant d'exécuter quoi que ce soit.
"use strict";

const os = require("node:os");
const path = require("node:path");
const { loadExercisePackagesInto } = require("./pyodide-extra-packages.cjs");

function readStdin() {
  return new Promise((resolve, reject) => {
    const chunks = [];
    process.stdin.on("data", (chunk) => chunks.push(chunk));
    process.stdin.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
    process.stdin.on("error", reject);
  });
}

function harden(pyodide) {
  for (const target of [pyodide.FS && pyodide.FS.filesystems, pyodide._module]) {
    if (!target) continue;
    for (const key of ["NODEFS", "NODERAWFS"]) {
      try {
        delete target[key];
      } catch {}
    }
  }
  for (const key of ["binding", "_linkedBinding", "dlopen", "getBuiltinModule", "mainModule", "chdir", "kill", "setuid", "setgid"]) {
    try {
      Object.defineProperty(process, key, { value: undefined, configurable: false, writable: false });
    } catch {}
  }
  process.env = {};
}

async function main() {
  const write = process.stdout.write.bind(process.stdout);
  const { loadPyodide } = require("pyodide");

  // Pyodide se charge dès le lancement : un processus lancé à l'avance attend le code de l'élève déjà prêt.
  const [payload, pyodide] = await Promise.all([
    readStdin().then((text) => JSON.parse(text)),
    loadPyodide({
      jsglobals: Object.create(null),
      packageCacheDir: path.join(os.tmpdir(), "nsi-pyodide-packages"),
      stdout: () => {},
      stderr: () => {},
    }),
  ]);

  const packages = Array.isArray(payload.packages) ? payload.packages.map(String) : [];
  if (packages.length > 0) {
    await loadExercisePackagesInto(pyodide, packages);
  }

  harden(pyodide);

  // Repère pour le serveur : à partir d'ici, le temps passé est celui du code de l'élève et des tests,
  // et non plus le chargement de Pyodide. Un délai dépassé après ce repère vient d'une boucle sans fin.
  process.stderr.write("NSI_USER_CODE_START\n");
  pyodide.globals.set("__nsi_user", String(payload.user || ""));
  pyodide.globals.set("__nsi_tests", String(payload.tests || ""));
  // Fichiers de l'exercice (<Fichier>) : écrits dans le système de fichiers en mémoire de Pyodide, avant le code.
  // Sans fichier, rien n'est appelé : un runner de confiance (runTrustedPython) ne définit pas _nsi_write_files.
  const files = Array.isArray(payload.files) ? payload.files : [];
  pyodide.globals.set("__nsi_files", JSON.stringify(files));
  pyodide.runPython(String(payload.runner || ""));
  const writeFiles = files.length > 0 ? "_nsi_write_files(json.loads(__nsi_files))\n" : "";
  // Application de bureau : le jeu de tests compilé (bytecode), sans aucun code d'élève à exécuter.
  const entry = payload.mode === "compile"
    ? "json.dumps(_nsi_compiled_tests_payload(__nsi_tests))"
    : `${writeFiles}json.dumps(_nsi_run(__nsi_user, __nsi_tests), ensure_ascii=False)`;
  const out = pyodide.runPython(entry);
  write(String(out), () => process.exit(0));
}

main().catch(() => process.exit(1));
