// Le renard géométrique du site (public/images/fox_2.png, dont le logo FoxHead reprend la tête), en 3D.
//
// Un modèle low-poly debout, prêt à marcher et à s'asseoir : le tronc, le cou, les pattes et la queue
// sont des « lofts » (anneaux de 5 à 7 côtés le long d'une colonne, décalés d'un demi-pas pour faire
// des facettes en triangle), la tête et les oreilles des enveloppes convexes. Chaque facette reçoit
// une couleur de la palette du dessin : orange clair et orange alternés, plastron et joues crème,
// chaussettes et creux des oreilles sombres, bout de queue blanc.
//
// Chaque partie est un nœud à part, pivot à l'articulation et rotation de repos nulle, avec les noms
// des os du renard du jeu (tete, oreille_g, queue_1, patte_av_1, patte_av_1_bas…) : le musée l'anime
// en tournant les nœuds. Le renard regarde vers +z, le sol est en y = 0, sa gauche est en +x.
//
// Usage : node scripts/fox-geometric-3d.mjs  →  public/images/renard-geometrique.glb

import fs from "node:fs";
import * as THREE from "three";
import { ConvexGeometry } from "three/examples/jsm/geometries/ConvexGeometry.js";
import { Document, NodeIO } from "@gltf-transform/core";

const OUT = "public/images/renard-geometrique.glb";

// Palette de fox_2.png et du logo, plus deux nuances pour les facettes.
const C = {
  light: "#F7A54E",
  orange: "#F08D3A",
  mid: "#E57B31",
  rust: "#D2672F",
  deep: "#B8502C",
  cream: "#FFF9EC",
  creamShade: "#F5ECD8",
  dark: "#2A1F1D",
  darkSoft: "#3A2A26",
};

const v = (x, y, z) => new THREE.Vector3(x, y, z);

/** Petit hachage stable : alterne les nuances d'une facette à l'autre. */
function hash(p) {
  const s = Math.sin(p.x * 127.1 + p.y * 311.7 + p.z * 74.7) * 43758.5453;
  return s - Math.floor(s);
}

/* ---------- Outils de maillage ---------- */

/** Triangles d'une enveloppe convexe. */
function hull(points) {
  const g = new ConvexGeometry(points);
  const pos = g.getAttribute("position");
  const tris = [];
  for (let i = 0; i < pos.count; i += 3) {
    tris.push([0, 1, 2].map((k) => v(pos.getX(i + k), pos.getY(i + k), pos.getZ(i + k))));
  }
  return tris;
}

/** Point le plus proche d'une polyligne. */
function nearestOnPolyline(p, line) {
  let best = line[0];
  let bestD = Infinity;
  for (let i = 0; i < line.length - 1; i++) {
    const a = line[i];
    const ab = new THREE.Vector3().subVectors(line[i + 1], a);
    const t = THREE.MathUtils.clamp(new THREE.Vector3().subVectors(p, a).dot(ab) / ab.lengthSq(), 0, 1);
    const q = a.clone().addScaledVector(ab, t);
    const d = q.distanceToSquared(p);
    if (d < bestD) {
      bestD = d;
      best = q;
    }
  }
  return best;
}

/**
 * Loft : anneaux de `sides` côtés autour d'une colonne.
 * rings : [{ c: centre, rx, ry, dy?: décalage vertical du centre }]
 * Les extrémités se referment en pointe sur `tipStart` / `tipEnd` (ou le centre de l'anneau).
 */
function loft(rings, sides, { tipStart, tipEnd, twist = 0.5 } = {}) {
  const spine = rings.map((r) => r.c);
  const loops = rings.map((r, i) => {
    const prev = spine[Math.max(0, i - 1)];
    const next = spine[Math.min(spine.length - 1, i + 1)];
    const dir = new THREE.Vector3().subVectors(next, prev).normalize();
    let up = v(0, 1, 0);
    if (Math.abs(dir.dot(up)) > 0.9) up = v(0, 0, 1);
    const side = new THREE.Vector3().crossVectors(up, dir).normalize();
    const lift = new THREE.Vector3().crossVectors(dir, side).normalize();
    const phase = (i * twist * Math.PI * 2) / sides + (r.phase ?? 0);
    const pts = [];
    for (let k = 0; k < sides; k++) {
      const a = (k / sides) * Math.PI * 2 + phase;
      pts.push(r.c.clone().addScaledVector(side, Math.cos(a) * r.rx).addScaledVector(lift, Math.sin(a) * r.ry));
    }
    return pts;
  });
  const tris = [];
  for (let i = 0; i < loops.length - 1; i++) {
    const A = loops[i];
    const B = loops[i + 1];
    for (let k = 0; k < sides; k++) {
      const k1 = (k + 1) % sides;
      tris.push([A[k], A[k1], B[k]]);
      tris.push([A[k1], B[k1], B[k]]);
    }
  }
  const capS = tipStart ?? spine[0];
  const capE = tipEnd ?? spine[spine.length - 1];
  for (let k = 0; k < sides; k++) {
    const k1 = (k + 1) % sides;
    tris.push([loops[0][k], loops[0][k1], capS]);
    tris.push([loops[loops.length - 1][k], loops[loops.length - 1][k1], capE]);
  }
  // Normales vers l'extérieur : loin de la colonne prolongée jusqu'aux pointes.
  const core = [capS, ...spine, capE];
  return tris.map((t) => {
    const n = new THREE.Vector3().subVectors(t[1], t[0]).cross(new THREE.Vector3().subVectors(t[2], t[0]));
    const centre = new THREE.Vector3().add(t[0]).add(t[1]).add(t[2]).divideScalar(3);
    const out = new THREE.Vector3().subVectors(centre, nearestOnPolyline(centre, core));
    if (out.lengthSq() < 1e-10) {
      // Facette de bout : l'extérieur prolonge la colonne.
      out.subVectors(centre, spine[Math.floor(spine.length / 2)]);
    }
    return n.dot(out) < 0 ? [t[0], t[2], t[1]] : t;
  });
}

/**
 * Une partie : ses triangles (coordonnées du renard au repos), coloriés par
 * `paint(centre, normale, triangle)`. `pivot` devient l'origine du nœud.
 */
function part(name, tris, paint, pivot) {
  const positions = [];
  const normals = [];
  const colors = [];
  const color = new THREE.Color();
  for (const t of tris) {
    const [a, b, c] = t;
    const n = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(c, a));
    if (n.lengthSq() < 1e-14) continue;
    n.normalize();
    const centre = new THREE.Vector3().add(a).add(b).add(c).divideScalar(3);
    color.set(paint(centre, n, t)).convertSRGBToLinear();
    for (const p of [a, b, c]) {
      positions.push(p.x - pivot.x, p.y - pivot.y, p.z - pivot.z);
      normals.push(n.x, n.y, n.z);
      colors.push(color.r, color.g, color.b);
    }
  }
  return { name, positions, normals, colors, pivot, children: [] };
}

/** Couleur de fourrure orange, avec ses nuances de facette. */
function fur(c, n) {
  const h = hash(c);
  if (n.y < -0.55) return C.rust;
  if (n.y > 0.45) return h < 0.5 ? C.light : C.orange;
  return h < 0.33 ? C.light : h < 0.75 ? C.orange : C.mid;
}

const sym = (pts) => pts.flatMap((p) => (Math.abs(p.x) < 1e-6 ? [p] : [p, v(-p.x, p.y, p.z)]));

/* ---------- Tronc ---------- */

const HIP = v(0, 0.33, -0.2);
const SHOULDER_Y = 0.34;

const torsoTris = loft(
  [
    { c: v(0, 0.345, -0.27), rx: 0.075, ry: 0.07 },
    { c: v(0, 0.34, -0.2), rx: 0.098, ry: 0.098 },
    { c: v(0, 0.335, -0.07), rx: 0.085, ry: 0.088 },
    { c: v(0, 0.345, 0.06), rx: 0.092, ry: 0.105 },
    { c: v(0, 0.37, 0.15), rx: 0.08, ry: 0.105 },
  ],
  6,
  { tipStart: v(0, 0.36, -0.31), tipEnd: v(0, 0.4, 0.205) }
);

// Cou : de l'avant du poitrail jusque sous la tête, qui tombe en plastron.
const neckTris = loft(
  [
    { c: v(0, 0.38, 0.12), rx: 0.07, ry: 0.085 },
    { c: v(0, 0.45, 0.19), rx: 0.064, ry: 0.07 },
    { c: v(0, 0.51, 0.22), rx: 0.055, ry: 0.06 },
  ],
  6,
  { tipStart: v(0, 0.36, 0.08), tipEnd: v(0, 0.55, 0.23), twist: 0.5 }
);

const body = part(
  "corps",
  [...torsoTris, ...neckTris],
  (c, n) => {
    // Plastron crème : l'avant du cou et le bas du poitrail.
    if (c.z > 0.1 && n.z > 0.3 && Math.abs(c.x) < 0.065 && n.y < 0.5) return hash(c) < 0.5 ? C.cream : C.creamShade;
    if (c.z > 0.02 && n.y < -0.5) return C.creamShade;
    if (n.y < -0.5) return C.mid; // ventre
    return fur(c, n);
  },
  HIP
);

/* ---------- Tête ---------- */

const NECK = v(0, 0.52, 0.22);
// Repère de la tête : origine au sommet du cou.
const HS = 1.2;
const H = (x, y, z) => v(x * HS, y * HS, z * HS).add(NECK);

const headTris = hull(
  sym([
    // Crâne et front plat entre les oreilles.
    H(0.05, 0.085, -0.045),
    H(0.0, 0.1, -0.03),
    H(0.055, 0.105, 0.035),
    H(0.0, 0.11, 0.03),
    // Joues : les pointes larges du logo, un peu en arrière.
    H(0.132, 0.0, -0.005),
    H(0.1, -0.022, 0.03),
    H(0.085, 0.05, 0.065),
    // Mâchoire et gorge.
    H(0.05, -0.045, -0.03),
    H(0.0, -0.05, 0.03),
    // Museau long et fin.
    H(0.04, 0.055, 0.1),
    H(0.024, 0.04, 0.178),
    H(0.018, 0.012, 0.17),
    H(0.0, 0.035, 0.205),
    H(0.0, -0.012, 0.13),
  ])
);

// Rayons sur la tête pour poser yeux et truffe sur la surface.
const headMesh = new THREE.Mesh(
  (() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(headTris.flat().flatMap((p) => [p.x, p.y, p.z]), 3));
    return g;
  })(),
  new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })
);
const ray = new THREE.Raycaster();
function onHead(from, dir) {
  ray.set(from, dir.clone().normalize());
  const hit = ray.intersectObject(headMesh)[0];
  return hit ? hit.point.clone().addScaledVector(hit.face.normal, 0.0035) : from;
}

const headColor = (c, n) => {
  const l = c.clone().sub(NECK).divideScalar(HS);
  // Masque crème : joues pointues, bas du museau, menton (le grand V blanc du logo).
  if (n.y < -0.25) return hash(c) < 0.6 ? C.cream : C.creamShade;
  // Chanfrein orange jusqu'à la truffe.
  if (Math.abs(l.x) < 0.03 && l.z > 0.04 && n.y > -0.1) return hash(c) < 0.5 ? C.orange : C.light;
  if (Math.abs(l.x) > 0.075 && l.y < 0.03) return hash(c) < 0.6 ? C.cream : C.creamShade;
  if (l.z > 0.1 && l.y < 0.022) return C.cream;
  // Taches rousses sous les yeux, de chaque côté du chanfrein.
  if (n.z > 0.3 && Math.abs(l.x) > 0.03 && Math.abs(l.x) < 0.08 && l.y < 0.06 && l.y > 0.01) return C.rust;
  if (n.y > 0.5) return hash(c) < 0.5 ? C.light : C.orange;
  return l.x > 0 ? C.light : C.orange;
};

const head = part("tete", headTris, headColor, NECK);

// Truffe : petite pyramide sombre au bout du museau.
{
  const tip = H(0.0, 0.035, 0.205);
  head.children.push(
    part(
      "truffe",
      hull([
        tip.clone().add(v(0, 0.006, 0.008)),
        tip.clone().add(v(0.017, 0.008, -0.012)),
        tip.clone().add(v(-0.017, 0.008, -0.012)),
        tip.clone().add(v(0, -0.02, -0.01)),
        tip.clone().add(v(0, 0.012, -0.02)),
      ]),
      () => C.dark,
      NECK
    )
  );
}

// Yeux : amandes sombres en biais, posées sur la face comme les losanges du logo.
for (const side of [1, -1]) {
  const inner = onHead(H(side * 0.03, 0.058, 0.4), v(0, 0, -1));
  const outer = onHead(H(side * 0.07, 0.075, 0.4), v(0, -0.1, -1));
  const mid = new THREE.Vector3().addVectors(inner, outer).multiplyScalar(0.5);
  const top = onHead(mid.clone().add(v(0, 0.012, 0.3)), v(0, 0, -1));
  const bottom = onHead(mid.clone().add(v(0, -0.008, 0.3)), v(0, 0, -1));
  const eye = [
    [inner, top, outer],
    [inner, outer, bottom],
  ].map((t) => {
    const n = new THREE.Vector3().subVectors(t[1], t[0]).cross(new THREE.Vector3().subVectors(t[2], t[0]));
    return n.z < 0 ? [t[0], t[2], t[1]] : t;
  });
  head.children.push(part(side > 0 ? "oeil_g" : "oeil_d", eye, () => C.dark, NECK));
}

// Oreilles : grandes pyramides, dos orange, creux sombre tourné vers l'avant.
for (const side of [1, -1]) {
  const base = H(side * 0.06, 0.09, 0.0);
  const E = (x, y, z) => v(side * x, y, z).add(base);
  const outer = hull([
    E(-0.045, 0.012, 0.022),
    E(0.055, -0.03, 0.012),
    E(0.005, 0.0, -0.04),
    E(0.035, 0.012, -0.01),
    E(0.032, 0.15, -0.012),
  ]);
  const tipE = E(0.03, 0.135, 0.0);
  const inner = [[E(-0.028, 0.02, 0.026), E(0.042, -0.012, 0.022), tipE]];
  const ear = part(
    side > 0 ? "oreille_g" : "oreille_d",
    outer,
    (c, n) => (n.y > 0.6 ? C.light : n.z < -0.2 ? C.mid : side > 0 ? C.light : C.orange),
    base
  );
  // Creux sombre : un triangle juste devant la face avant.
  const innerTris = inner.map((t) => {
    const n = new THREE.Vector3().subVectors(t[1], t[0]).cross(new THREE.Vector3().subVectors(t[2], t[0]));
    const fixed = n.z < 0 ? [t[0], t[2], t[1]] : t;
    return fixed.map((p) => p.clone().add(v(0, 0, 0.006)));
  });
  ear.children.push(part(side > 0 ? "creux_g" : "creux_d", innerTris, () => C.dark, base));
  head.children.push(ear);
}

body.children.push(head);

/* ---------- Pattes ---------- */

/**
 * Une patte : segment haut orange (pivot à l'épaule ou à la hanche), segment bas sombre (pivot au
 * coude ou au jarret) terminé par un pied. Noms du renard du jeu : *_1 à gauche (+x), *_2 à droite.
 */
function leg(prefix, side, top, knee, ankle, rTop, rKnee, hind) {
  const sideName = side > 0 ? "1" : "2";
  const T = top.clone().setX(side * top.x);
  const K = knee.clone().setX(side * knee.x);
  const A = ankle.clone().setX(side * ankle.x);
  const upperTris = hind
    ? hull([
        // Cuisse : un gros quartier triangulaire, comme sur le dessin.
        T.clone().add(v(side * 0.03, 0.06, 0.06)),
        T.clone().add(v(side * 0.03, 0.06, -0.07)),
        T.clone().add(v(-side * 0.035, 0.05, 0.0)),
        T.clone().add(v(side * 0.045, -0.04, 0.05)),
        T.clone().add(v(side * 0.04, -0.03, -0.075)),
        T.clone().add(v(-side * 0.02, -0.05, -0.02)),
        K.clone().add(v(side * 0.024, 0, 0.02)),
        K.clone().add(v(-side * 0.018, 0, 0.02)),
        K.clone().add(v(0, 0, -0.026)),
      ])
    : loft(
        [
          { c: T.clone().add(v(0, 0.03, 0)), rx: rTop, ry: rTop * 1.1 },
          { c: T.clone().lerp(K, 0.5), rx: rTop * 0.8, ry: rTop * 0.9 },
          { c: K, rx: rKnee, ry: rKnee },
        ],
        5,
        { tipStart: T.clone().add(v(0, 0.06, 0)) }
      );
  const upper = part(
    `patte_${prefix}_${sideName}`,
    upperTris,
    (c, n) => (hind && n.x * side > 0.4 && hash(c) < 0.5 ? C.mid : fur(c, n)),
    T
  );

  const foot = A.clone().add(v(0, 0, 0.022));
  const lowerTris = [
    ...loft(
      [
        { c: K, rx: rKnee * 0.95, ry: rKnee * 0.95 },
        { c: K.clone().lerp(A, 0.55), rx: rKnee * 0.75, ry: rKnee * 0.8 },
        { c: A.clone().add(v(0, 0.018, 0)), rx: rKnee * 0.82, ry: rKnee * 0.85 },
      ],
      5,
      { tipStart: K.clone().add(v(0, 0.02, 0)), tipEnd: A }
    ),
    // Pied : un petit coin sombre qui avance.
    ...hull([
      A.clone().add(v(0.024, 0.024, -0.015)),
      A.clone().add(v(-0.024, 0.024, -0.015)),
      A.clone().add(v(0.026, 0.0, -0.02)),
      A.clone().add(v(-0.026, 0.0, -0.02)),
      foot.clone().add(v(0.02, 0.0, 0.03)),
      foot.clone().add(v(-0.02, 0.0, 0.03)),
      foot.clone().add(v(0, 0.018, 0.02)),
    ]),
  ];
  const lower = part(
    `patte_${prefix}_${sideName}_bas`,
    lowerTris,
    // Chaussette : sombre sur toute la partie basse, un peu d'orange au coude.
    (c, n) => (c.y > K.y - 0.03 ? fur(c, n) : n.y > 0.5 || hash(c) < 0.5 ? C.darkSoft : C.dark),
    K
  );
  upper.children.push(lower);
  return upper;
}

for (const side of [1, -1]) {
  body.children.push(
    leg("av", side, v(0.058, SHOULDER_Y - 0.02, 0.12), v(0.055, 0.17, 0.125), v(0.055, 0.0, 0.13), 0.04, 0.027, false)
  );
  body.children.push(
    leg("ar", side, v(0.068, 0.32, -0.19), v(0.062, 0.14, -0.235), v(0.06, 0.0, -0.205), 0.06, 0.03, true)
  );
}

/* ---------- Queue : grosse brosse en deux segments, bout blanc ---------- */

const TAIL0 = v(0, 0.37, -0.29);
const TAIL1 = v(0, 0.3, -0.5);
const tailColor = (tipFrom) => (c, n) => {
  if (c.z < tipFrom) return hash(c) < 0.5 ? C.cream : C.creamShade;
  if (n.y < -0.4) return C.rust;
  return fur(c, n);
};

const tail1 = part(
  "queue_1",
  loft(
    [
      { c: v(0, 0.375, -0.28), rx: 0.035, ry: 0.035 },
      { c: v(0, 0.36, -0.36), rx: 0.065, ry: 0.06 },
      { c: v(0, 0.33, -0.45), rx: 0.088, ry: 0.08 },
      { c: v(0, 0.305, -0.51), rx: 0.092, ry: 0.083 },
    ],
    7,
    { tipStart: v(0, 0.38, -0.26), tipEnd: v(0, 0.3, -0.52) }
  ),
  tailColor(-10),
  TAIL0
);
const tail2 = part(
  "queue_2",
  loft(
    [
      { c: v(0, 0.305, -0.5), rx: 0.092, ry: 0.083 },
      { c: v(0, 0.27, -0.59), rx: 0.085, ry: 0.078 },
      { c: v(0, 0.245, -0.67), rx: 0.06, ry: 0.058 },
      { c: v(0, 0.235, -0.72), rx: 0.03, ry: 0.03 },
    ],
    7,
    { tipStart: v(0, 0.31, -0.49), tipEnd: v(0, 0.235, -0.765) }
  ),
  tailColor(-0.62),
  TAIL1
);
tail1.children.push(tail2);
body.children.push(tail1);

/* ---------- Écriture du glTF ---------- */

const doc = new Document();
const buffer = doc.createBuffer();
const material = doc.createMaterial("renard").setBaseColorFactor([1, 1, 1, 1]).setMetallicFactor(0).setRoughnessFactor(0.8);
const accessor = (array, type) => doc.createAccessor().setType(type).setArray(array).setBuffer(buffer);

let triangles = 0;
function emit(p, parentPivot) {
  const primitive = doc
    .createPrimitive()
    .setAttribute("POSITION", accessor(new Float32Array(p.positions), "VEC3"))
    .setAttribute("NORMAL", accessor(new Float32Array(p.normals), "VEC3"))
    .setAttribute("COLOR_0", accessor(new Float32Array(p.colors), "VEC3"))
    .setMaterial(material);
  triangles += p.positions.length / 9;
  const node = doc
    .createNode(p.name)
    .setTranslation([p.pivot.x - parentPivot.x, p.pivot.y - parentPivot.y, p.pivot.z - parentPivot.z])
    .setMesh(doc.createMesh(p.name).addPrimitive(primitive));
  for (const child of p.children) node.addChild(emit(child, p.pivot));
  return node;
}

const root = doc.createNode("renard");
root.addChild(emit(body, v(0, 0, 0)));
doc.createScene("renard").addChild(root);
fs.writeFileSync(OUT, await new NodeIO().writeBinary(doc));
console.log(`${OUT} : ${triangles} facettes, ${fs.statSync(OUT).size} octets`);
