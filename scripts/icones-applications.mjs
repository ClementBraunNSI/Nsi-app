/**
 * Icônes des applications de la page /applications, tirées des sources 1024 px des applications de bureau
 * (`icon-source.png` dans desktop-rust). Les quatre reçoivent le même cadre : l'arrondi de l'icône de La tanière du
 * code (le même que celle de Plume), sans la marge transparente, pour que l'icône remplisse la place prévue par la page.
 *
 * Sorties dans public/images/applications : <nom>-96.webp … <nom>-384.webp (choisies par le navigateur selon la
 * taille affichée et la densité de l'écran, voir app/applications/AppIcon.tsx) et <nom>.png en 256 px, servi aux
 * navigateurs sans WebP.
 * Usage : node scripts/icones-applications.mjs
 */
import fs from 'fs';
import path from 'path';
import sharp from 'sharp';

const ROOT = process.cwd();
const OUT = path.join(ROOT, 'public', 'images', 'applications');
const DESKTOP = path.join(ROOT, 'desktop-rust');

// `inset` : marge transparente autour du cadre dans la source (32 px sur 1024 pour La tanière et Plume).
const ICONS = {
  'taniere-du-code': { source: 'src-tauri/icon-source.png', inset: 32 },
  plume: { source: 'plume/src-tauri/icon-source.png', inset: 32 },
  pelage: { source: 'pelage/src-tauri/icon-source.png', inset: 0 },
  terrier: { source: 'terrier/src-tauri/icon-source.png', inset: 0 },
  goupil: { source: 'goupil/src-tauri/icon-source.png', inset: 12 },
};
const FRAME = { source: 'src-tauri/icon-source.png', inset: 32 };
const SIZES = [96, 128, 192, 256, 384];
const FALLBACK = 256;
const MASTER = 1024 - 2 * FRAME.inset;

// Couche alpha du cadre de référence, en MASTER × MASTER.
const frame = await sharp(path.join(DESKTOP, FRAME.source))
  .ensureAlpha()
  .extract({ left: FRAME.inset, top: FRAME.inset, width: MASTER, height: MASTER })
  .extractChannel('alpha')
  .raw()
  .toBuffer();

// Icône en size × size, détourée par le cadre commun. Un seul redimensionnement depuis la source 1024 px ; les petites
// tailles reçoivent un léger renforcement des contours, perdus quand l'image est divisée par 5 ou plus.
async function framedIcon({ source, inset }, size) {
  let image = sharp(path.join(DESKTOP, source)).ensureAlpha();
  const { width, height } = await image.metadata();
  if (inset) {
    image = image.extract({ left: inset, top: inset, width: width - 2 * inset, height: height - 2 * inset });
  }
  image = image.resize(size, size, { kernel: 'lanczos3' });
  if (size <= 192) image = image.sharpen({ sigma: 0.5 });
  const data = await image.raw().toBuffer();
  const mask = await sharp(frame, { raw: { width: MASTER, height: MASTER, channels: 1 } })
    .resize(size, size, { kernel: 'lanczos3' })
    .extractChannel(0) // sans quoi sharp rend trois canaux
    .raw()
    .toBuffer();
  for (let i = 0; i < mask.length; i++) data[i * 4 + 3] = Math.min(data[i * 4 + 3], mask[i]);
  return sharp(data, { raw: { width: size, height: size, channels: 4 } });
}

fs.mkdirSync(OUT, { recursive: true });
for (const [name, icon] of Object.entries(ICONS)) {
  const written = [];
  for (const size of SIZES) {
    const file = path.join(OUT, `${name}-${size}.webp`);
    // smartSubsample garde nets les bords des aplats de couleur (orange sur sarcelle, sur vert…).
    await (await framedIcon(icon, size))
      .webp({ quality: 90, alphaQuality: 100, smartSubsample: true, effort: 6 })
      .toFile(file);
    written.push(`${size}: ${(fs.statSync(file).size / 1024).toFixed(1)} Ko`);
  }
  const png = path.join(OUT, `${name}.png`);
  await (await framedIcon(icon, FALLBACK))
    .png({ palette: true, quality: 100, colors: 256, dither: 1, compressionLevel: 9, effort: 10 })
    .toFile(png);
  written.push(`png: ${(fs.statSync(png).size / 1024).toFixed(1)} Ko`);
  console.log(`${name} — ${written.join(', ')}`);
}
