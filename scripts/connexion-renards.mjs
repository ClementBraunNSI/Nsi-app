// Les deux renards endormis de l'illustrateur (fox_0.png), en courbes, pour la page de connexion : les oreilles et les yeux
// sont des morceaux à part, pour bouger. Usage : node scripts/connexion-renards.mjs app/connexion/renards.ts
import fs from "node:fs";
import { findPalette, inpaint, inside, loadImage, quantize, traceRegions } from "./trace-png.mjs";

const OUT = process.argv[2];
if (!OUT) throw new Error("fichier de sortie manquant");

const round = (value) => +value.toFixed(1);

const FOX_W = 2800;
/** Repère de lecture : fox_0.png recadré à partir de (150, 1300) et réduit de 3950 à 1600 px de large. */
const view = ([x, y]) => [((x * 3950) / 1600 + 150) * (FOX_W / 4167), ((y * 3950) / 1600 + 1300) * (FOX_W / 4167)];

const orange = ([r, g, b]) => r > 200 && g < 135 && b < 90;
const dark = ([r]) => r < 60;
/** Une oreille : l'orange, le noir et le liseré brun de l'anticrénelage entre les deux. */
const ear = (c) => orange(c) || dark(c) || (c[0] < 200 && c[1] < 90);
const PARTS = [
  { name: "oreilleGauche", mask: [[525, 105], [650, 228], [640, 236], [611, 246], [560, 276], [498, 306], [490, 250]], colors: ear },
  { name: "oreilleDroite", mask: [[1019, 78], [915, 222], [965, 219], [1010, 236], [1074, 262], [1090, 190]], colors: ear },
  { name: "yeuxGauche", mask: [[545, 370], [615, 370], [615, 415], [545, 415]], colors: dark },
  { name: "yeuxGauche", mask: [[685, 425], [760, 425], [760, 460], [685, 460]], colors: dark },
  { name: "yeuxDroite", mask: [[840, 415], [912, 415], [912, 448], [840, 448]], colors: dark },
  { name: "yeuxDroite", mask: [[990, 330], [1048, 330], [1048, 386], [990, 386]], colors: dark },
];

// Ajustement de courbes de Bézier (algorithme de Schneider) sur un contour de pixels.
const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
const add = (a, b) => [a[0] + b[0], a[1] + b[1]];
const mul = (a, s) => [a[0] * s, a[1] * s];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1];
const len = (a) => Math.hypot(a[0], a[1]);
const unit = (a) => mul(a, 1 / (len(a) || 1));
const bezier = (c, t) => {
  const s = 1 - t;
  return add(add(mul(c[0], s * s * s), mul(c[1], 3 * s * s * t)), add(mul(c[2], 3 * s * t * t), mul(c[3], t * t * t)));
};

function fitOnce(points, u, t1, t2) {
  const first = points[0];
  const last = points[points.length - 1];
  let c00 = 0, c01 = 0, c11 = 0, x0 = 0, x1 = 0;
  points.forEach((point, i) => {
    const t = u[i];
    const s = 1 - t;
    const b0 = s * s * s, b1 = 3 * s * s * t, b2 = 3 * s * t * t, b3 = t * t * t;
    const a1 = mul(t1, b1);
    const a2 = mul(t2, b2);
    c00 += dot(a1, a1);
    c01 += dot(a1, a2);
    c11 += dot(a2, a2);
    const rest = sub(point, add(mul(first, b0 + b1), mul(last, b2 + b3)));
    x0 += dot(a1, rest);
    x1 += dot(a2, rest);
  });
  const det = c00 * c11 - c01 * c01;
  const chord = len(sub(last, first)) / 3;
  let alpha1 = det ? (x0 * c11 - x1 * c01) / det : chord;
  let alpha2 = det ? (c00 * x1 - c01 * x0) / det : chord;
  if (alpha1 < chord * 0.05 || alpha2 < chord * 0.05 || alpha1 > chord * 9 || alpha2 > chord * 9) alpha1 = alpha2 = chord;
  return [first, add(first, mul(t1, alpha1)), add(last, mul(t2, alpha2)), last];
}

function fitCurve(points, t1, t2, tolerance) {
  if (points.length < 3) {
    const chord = len(sub(points[points.length - 1], points[0])) / 3;
    return [[points[0], add(points[0], mul(t1, chord)), add(points[points.length - 1], mul(t2, chord)), points[points.length - 1]]];
  }
  const u = [0];
  for (let i = 1; i < points.length; i += 1) u.push(u[i - 1] + len(sub(points[i], points[i - 1])));
  const total = u[u.length - 1];
  for (let i = 0; i < u.length; i += 1) u[i] /= total;
  let curve;
  let worst = Infinity;
  let split = points.length >> 1;
  for (let pass = 0; pass < 8; pass += 1) {
    curve = fitOnce(points, u, t1, t2);
    worst = 0;
    for (let i = 1; i < points.length - 1; i += 1) {
      const distance = len(sub(bezier(curve, u[i]), points[i]));
      if (distance > worst) {
        worst = distance;
        split = i;
      }
    }
    if (worst <= tolerance) return [curve];
    if (worst > tolerance * 6) break;
    // Point le plus proche sur la courbe, par une itération de Newton.
    for (let i = 1; i < points.length - 1; i += 1) {
      const t = u[i];
      const d1 = mul(sub(bezier(curve, Math.min(1, t + 1e-3)), bezier(curve, Math.max(0, t - 1e-3))), 500);
      const step = dot(sub(bezier(curve, t), points[i]), d1) / (dot(d1, d1) || 1);
      u[i] = Math.min(1, Math.max(0, t - step));
    }
  }
  split = Math.min(points.length - 2, Math.max(1, split));
  const reach = Math.min(6, split, points.length - 1 - split);
  const tangent = unit(sub(points[split - reach], points[split + reach]));
  return [
    ...fitCurve(points.slice(0, split + 1), t1, tangent, tolerance),
    ...fitCurve(points.slice(split), mul(tangent, -1), t2, tolerance),
  ];
}

/** Contour de pixels (en escalier) → points régulièrement espacés, coins, puis droites et courbes. */
function smoothPath(contour, toOutput) {
  // Milieux des marches de l'escalier, puis un point tous les 3 px environ.
  const mids = contour.map((point, i) => mul(add(point, contour[(i + 1) % contour.length]), 0.5));
  const dense = [];
  mids.forEach((point, i) => {
    const next = mids[(i + 1) % mids.length];
    const steps = Math.max(1, Math.round(len(sub(next, point)) / 3));
    for (let k = 0; k < steps; k += 1) dense.push(add(point, mul(sub(next, point), k / steps)));
  });
  const n = dense.length;
  const at = (i) => dense[((i % n) + n) % n];
  const ARM = Math.max(3, Math.min(9, Math.floor(n / 8)));
  const bend = dense.map((point, i) => {
    const before = unit(sub(point, at(i - ARM)));
    const after = unit(sub(at(i + ARM), point));
    return Math.acos(Math.max(-1, Math.min(1, dot(before, after))));
  });
  const corners = [];
  for (let i = 0; i < n; i += 1) {
    if (bend[i] < 0.42) continue;
    let top = true;
    for (let k = -ARM; k <= ARM && top; k += 1) {
      const other = bend[(((i + k) % n) + n) % n];
      if (other > bend[i] || (other === bend[i] && k < 0)) top = false;
    }
    if (top) corners.push(i);
  }
  if (!corners.length) corners.push(0);
  // La pointe exacte d'un coin est l'intersection des deux côtés, pas le pixel arrondi.
  const tips = corners.map((i) => {
    const a = at(i - 3), b = at(i - 3 - ARM), c = at(i + 3), d = at(i + 3 + ARM);
    const r = sub(a, b), s = sub(c, d);
    const cross = r[0] * s[1] - r[1] * s[0];
    if (corners.length < 2 || Math.abs(cross) < 1e-6) return at(i);
    const w = sub(d, b);
    const t = (w[0] * s[1] - w[1] * s[0]) / cross;
    const tip = add(b, mul(r, t));
    return len(sub(tip, at(i))) < 14 ? tip : at(i);
  });
  const show = (point) => toOutput(point).map(round).join(" ");
  let path = `M${show(tips[0])}`;
  corners.forEach((from, index) => {
    const to = index + 1 < corners.length ? corners[index + 1] : corners[0] + n;
    const start = tips[index];
    const end = tips[(index + 1) % corners.length];
    const run = [start];
    for (let i = from + 3; i <= to - 3; i += 1) run.push(at(i));
    run.push(end);
    const chord = sub(end, start);
    const size = len(chord) || 1;
    const off = Math.max(...run.map((point) => Math.abs(chord[0] * (point[1] - start[1]) - chord[1] * (point[0] - start[0])) / size));
    if (corners.length > 1 && (off < 1.6 || run.length < 6)) {
      path += `L${show(end)}`;
      return;
    }
    const reach = Math.min(5, run.length - 1);
    const curves = fitCurve(run, unit(sub(run[reach], run[0])), unit(sub(run[run.length - 1 - reach], run[run.length - 1])), 1.5);
    for (const [, b, c, d] of curves) path += `C${show(b)} ${show(c)} ${show(d)}`;
  });
  return `${path}Z`;
}

const image = await loadImage("public/images/fox_0.png", FOX_W);
const { W, H } = image;
const palette = findPalette(image);
const labels = quantize(image, palette);
// La tache crème et l'ombre du dessin d'origine ne servent pas ici : le décor de la tanière les remplace.
// L'ombre a le gris du dessous de la queue de droite, seul gris à garder à cette hauteur.
const TAIL_UNDER = [[1130, 543], [1207, 549], [1270, 540], [1345, 519], [1404, 546], [1381, 575], [1207, 575]].map(view);
const shadowTop = view([0, 536])[1];
for (let i = 0; i < W * H; i += 1) {
  if (labels[i] < 0) continue;
  const [r, g, b] = palette[labels[i]];
  const cream = r > 245 && g > 225 && b < 200;
  const grey = Math.abs(r - g) < 12 && r > 190 && r < 235;
  const y = Math.floor(i / W);
  if (cream || (grey && y > shadowTop && !inside([(i % W) + 0.5, y + 0.5], TAIL_UNDER))) labels[i] = -1;
}
// Bord extérieur des oreilles : l'anticrénelage entre l'orange et la tache crème a la teinte ambre du front.
const amber = palette.findIndex(([r, g, b]) => r > 220 && g > 135 && g < 170 && b < 90);
const plain = palette.findIndex(orange);
const EDGES = [[[480, 100], [600, 100], [600, 306], [480, 306]], [[1000, 70], [1100, 70], [1100, 268], [1000, 268]]].map((mask) => mask.map(view));
for (const mask of EDGES) {
  for (let y = Math.floor(mask[0][1]); y <= mask[2][1]; y += 1) {
    for (let x = Math.floor(mask[0][0]); x <= mask[1][0]; x += 1) if (labels[y * W + x] === amber) labels[y * W + x] = plain;
  }
}
const owner = new Int8Array(W * H).fill(-1);
PARTS.forEach((part, index) => {
  const mask = part.mask.map(view);
  const xs = mask.map(([x]) => x);
  const ys = mask.map(([, y]) => y);
  for (let y = Math.floor(Math.min(...ys)); y <= Math.max(...ys); y += 1) {
    for (let x = Math.floor(Math.min(...xs)); x <= Math.max(...xs); x += 1) {
      const i = y * W + x;
      if (labels[i] >= 0 && part.colors(palette[labels[i]]) && inside([x + 0.5, y + 0.5], mask)) owner[i] = index;
    }
  }
});

/** Repère du dessin : 640 de large, le sol à y = 0, le milieu à x = 0. */
const FOXES = { width: 640, left: -320, bottom: 0 };
const LEFT = view([62, 0])[0];
const RIGHT = view([1525, 0])[0];
const FLOOR = view([0, 574])[1];
const scale = FOXES.width / (RIGHT - LEFT);
const toScene = ([x, y]) => [(x - LEFT) * scale + FOXES.left, (y - FLOOR) * scale + FOXES.bottom];

const names = ["orange", "creme", "gris", "clair", "rouille", "ambre", "nuit", "noir"];
const nameOf = (color) => {
  const known = { orange: [228, 117, 42], creme: [255, 234, 182], gris: [217, 213, 201], clair: [250, 247, 226], rouille: [178, 68, 41], ambre: [237, 150, 58], nuit: [39, 29, 29], noir: [0, 0, 0] };
  return names.reduce((best, name) => (len(sub(known[name].slice(0, 2), color.slice(0, 2))) + Math.abs(known[name][2] - color[2]) < len(sub(known[best].slice(0, 2), color.slice(0, 2))) + Math.abs(known[best][2] - color[2]) ? name : best));
};
const trace = (source, keep, minArea) =>
  traceRegions(source, W, H, { minArea, epsilon: 0.01, keep }).map((region) => ({ c: nameOf(palette[region.color]), d: smoothPath(region.points, toScene) }));

// Derrière les yeux et les oreilles qui bougent : la couleur voisine, sans trou.
const body = trace(inpaint(labels, W, H, (i) => owner[i] !== -1), undefined, 700);
const part = (name) => {
  const ids = PARTS.flatMap((item, index) => (item.name === name ? [index] : []));
  return trace(labels, (i) => ids.includes(owner[i]), 120);
};

const drawing = {
  corps: body,
  oreilleGauche: part("oreilleGauche"),
  oreilleDroite: part("oreilleDroite"),
  yeuxGauche: part("yeuxGauche"),
  yeuxDroite: part("yeuxDroite"),
};
/** Repères utiles pour placer les pivots et les yeux ouverts. */
const spot = (x, y) => toScene(view([x, y])).map(round);
console.log("pivots", { oreilleGauche: spot(560, 275), oreilleDroite: spot(1012, 240), yeux: [spot(582, 393), spot(722, 443), spot(876, 433), spot(1018, 360)], echelle: (scale * FOX_W * 3950) / (4167 * 1600) });

const text = `// Fichier produit par scripts/connexion-renards.mjs : ne pas le modifier à la main.
export type Aplat = { c: ${names.map((name) => `"${name}"`).join(" | ")}; d: string };

export const RENARDS: {
  corps: Aplat[];
  oreilleGauche: Aplat[];
  oreilleDroite: Aplat[];
  yeuxGauche: Aplat[];
  yeuxDroite: Aplat[];
} = ${JSON.stringify(drawing, null, 1)};
`;
fs.writeFileSync(OUT, text);
console.log(OUT, `${(text.length / 1024).toFixed(1)} Ko`);
