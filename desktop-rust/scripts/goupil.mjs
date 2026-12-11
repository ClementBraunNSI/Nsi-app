// Lance la CLI Tauri sur Goupil (goupil/src-tauri) et non sur « La tanière du code » (src-tauri).
// Exemples : npm run goupil:dev ; npm run goupil:build -- --bundles nsis
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const env = {
  ...process.env,
  // Dossier de tauri.conf.json, puis dossier de package.json (là où tournent les commandes beforeDev/beforeBuild).
  TAURI_APP_PATH: path.join(root, 'goupil', 'src-tauri'),
  TAURI_FRONTEND_PATH: root,
};
const result = spawnSync('npx', ['tauri', ...process.argv.slice(2)], { cwd: root, env, stdio: 'inherit', shell: true });
process.exit(result.status ?? 1);
