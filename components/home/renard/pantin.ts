/*
 * Lecteur des pantins, dont le renard de l'accueil en « fausse 2D » (scripts/blender/renard_accueil.py → public/images/accueil/renard-anime.json).
 * Les aplats du dessin portent un léger relief et suivent un squelette : tout est recalculé puis dessiné à plat dans un
 * canvas, net à toutes les tailles. Les gestes viennent de Blender ; leur enchaînement est tiré au hasard ici.
 */

type Os = { nom: string; parent: number; pivot: number[]; souple?: number[] };
export type Forme = {
  nom: string;
  /** Rang de dessin, de l'arrière vers l'avant : il replace une tenue parmi les formes du renard. */
  rang: number;
  couleur: string;
  points: number[];
  poids: number[][];
  saison?: string;
  /** Forme de la tête : triée par profondeur avec les autres, ce décalage en plus. */
  tete?: number;
  /** Facette éclairée selon son orientation, cachée quand elle tourne le dos. -1 : de dos au repos ; 2 : l'ordre des points donne l'extérieur. */
  facette?: number;
  /** Dessinée seulement si cet os a bougé, ou seulement s'il est au repos. */
  si?: string;
  sauf?: string;
  /** Œil : place de ses points une fois fermé, et os dont l'étirement vertical donne l'ouverture (1 ouvert, 0 fermé). */
  ferme?: number[];
  paupiere?: string;
  /** Couleur prise quand l'os de `si` se lève. */
  vers?: string;
};
type Piste = { r?: number[]; d?: number[]; e?: number[] };
export type Voie = "fond" | "yeux" | "oreilles" | "queue" | "tete" | "scene" | "evenement" | "tenue";
export type Geste = { nom: string; voie: Voie; poids: number; miroir: boolean; images: number; pistes: Record<string, Piste> };
export type Donnees = { ips: number; os: Os[]; formes: Forme[]; gestes: Geste[] };

/** Le renard avec une tenue de saison (public/images/accueil/tenues). */
export const habiller = (renard: Donnees, tenue: Forme[]): Donnees => ({ ...renard, formes: [...renard.formes, ...tenue].sort((a, b) => a.rang - b.rang) });

/** Un geste en cours : `t` en secondes, `sens` à -1 pour le jouer à l'envers gauche-droite, `reste` de 1 à 0 quand il est interrompu. */
export type EnCours = { geste: Geste; t: number; vitesse: number; ampleur: number; sens: 1 | -1; reste?: number };

/** Place du renard dans la page, en pixels de fox_2.png réduit à 1932. Ses gestes et ses chapeaux peuvent en sortir. */
export const CADRE = { x: 270, y: 120, l: 1130, h: 1480 };

type Quat = [number, number, number, number];
const fois = (a: Quat, b: Quat): Quat => [
  a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1],
  a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
  a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3],
  a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2],
];

const autreCote = (nom: string) => (nom.endsWith("_g") ? `${nom.slice(0, -2)}_d` : nom.endsWith("_d") ? `${nom.slice(0, -2)}_g` : nom);

export const dureeDe = (d: Donnees, g: Geste) => (g.images - 1) / d.ips;

/** Valeur d'une piste à l'instant t (en images), entre deux images. */
function lire(piste: number[] | undefined, largeur: number, colonne: number, image: number, repos: number) {
  if (!piste) return repos;
  const i = Math.min(Math.floor(image), piste.length / largeur - 1);
  const j = Math.min(i + 1, piste.length / largeur - 1);
  const a = piste[i * largeur + colonne];
  return a + (piste[j * largeur + colonne] - a) * (image - i);
}

/** Matrices 3 × 4 de chaque os : les gestes en cours s'ajoutent au souffle, puis aux balancements souples. */
export function poser(d: Donnees, enCours: EnCours[], souples: Record<string, number> = {}) {
  const matrices: number[][] = [];
  for (const os of d.os) {
    let q: Quat = [0, 0, 0, 1];
    let dx = 0;
    let dy = 0;
    let sx = 1;
    let sy = 1;
    for (const e of enCours) {
      const p = e.geste.pistes[e.sens < 0 ? autreCote(os.nom) : os.nom];
      if (!p) continue;
      const image = Math.min(e.t * d.ips, e.geste.images - 1);
      const k = e.ampleur * (e.reste ?? 1);
      const x = (lire(p.r, 3, 0, image, 0) / 1e4) * k;
      const y = (lire(p.r, 3, 1, image, 0) / 1e4) * k * e.sens;
      const z = (lire(p.r, 3, 2, image, 0) / 1e4) * k * e.sens;
      q = fois([x, y, z, Math.sqrt(Math.max(0, 1 - x * x - y * y - z * z))], q);
      dx += (lire(p.d, 2, 0, image, 0) / 10) * k * e.sens;
      dy += (lire(p.d, 2, 1, image, 0) / 10) * k;
      // Un œil fermé reste fermé quelle que soit l'ampleur du geste.
      const etire = os.nom.startsWith("oeil") ? (e.reste ?? 1) : k;
      sx *= 1 + (lire(p.e, 2, 0, image, 1000) / 1000 - 1) * etire;
      sy *= 1 + (lire(p.e, 2, 1, image, 1000) / 1000 - 1) * etire;
    }
    const ballant = souples[os.nom] ?? 0;
    if (ballant) q = fois([0, 0, Math.sin(ballant / 2), Math.cos(ballant / 2)], q);
    const [x, y, z, w] = q;
    const local = [
      (1 - 2 * (y * y + z * z)) * sx, 2 * (x * y - z * w) * sy, 2 * (x * z + y * w),
      2 * (x * y + z * w) * sx, (1 - 2 * (x * x + z * z)) * sy, 2 * (y * z - x * w),
      2 * (x * z - y * w) * sx, 2 * (y * z + x * w) * sy, 1 - 2 * (x * x + y * y),
    ];
    const parent = os.parent < 0 ? null : matrices[os.parent];
    const origine = os.parent < 0 ? [0, 0, 0] : d.os[os.parent].pivot;
    const depuis = [os.pivot[0] - origine[0] + dx, os.pivot[1] - origine[1] + dy, os.pivot[2] - origine[2]];
    const p = parent ?? [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0];
    const m: number[] = [];
    for (let l = 0; l < 3; l += 1) {
      const [a, b, c, e] = p.slice(l * 4, l * 4 + 4);
      for (let col = 0; col < 3; col += 1) m.push(a * local[col] + b * local[3 + col] + c * local[6 + col]);
      m.push(a * depuis[0] + b * depuis[1] + c * depuis[2] + e);
    }
    matrices.push(m);
  }
  return matrices;
}

/** Étirement vertical d'un os par rapport à son parent. */
function ouverture(d: Donnees, matrices: number[][], nom: string) {
  const i = d.os.findIndex((os) => os.nom === nom);
  const hauteur = (m: number[]) => Math.hypot(m[1], m[5], m[9]);
  return hauteur(matrices[i]) / hauteur(matrices[d.os[i].parent]);
}

/** Points d'une forme une fois posée : x, y vers le bas, avancée vers le spectateur, en pixels du dessin. */
export function contour(d: Donnees, forme: Forme, matrices: number[][]) {
  const { poids } = forme;
  let { points } = forme;
  if (forme.ferme && forme.paupiere) {
    const cible = forme.ferme;
    const clos = 1 - ouverture(d, matrices, forme.paupiere);
    if (Math.abs(clos) > 0.001) points = points.map((v, i) => v + (cible[i] - v) * clos);
  }
  const sortie = new Array<number>(points.length);
  // Appelé pour chaque point à chaque image : pas de tableaux temporaires ici.
  for (let i = 0; i < poids.length; i += 1) {
    const liens = poids[i];
    let px = 0;
    let py = 0;
    let pz = 0;
    for (let k = 0; k < liens.length; k += 2) {
      const m = matrices[liens[k]];
      const c = d.os[liens[k]].pivot;
      const part = liens[k + 1];
      const u = points[i * 3] - c[0];
      const v = points[i * 3 + 1] - c[1];
      const w = points[i * 3 + 2] - c[2];
      px += part * (m[0] * u + m[1] * v + m[2] * w + m[3]);
      py += part * (m[4] * u + m[5] * v + m[6] * w + m[7]);
      pz += part * (m[8] * u + m[9] * v + m[10] * w + m[11]);
    }
    sortie[i * 3] = px;
    sortie[i * 3 + 1] = -py;
    sortie[i * 3 + 2] = pz;
  }
  return sortie;
}

/** De combien un os a tourné par rapport à son parent, en radians. */
function rotation(d: Donnees, matrices: number[][], nom: string) {
  const i = d.os.findIndex((os) => os.nom === nom);
  const a = matrices[i];
  const b = d.os[i].parent < 0 ? [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0] : matrices[d.os[i].parent];
  let somme = 0;
  for (const k of [0, 1, 2, 4, 5, 6, 8, 9, 10]) somme += (a[k] - b[k]) ** 2;
  return Math.sqrt(somme / 2);
}

/** Orientation d'une facette (x à droite, y vers le bas, z vers le spectateur), de longueur double de son aire. */
function normale(p: number[]) {
  const n = [0, 0, 0];
  for (let i = 0; i < p.length; i += 3) {
    const j = (i + 3) % p.length;
    n[0] += (p[i + 1] - p[j + 1]) * (p[i + 2] + p[j + 2]);
    n[1] += (p[i + 2] - p[j + 2]) * (p[i] + p[j]);
    n[2] += (p[i] - p[j]) * (p[i + 1] + p[j + 1]);
  }
  return n;
}

/* ---------- Lumière ---------- */

/** Le jour vient d'en haut à gauche, comme dans le dessin d'origine. */
const JOUR = [-0.42, -0.58, 0.7];
/** Contraste entre facettes d'une même couleur ; plus doux dans le blanc, qui grisaille vite. */
const contraste = (c: number[]) => (Math.min(...c) > 180 ? 0.2 : 0.24);
export type Eclairage = Map<Forme, { sens: number; moyenne: number }>;

const clarte = (n: number[], sens: number) => ((n[0] * JOUR[0] + n[1] * JOUR[1] + n[2] * JOUR[2]) * sens) / (Math.hypot(n[0], n[1], n[2]) || 1);

/** Éclairage au repos : chaque couleur garde en moyenne la teinte du dessin, ses facettes s'en écartent un peu. */
export function eclairer(d: Donnees): Eclairage {
  const facettes = d.formes.filter((f) => f.facette).map((forme) => {
    const n = normale(forme.points.map((v, i) => (i % 3 === 1 ? -v : v)));
    const sens = forme.facette === 2 ? 1 : (n[2] < 0 ? -1 : 1) * forme.facette!;
    return { forme, sens, aire: Math.abs(n[2]), clarte: clarte(n, sens) };
  });
  return new Map(
    facettes.map(({ forme, sens, clarte: propre }) => {
      // Chapeaux : la couleur de chaque facette tient déjà compte de son orientation au repos.
      if (forme.facette === 2) return [forme, { sens, moyenne: propre }];
      const devant = facettes.filter((f) => f.forme.couleur === forme.couleur && f.forme.facette === 1);
      const memes = devant.length ? devant : facettes.filter((f) => f.forme.couleur === forme.couleur);
      const total = memes.reduce((s, f) => s + f.aire, 0);
      return [forme, { sens, moyenne: memes.reduce((s, f) => s + f.clarte * f.aire, 0) / total }];
    }),
  );
}

const rvb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const css = (c: number[]) => `rgb(${c.map((v) => Math.round(Math.max(0, Math.min(255, v)))).join(" ")})`;

/* ---------- Le hasard ---------- */

/** Attente entre deux gestes d'une même voie, en secondes. Les scènes, qui occupent tout le corps, sont plus rares. */
type VoieLibre = Exclude<Voie, "fond" | "evenement" | "tenue">;
const ATTENTE: Record<VoieLibre, [number, number]> = {
  yeux: [1.6, 5],
  oreilles: [2, 6.5],
  queue: [1.8, 5.5],
  tete: [2.5, 6.5],
  scene: [9, 18],
};

/**
 * Tire les gestes : chaque partie du corps a son propre rythme, si bien qu'une oreille peut bouger pendant que la queue
 * balance. Une scène attend que le renard soit au calme ; toutes passent une fois avant qu'une ne revienne.
 */
export function creerHasard(d: Donnees, hasard: () => number = Math.random) {
  const entre = ([a, b]: [number, number]) => a + hasard() * (b - a);
  const voies = Object.keys(ATTENTE) as VoieLibre[];
  const reste = Object.fromEntries(voies.map((v) => [v, entre(ATTENTE[v]) * 0.45])) as Record<Voie, number>;
  const dernier: Partial<Record<Voie, string>> = {};
  let sac: Geste[] = [];
  let actifs: EnCours[] = [];

  const lancer = (geste: Geste) => {
    const scene = geste.voie === "scene";
    dernier[geste.voie] = geste.nom;
    actifs.push({
      geste,
      t: 0,
      vitesse: scene ? 0.95 + hasard() * 0.12 : 0.85 + hasard() * 0.32,
      ampleur: scene ? 1 : 0.8 + hasard() * 0.3,
      sens: geste.miroir && hasard() < 0.5 ? -1 : 1,
    });
  };

  const tirer = (voie: Voie) => {
    if (voie === "scene") {
      if (!sac.length) {
        sac = d.gestes.filter((g) => g.voie === "scene");
        for (let i = sac.length - 1; i > 0; i -= 1) {
          const j = Math.floor(hasard() * (i + 1));
          [sac[i], sac[j]] = [sac[j], sac[i]];
        }
        // Pas deux fois la même scène de suite d'un tour à l'autre.
        if (sac.length > 1 && sac[sac.length - 1].nom === dernier.scene) sac.unshift(sac.pop()!);
      }
      return sac.pop()!;
    }
    const choix = d.gestes.filter((g) => g.voie === voie && g.nom !== dernier[voie]);
    let au = hasard() * choix.reduce((somme, g) => somme + g.poids, 0);
    return choix.find((g) => (au -= g.poids) <= 0) ?? choix[0];
  };

  return {
    /** Fait passer dt secondes et rend les gestes en cours. `occupe` : un événement mène la tête, elle ne bouge plus au hasard. */
    avancer(dt: number, occupe = false) {
      for (const e of actifs) {
        e.t += dt * e.vitesse;
        if (e.reste !== undefined) e.reste -= dt / 0.3;
      }
      actifs = actifs.filter((e) => e.t < dureeDe(d, e.geste) && (e.reste ?? 1) > 0);
      for (const voie of voies) reste[voie] -= dt;
      const enScene = actifs.some((e) => e.geste.voie === "scene" || e.geste.voie === "evenement");
      if (occupe) {
        reste.scene = Math.max(reste.scene, 4);
        reste.tete = Math.max(reste.tete, 1);
      }
      if (reste.scene <= 0 && !actifs.length) {
        lancer(tirer("scene"));
        reste.scene = entre(ATTENTE.scene);
      } else if (!enScene && reste.scene > 0) {
        for (const voie of voies) {
          if (voie === "scene" || reste[voie] > 0 || actifs.some((e) => e.geste.voie === voie)) continue;
          lancer(tirer(voie));
          reste[voie] = entre(ATTENTE[voie]);
        }
      }
      return actifs;
    },
    /** Joue un geste précis tout de suite (clic sur le renard, page d'essai). */
    jouer(nom?: string) {
      const geste = nom ? d.gestes.find((g) => g.nom === nom) : tirer("scene");
      if (!geste || (!nom && actifs.some((e) => e.geste.voie === "scene"))) return;
      // Les gestes en cours s'effacent en douceur sous le nouveau.
      for (const e of actifs) e.reste ??= 1;
      lancer(geste);
      reste.scene = entre(ATTENTE.scene);
    },
    /** La tête est au repos : un événement peut commencer. */
    libre: () => !actifs.some((e) => ["tete", "scene", "evenement"].includes(e.geste.voie)),
  };
}

/* ---------- Dessin ---------- */

export type Prete = { points: number[]; couleur: string; profondeur: number };

/** Formes visibles dans cette pose, dans l'ordre où les peindre. */
export function composer(d: Donnees, matrices: number[][], saison = "", lumiere: Eclairage = new Map(), cacher = ""): Prete[] {
  const sortie: Prete[] = [];
  let tete: Prete[] = [];
  const poserTete = () => {
    sortie.push(...tete.sort((a, b) => a.profondeur - b.profondeur));
    tete = [];
  };
  for (const forme of d.formes) {
    if (forme.saison && forme.saison !== saison) continue;
    if (cacher && forme.nom.startsWith(cacher)) continue;
    if (forme.si && rotation(d, matrices, forme.si) < 0.004) continue;
    if (forme.sauf && rotation(d, matrices, forme.sauf) >= 0.004) continue;
    const points = contour(d, forme, matrices);
    let couleur = forme.couleur;
    const eclat = lumiere.get(forme);
    if (eclat) {
      const n = normale(points);
      // De dos ou presque : une autre facette la cache.
      if ((n[2] * eclat.sens) / (Math.hypot(n[0], n[1], n[2]) || 1) <= 0.01) continue;
      const base = rvb(couleur);
      couleur = css(base.map((v) => v * (1 + contraste(base) * (clarte(n, eclat.sens) - eclat.moyenne))));
    } else if (forme.vers && forme.si) {
      const k = Math.min(1, rotation(d, matrices, forme.si) / 0.3);
      const but = rvb(forme.vers);
      couleur = css(rvb(couleur).map((v, i) => v + (but[i] - v) * k));
    }
    if (forme.tete === undefined) {
      if (tete.length) poserTete();
      sortie.push({ points, couleur, profondeur: 0 });
      continue;
    }
    let z = 0;
    for (let i = 2; i < points.length; i += 3) z += points[i];
    tete.push({ points, couleur, profondeur: z / (points.length / 3) + forme.tete });
  }
  poserTete();
  return sortie;
}

/** Peint des formes prêtes ; `trait` vaut un pixel de l'écran dans le repère du dessin et referme les joints. */
export function peindre(ctx: CanvasRenderingContext2D, formes: Prete[], trait: number) {
  ctx.lineJoin = "round";
  ctx.lineWidth = 0.9 * trait;
  for (const { points, couleur } of formes) {
    // Langue et mâchoire repliées dans la gueule fermée : rien à dessiner.
    if (Math.abs(normale(points)[2]) < 130) continue;
    ctx.beginPath();
    for (let i = 0; i < points.length; i += 3) ctx.lineTo(points[i], points[i + 1]);
    ctx.closePath();
    ctx.fillStyle = couleur;
    ctx.strokeStyle = couleur;
    ctx.fill();
    ctx.stroke();
  }
}
