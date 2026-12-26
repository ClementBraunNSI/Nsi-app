// Image mémoire de Pyodide pour les vérifications du serveur (lib/pyodide-load.cjs), faite avant le build et le mode dev.
// Un échec n'arrête rien : sans image, Python démarre normalement, plus lentement.
import { existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { basename, dirname, join } from "node:path";

const { SNAPSHOT_FILE, makeSnapshot } = createRequire(import.meta.url)("../lib/pyodide-load.cjs");

if (!existsSync(SNAPSHOT_FILE)) {
  try {
    const image = await makeSnapshot();
    const dossier = dirname(SNAPSHOT_FILE);
    mkdirSync(dossier, { recursive: true });
    for (const ancien of readdirSync(dossier)) if (ancien !== basename(SNAPSHOT_FILE)) rmSync(join(dossier, ancien));
    writeFileSync(SNAPSHOT_FILE, image);
    console.log(`Image de Pyodide : ${(image.length / 1e6).toFixed(0)} Mo`);
  } catch (error) {
    console.warn("Image de Pyodide non créée, démarrage normal :", error instanceof Error ? error.message : error);
  }
}
process.exit(0);
