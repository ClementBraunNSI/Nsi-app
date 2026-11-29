// Copie dans l'interface les polices et illustrations du site (public/) : la direction artistique reste la même,
// sans dépendre du réseau pour les images principales. Les badges et succès, nombreux, viennent du site en ligne.
import { cpSync, existsSync, mkdirSync, rmSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const site = path.resolve(here, '..', '..', 'public');
const out = path.resolve(here, '..', 'ui', 'public', 'site');

const COPIES = [
  'fonts/Luciole',
  'images/chapitres',
  'images/fox_head.svg',
  'images/fox_assis.svg',
  'images/fox_c.svg',
  'images/fox_act.png',
  'images/fox_bug.png',
  'images/fox_1.png',
  'images/404.png',
];

rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
for (const item of COPIES) {
  const from = path.join(site, item);
  if (!existsSync(from)) throw new Error(`absent du site : public/${item}`);
  cpSync(from, path.join(out, item), { recursive: true });
}
console.log(`${COPIES.length} éléments du site copiés dans ui/public/site`);
