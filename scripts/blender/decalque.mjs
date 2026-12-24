/*
 * Décalque les planches d'objets de saison (dessinées avec Higgsfield, trois par trois sur fond magenta) en aplats de couleur,
 * que decors_accueil.py articule ensuite dans Blender. Usage, depuis la racine du site :
 *   node scripts/blender/decalque.mjs [dossier des planches]
 * Écrit scripts/blender/decalques.json : pour chaque objet, ses polygones dans un carré de 400 unités, du fond vers l'avant.
 */
import { createRequire } from "node:module";
import { homedir } from "node:os";
import { join } from "node:path";
import { existsSync, writeFileSync } from "node:fs";
import { findPalette, inside, inpaint, quantize, traceRegions } from "../trace-png.mjs";

const sharp = createRequire(import.meta.url)("sharp");
const dossier = process.argv[2] ?? join(homedir(), "Desktop", "renard-blender", "planches");
const PLANCHES = {
  "planche-1.png": ["renne", "traineau", "chauve_souris", "citrouille", "bonhomme", "avion", "hirondelle", "papillon", "poisson"],
  "planche-2.png": ["fleurs", "ballon", "cartable", "diplome", "toque", "erable", "flocon", "bouleau", "chene"],
  "planche-3.png": ["bonnet_noel", "sorcier", "fete", "laine", "echarpe_rouge", "echarpe_verte", "lunettes", "crayon", "poisson_scotch"],
  "planche-4.png": ["gateau", "ballon_fete"],
};
const COTE = 683;

/** Contour d'une zone de fond enfermée, relié au contour extérieur par une fente : le polygone garde son trou. */
function percer(contour, trou) {
  let [i, j, pres] = [0, 0, Infinity];
  contour.forEach(([x, y], a) => trou.forEach(([u, v], b) => {
    const d = (x - u) ** 2 + (y - v) ** 2;
    if (d < pres) [i, j, pres] = [a, b, d];
  }));
  const tour = [...trou.slice(j), ...trou.slice(0, j), trou[j]].reverse();
  return [...contour.slice(0, i + 1), ...tour, ...contour.slice(i)];
}

async function decalquer(fichier, colonne, ligne) {
  const { data, info } = await sharp(fichier).extract({ left: Math.min(colonne * COTE, 2048 - COTE), top: Math.min(ligne * COTE, 2048 - COTE), width: COTE, height: COTE }).median(5).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const [W, H] = [info.width, info.height];
  const fond = new Uint8Array(W * H);
  for (let i = 0; i < W * H; i += 1) {
    const [r, g, b] = [data[i * 4], data[i * 4 + 1], data[i * 4 + 2]];
    // Magenta, ou bord fondu dans le magenta : nettement moins de vert que de rouge et de bleu.
    fond[i] = Math.min(r, b) - g > 95 && Math.abs(r - b) < 110 ? 1 : 0;
  }
  // Le liseré rose autour du dessin part avec le fond.
  for (let passe = 0; passe < 2; passe += 1) {
    const avant = fond.slice();
    for (let y = 1; y < H - 1; y += 1) for (let x = 1; x < W - 1; x += 1) {
      const i = y * W + x;
      if (avant[i - 1] || avant[i + 1] || avant[i - W] || avant[i + W]) fond[i] = 1;
    }
  }
  for (let i = 0; i < W * H; i += 1) data[i * 4 + 3] = fond[i] ? 0 : 255;
  const image = { data, W, H };
  const palette = findPalette(image, { minShare: 0.0022, mergeDistance: 17 });
  let labels = quantize(image, palette);
  // Miettes : trop petites pour une facette, elles prennent la couleur voisine.
  const grandes = new Set();
  const zones = traceRegions(labels, W, H, { minArea: 90, epsilon: 0.5 });
  zones.forEach((z) => grandes.add(z.id));
  const garde = new Uint8Array(W * H);
  for (const z of zones) {
    const pile = [z.start];
    garde[z.start] = 1;
    while (pile.length) {
      const i = pile.pop();
      for (const j of [i - 1, i + 1, i - W, i + W]) if (j >= 0 && j < W * H && !garde[j] && labels[j] === z.color) { garde[j] = 1; pile.push(j); }
    }
  }
  const pleines = inpaint(labels, W, H, (i) => labels[i] >= 0 && !garde[i]);
  labels = labels.map((l, i) => (l < 0 ? -1 : pleines[i] < 0 ? l : pleines[i]));
  const formes = traceRegions(labels, W, H, { minArea: 60, epsilon: 1.15 });
  const trous = traceRegions(labels.map((l) => (l < 0 ? 0 : -1)), W, H, { minArea: 40, epsilon: 1.15 }).slice(1);
  const k = 400 / COTE;
  return formes.map((f) => {
    let points = f.points;
    for (const t of trous) {
      const [x, y] = [(t.start % W) + 0.5, Math.floor(t.start / W) + 0.5];
      if (inside([x, y], f.points)) points = percer(points, t.points);
    }
    return [`#${palette[f.color].map((v) => v.toString(16).padStart(2, "0")).join("")}`, points.flatMap(([x, y]) => [+(x * k).toFixed(1), +(y * k).toFixed(1)])];
  });
}

const sortie = {};
for (const [planche, noms] of Object.entries(PLANCHES)) {
  const fichier = join(dossier, planche);
  if (!existsSync(fichier)) continue;
  await Promise.all(noms.map(async (nom, i) => { sortie[nom] = await decalquer(fichier, i % 3, Math.floor(i / 3)); }));
}
writeFileSync(new URL("decalques.json", import.meta.url), `{\n${Object.keys(sortie).sort().map((n) => `"${n}":${JSON.stringify(sortie[n])}`).join(",\n")}\n}\n`);
console.log(Object.entries(sortie).map(([n, f]) => `${n} ${f.length}`).join(", "));
