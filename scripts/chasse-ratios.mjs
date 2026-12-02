/**
 * Proportions (largeur / hauteur) des tableaux de la Chasse aux Ren'Arts, pour accrocher le mur de la galerie
 * sans saut de mise en page pendant le chargement des images.
 * À relancer après l'ajout de tableaux : node scripts/chasse-ratios.mjs
 */
import fs from 'fs';
import path from 'path';
import sharp from 'sharp';

const PUBLIC = path.join(process.cwd(), 'public');
const DIRS = ['images/chasse/2024_2025', 'projets/chasse-aux-renards/edition_2025_2026/tableaux'];
const IMAGE_EXT = /\.(png|jpe?g|webp|jfif|svg)$/i;
const OUT = path.join(process.cwd(), 'lib/chasse-artwork-ratios.json');

const ratios = {};
for (const dir of DIRS) {
  const abs = path.join(PUBLIC, dir);
  if (!fs.existsSync(abs)) continue;
  for (const name of fs.readdirSync(abs).sort()) {
    if (!IMAGE_EXT.test(name)) continue;
    try {
      const { width, height } = await sharp(path.join(abs, name)).metadata();
      if (width && height) ratios[`/${dir}/${name}`] = Math.round((width / height) * 1000) / 1000;
    } catch (error) {
      console.warn(`Illisible : ${dir}/${name} (${error.message})`);
    }
  }
}

fs.writeFileSync(OUT, `${JSON.stringify(ratios, null, 2)}\n`, 'utf8');
console.log(`${Object.keys(ratios).length} proportions écrites dans ${path.relative(process.cwd(), OUT)}`);
