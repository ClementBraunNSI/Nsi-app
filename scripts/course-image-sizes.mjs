/**
 * Relève la taille des images citées dans les cours (`![…](/content/…)`) et l'écrit dans lib/course-image-sizes.json.
 * La page réserve ainsi leur place avant leur chargement. À relancer après l'ajout d'une image : node scripts/course-image-sizes.mjs
 * Une image absente du fichier s'affiche quand même, le texte se décale seulement à son arrivée.
 */
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const root = path.resolve(import.meta.dirname, "..");
const sources = new Set();
for (const name of fs.readdirSync(path.join(root, "content"), { recursive: true })) {
  if (!String(name).endsWith(".md")) continue;
  const text = fs.readFileSync(path.join(root, "content", String(name)), "utf8");
  for (const [, src] of text.matchAll(/!\[[^\]]*\]\((\/[^)\s]+)/g)) sources.add(src);
}

const sizes = {};
for (const src of [...sources].sort()) {
  const file = path.join(root, "public", decodeURIComponent(src));
  if (!fs.existsSync(file)) {
    console.warn(`Image introuvable : ${src}`);
    continue;
  }
  const image = sharp(file, { limitInputPixels: false });
  const { width: w, height: h } = await image.metadata();
  // Un schéma détouré a besoin d'un fond clair en thème sombre ; les dessins de /images/ sont faits pour les deux thèmes.
  const transparent = !src.startsWith("/images/") && !(await image.stats()).isOpaque;
  sizes[src] = transparent ? { w, h, transparent } : { w, h };
}

const target = path.join(root, "lib", "course-image-sizes.json");
const lines = Object.entries(sizes).map(([src, size]) => `  ${JSON.stringify(src)}: ${JSON.stringify(size)}`);
fs.writeFileSync(target, `{\n${lines.join(",\n")}\n}\n`);
console.log(`${Object.keys(sizes).length} images relevées dans ${path.relative(root, target)}`);
