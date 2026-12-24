/*
 * Le renard dans son paysage, au fil de l'année : objets posés au sol, neige ou feuilles, et de temps en temps un événement
 * du moment (traîneau, chauves-souris, feu d'artifice…) que le renard suit du regard. Tout est dessiné dans un seul canvas
 * qui couvre le paysage : rien n'est coupé. Le côté du texte reste vide, pour ne pas gêner la lecture.
 */
import { CADRE, composer, contour, creerHasard, dureeDe, eclairer, peindre, poser, type Donnees, type EnCours, type Geste, type Prete } from "./pantin";

export type Moment = "rentree" | "automne" | "halloween" | "anniversaire" | "noel" | "nouvel-an" | "hiver" | "poisson-avril" | "printemps" | "fin-annee" | "ete";
type Point = { x: number; y: number };
type Boite = { x: number; y: number; l: number; h: number };
/** Tailles en pixels de la page : la scène, la place du renard et l'image du paysage (qui peut dépasser). */
export type Repere = { l: number; h: number; place: Boite; paysage: Boite };

type Vol = Point & { e: number; a?: number; opacite?: number; /** 1 de face, -1 retourné. */ face?: number };
type Couche = "loin" | "devant";
type Evenement = {
  duree: number;
  dessiner: (t: number, couche: Couche) => void;
  /** Ce que le renard regarde à cet instant. */
  regard?: (t: number) => Point | null;
  /** Réactions du renard : à tel instant, tel geste. */
  gestes?: [number, string][];
  /** Accessoire retiré de sa tête à cet instant (début du nom des formes). */
  cache?: (t: number) => string;
};

const borne = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const doux = (v: number, a: number, b: number) => {
  const t = borne((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
const mele = (a: number, b: number, k: number) => a + (b - a) * k;
const entre2 = (a: Point, b: Point, k: number): Point => ({ x: mele(a.x, b.x, k), y: mele(a.y, b.y, k) });
const courbe = (p: Point[], k: number): Point => (p.length === 1 ? p[0] : courbe(p.slice(1).map((q, i) => entre2(p[i], q, k)), k));

/** Lune du paysage, en parts de l'image. */
const LUNE = { x: 0.712, y: 0.427 };
/** Bord gauche des animations, en part de l'image : au-delà, c'est la place du texte. */
const TEXTE = 0.49;

const AU_SOL: Partial<Record<Moment, string>> = {
  rentree: "cartable",
  halloween: "citrouille",
  anniversaire: "gateau",
  hiver: "bonhomme",
  printemps: "fleurs",
  "poisson-avril": "fleurs",
  "fin-annee": "diplome",
  ete: "ballon",
};
/** Le chapeau de fête sert deux fois : au Nouvel an et le jour de l'anniversaire. */
export const tenueDe = (moment: Moment | "") => (moment === "anniversaire" ? "nouvel-an" : moment);
/** Objets à charger pour chaque moment (public/images/accueil/decors). */
export const OBJETS: Record<Moment, string[]> = {
  rentree: ["cartable", "avion", "feuille_0", "feuille_1", "feuille_2"],
  automne: ["feuille_0", "feuille_1", "feuille_2"],
  halloween: ["citrouille", "chauve_souris", "feuille_0", "feuille_1", "feuille_2"],
  anniversaire: ["gateau", "ballon_orange", "ballon_bleu", "ballon_rose", "feuille_0", "feuille_1", "feuille_2"],
  noel: ["traineau"],
  "nouvel-an": [],
  hiver: ["bonhomme", "flocon"],
  "poisson-avril": ["fleurs", "poisson"],
  printemps: ["fleurs", "papillon"],
  "fin-annee": ["diplome", "toque"],
  ete: ["ballon", "hirondelle"],
};
const AMBIANCE: Partial<Record<Moment, ["neige" | "feuilles" | "petales" | "lucioles", number]>> = {
  rentree: ["feuilles", 3],
  automne: ["feuilles", 10],
  halloween: ["feuilles", 5],
  anniversaire: ["feuilles", 4],
  noel: ["neige", 30],
  "nouvel-an": ["neige", 18],
  hiver: ["neige", 40],
  printemps: ["petales", 12],
  "poisson-avril": ["petales", 8],
  ete: ["lucioles", 14],
};

/** Dessin d'une feuille, d'un flocon ou d'un ballon, peint une seule fois : (x, y) est son coin, en unités de l'objet. */
type Vignette = { image: HTMLCanvasElement; x: number; y: number; finesse: number };
function vignette(formes: Prete[], finesse: number): Vignette | null {
  if (typeof document === "undefined") return null;
  const points = formes.flatMap((f) => f.points);
  const bords = [0, 1].map((axe) => points.reduce(([min, max], v, i) => (i % 3 === axe ? [Math.min(min, v), Math.max(max, v)] : [min, max]), [Infinity, -Infinity]));
  const [x, y] = bords.map(([min]) => min - 2 / finesse);
  const image = document.createElement("canvas");
  [image.width, image.height] = bords.map(([min, max]) => Math.ceil((max - min) * finesse) + 4);
  // Peint par le processeur : la carte graphique ne reçoit que l'image finie.
  const ctx = image.getContext("2d", { willReadFrequently: true });
  if (!ctx) return null;
  ctx.setTransform(finesse, 0, 0, finesse, -x * finesse, -y * finesse);
  peindre(ctx, formes, 1 / finesse);
  return { image, x, y, finesse };
}

export function creerScene(renard: Donnees, objets: Record<string, Donnees>, hasard: () => number = Math.random) {
  const jeu = creerHasard(renard, hasard);
  const lumiere = eclairer(renard);
  const souffle: EnCours = { geste: renard.gestes.find((g) => g.voie === "fond")!, t: 0, vitesse: 1, ampleur: 1, sens: 1 };
  const dureeSouffle = dureeDe(renard, souffle.geste);
  const ballants = renard.os.map((os, i) => ({ os, i, angle: 0, elan: 0, vitesse: 0, avant: null as number[] | null })).filter((b) => b.os.souple);
  const angles: Record<string, number> = {};
  const truffe = renard.formes.find((f) => f.nom === "truffe")!;
  const grains = Array.from({ length: 40 }, (_, i) => ({ x: hasard(), y: hasard(), v: 0.7 + hasard() * 0.6, phase: hasard() * 7, taille: 0.6 + hasard() * 0.8, devant: i % 3 === 0, i }));

  const blocs = new Map<string, { formes: Prete[]; vignette: Vignette | null }>();

  let ctx!: CanvasRenderingContext2D;
  let rep: Repere = { l: 1, h: 1, place: { x: 0, y: 0, l: 1, h: 1 }, paysage: { x: 0, y: 0, l: 1, h: 1 } };
  let moment: Moment | "" = "";
  let nuit = false;
  let temps = 0;
  let evenement: Evenement | null = null;
  let debut = 0;
  let faits = 0;
  let prochain = 3.5;
  let matrices = poser(renard, [souffle]);
  const vue = { x: 0, y: 0 };
  let salut = -9;

  /* ----- Repères ----- */
  const taille = () => rep.place.l / CADRE.l;
  /** Unité des objets volants : un pixel du paysage dessiné en 2048 de large. */
  const unite = () => rep.paysage.l / 2048;
  const duRenard = (x: number, y: number): Point => ({ x: rep.place.x + (x - CADRE.x) * taille(), y: rep.place.y + (y - CADRE.y) * taille() });
  const duPaysage = (x: number, y: number): Point => ({ x: rep.paysage.x + x * rep.paysage.l, y: rep.paysage.y + y * rep.paysage.h });
  /** Bord droit visible, en part de l'image. */
  const droite = () => (rep.l - rep.paysage.x) / rep.paysage.l;
  const nez = (): Point => {
    const c = contour(renard, truffe, matrices);
    let x = 0;
    let y = Infinity;
    for (let i = 0; i < c.length; i += 3) {
      x += c[i] / (c.length / 3);
      y = Math.min(y, c[i + 1]);
    }
    return duRenard(x, y);
  };
  /** Les animations s'effacent en approchant du texte : à gauche sur ordinateur, en haut sur téléphone. */
  const discret = (p: Point) => {
    if (rep.l < 800) return doux(p.y, rep.place.y - 70 * taille(), rep.place.y + 60 * taille());
    return doux(p.x, duPaysage(TEXTE, 0).x, duPaysage(TEXTE + 0.07, 0).x);
  };

  /* ----- Objets ----- */
  const objet = (nom: string, v: Vol, t = temps, geste = "boucle") => {
    const d = objets[nom];
    const g = d?.gestes.find((q) => q.nom === geste);
    const opacite = v.opacite ?? 1;
    if (!d || !g || opacite <= 0.01 || Math.abs(v.face ?? 1) < 0.04) return;
    // Feuille, flocon : un seul bloc, peint une fois pour toutes. Tracer chaque feuille à chaque image faisait planter
    // le processus graphique de certains navigateurs, et tous les renards avec lui.
    const bloc = Object.keys(g.pistes).length === 0 ? blocs.get(nom) : undefined;
    let formes = bloc?.formes;
    if (!formes) {
      formes = composer(d, poser(d, [{ geste: g, t: geste === "boucle" ? t % dureeDe(d, g) : Math.min(t, dureeDe(d, g)), vitesse: 1, ampleur: 1, sens: 1 }]));
      if (Object.keys(g.pistes).length === 0) blocs.set(nom, { formes, vignette: null });
    }
    const memoire = blocs.get(nom);
    const finesse = memoire && typeof document !== "undefined" ? v.e * ctx.getTransform().a : 0;
    if (memoire && finesse > (memoire.vignette?.finesse ?? 0)) memoire.vignette = vignette(formes, finesse * 1.15);
    ctx.save();
    ctx.globalAlpha = opacite;
    ctx.translate(v.x, v.y);
    ctx.rotate(v.a ?? 0);
    ctx.scale(v.e * (v.face ?? 1), v.e);
    const petite = memoire?.vignette;
    if (petite) {
      ctx.imageSmoothingQuality = "medium";
      ctx.drawImage(petite.image, petite.x, petite.y, petite.image.width / petite.finesse, petite.image.height / petite.finesse);
    } else peindre(ctx, formes, 1 / v.e);
    ctx.restore();
  };
  /** Objet tourné vers la gauche qui suit un trajet et s'incline avec lui. */
  const suivre = (nom: string, chemin: (k: number) => Point, k: number, e: number, opacite = 1, souplesse = 1) => {
    const p = chemin(k);
    const q = chemin(k + 0.004);
    const a = Math.atan2(-(q.y - p.y), -(q.x - p.x));
    objet(nom, { ...p, e, a: a * souplesse, opacite: opacite * discret(p) });
  };
  const losange = (x: number, y: number, r: number, couleur: string, opacite: number, a = 0) => {
    ctx.save();
    ctx.globalAlpha = opacite;
    ctx.translate(x, y);
    ctx.rotate(a);
    ctx.fillStyle = couleur;
    ctx.beginPath();
    ctx.moveTo(0, -r);
    ctx.lineTo(r * 0.6, 0);
    ctx.lineTo(0, r);
    ctx.lineTo(-r * 0.6, 0);
    ctx.fill();
    ctx.restore();
  };

  /* ----- Événements ----- */
  const traineau = (): Evenement => {
    const duree = 9;
    const bord = droite();
    const chemin = (k: number) => courbe([duPaysage(bord + 0.16, 0.13), duPaysage(bord - 0.08, 0.1), duPaysage(0.65, 0.2), duPaysage(TEXTE - 0.01, 0.37)], k);
    const e = (k: number) => mele(0.68, 0.13, Math.pow(borne(k, 0, 1), 0.9)) * unite();
    return {
      duree,
      dessiner(t, couche) {
        if (couche !== "loin") return;
        const k = t / duree;
        // Poussière d'étoiles derrière le traîneau.
        for (let i = 1; i < 26; i += 1) {
          const q = k - i * 0.011;
          if (q < 0) break;
          const p = chemin(q);
          losange(p.x + 300 * e(q) + Math.sin(i * 5 + t * 3) * 14 * e(q), p.y + (30 + i * 5) * e(q), (13 - i * 0.35) * e(q) * 1.6, i % 3 ? "#fbbf24" : "#fff3c4", (1 - i / 26) * discret(p), i + t);
        }
        suivre("traineau", chemin, k, e(k));
      },
      regard: (t) => (t > 0.5 && t < 7.8 ? chemin(t / duree) : null),
      gestes: [[0.4, "oreilles_se_dressent"], [8, "queue_fretille"]],
    };
  };

  const chauvesSouris = (): Evenement => {
    const duree = 7.5;
    const place = (i: number, t: number): Point => {
      const k = borne((t - i * 0.2) / (duree - 1.4), 0, 1);
      const lune = duPaysage(LUNE.x, LUNE.y - 0.13);
      const r = rep.paysage.l * (0.07 + (i % 3) * 0.022);
      const a = i * 1.1 - k * (8 + (i % 2) * 2);
      const autour = { x: lune.x + Math.cos(a) * r * 1.25, y: lune.y + Math.sin(a) * r * 0.75 };
      // La première frôle la tête du renard.
      const tete = duRenard(1051, 90);
      const but = i === 0 ? { x: tete.x + Math.cos(a) * 330 * taille(), y: tete.y + Math.sin(a) * 130 * taille() } : autour;
      const p = entre2(duPaysage(droite() + 0.06, 0.4 + i * 0.02), but, doux(k, 0, 0.28));
      return entre2(p, duPaysage(0.6 + i * 0.05, -0.3), doux(k, 0.72, 1));
    };
    return {
      duree,
      dessiner(t, couche) {
        for (let i = 0; i < 7; i += 1) {
          if ((i === 0) !== (couche === "devant")) continue;
          const p = place(i, t);
          const q = place(i, t + 0.03);
          objet("chauve_souris", { ...p, e: unite() * (i === 0 ? 0.75 : 0.42 + (i % 3) * 0.1), a: borne((q.x - p.x) * 0.05, -0.5, 0.5), opacite: discret(p) }, t * (1 + (i % 3) * 0.12) + i * 0.2);
        }
      },
      regard: (t) => (t > 0.6 && t < 6.2 ? place(t < 3.6 ? 0 : 2, t) : null),
      gestes: [[1.3, "sursaute"]],
    };
  };

  const feuDArtifice = (): Evenement => {
    const couleurs = [["#fbbf24", "#fff3c4"], ["#dc2626", "#fbbf24"], ["#3b82f6", "#bfe3f5"], ["#7c3aed", "#fbbf24"], ["#22a45a", "#fff3c4"]];
    const bord = droite();
    const tirs = Array.from({ length: 8 }, (_, i) => ({ t: 0.2 + i * 0.85, x: mele(TEXTE + 0.09, bord - 0.03, (i * 0.38 + 0.2) % 1), y: 0.17 + ((i * 0.31) % 1) * 0.17, c: couleurs[i % couleurs.length], r: 0.055 + ((i * 0.47) % 1) * 0.03 }));
    return {
      duree: 9,
      dessiner(t, couche) {
        if (couche !== "loin") return;
        for (const f of tirs) {
          const s = t - f.t;
          if (s < 0 || s > 2.5) continue;
          const haut = duPaysage(f.x, f.y);
          if (s < 0.7) {
            for (let i = 0; i < 6; i += 1) {
              const k = borne(s / 0.7 - i * 0.05, 0, 1);
              const p = entre2(duPaysage(f.x + 0.01, 0.55), haut, 1 - (1 - k) ** 2);
              losange(p.x, p.y, (7 - i) * unite() * 1.3, f.c[1], (1 - i / 6) * discret(p));
            }
            continue;
          }
          const k = (s - 0.7) / 1.8;
          const r = f.r * rep.paysage.l * (1 - (1 - k) ** 3);
          for (let i = 0; i < 28; i += 1) {
            const loin = i % 2 ? 1 : 0.58;
            const a = (i / 28) * Math.PI * 2;
            const x = haut.x + Math.cos(a) * r * loin;
            const y = haut.y + Math.sin(a) * r * loin + k * k * 40 * unite();
            losange(x, y, (i % 2 ? 13 : 9) * unite() * (1.1 - k * 0.6), f.c[i % 2], (1 - k) ** 0.8 * discret({ x, y }), a + Math.PI / 2);
          }
        }
      },
      regard(t) {
        const f = tirs.filter((q) => t > q.t + 0.3).pop();
        return f && t < 8 ? duPaysage(f.x, f.y) : null;
      },
      gestes: [[0.85, "sursaute"], [8.2, "queue_fretille"]],
    };
  };

  /** Une grappe de ballons monte derrière le renard et s'éloigne, sous une pluie de confettis. */
  const ballons = (): Evenement => {
    const duree = 10;
    const bord = droite();
    const lot = Array.from({ length: 9 }, (_, i) => ({ nom: ["ballon_orange", "ballon_bleu", "ballon_rose"][i % 3], x: mele(TEXTE + 0.1, bord - 0.03, (i * 0.62 + 0.08) % 1), part: i * 0.42, v: 0.9 + ((i * 0.37) % 1) * 0.35, e: 0.5 + ((i * 0.53) % 1) * 0.3 }));
    const place = (b: (typeof lot)[number], t: number) => duPaysage(b.x + Math.sin(t * 0.9 + b.part * 5) * 0.012, 0.78 - (t - b.part) * 0.135 * b.v);
    const confettis = Array.from({ length: 46 }, (_, i) => ({ x: mele(TEXTE + 0.04, bord, (i * 0.618) % 1), part: ((i * 0.37) % 1) * 4, v: 0.075 + ((i * 0.71) % 1) * 0.05, c: ["#fbbf24", "#ee3038", "#22a6b8", "#f27aa5", "#fff3c4"][i % 5] }));
    return {
      duree,
      dessiner(t, couche) {
        if (couche !== "loin") return;
        for (const b of lot) {
          if (t < b.part) continue;
          const p = place(b, t);
          objet(b.nom, { ...p, e: b.e * unite() * 1.5, a: Math.sin(t * 1.3 + b.part * 4) * 0.09, opacite: doux(t, b.part, b.part + 0.5) * doux(t, duree, duree - 1) * discret(p) });
        }
        for (const [i, c] of confettis.entries()) {
          const s = t - 1.2 - c.part;
          if (s < 0) continue;
          const p = duPaysage(c.x + Math.sin(s * 1.6 + i) * 0.006, -0.02 + s * c.v * 1.6);
          losange(p.x, p.y, (8 + (i % 3) * 2) * unite() * Math.max(0.25, Math.abs(Math.cos(s * 3 + i))), c.c, doux(t, duree, duree - 1.4) * discret(p), s * 1.4 + i);
        }
      },
      regard: (t) => (t > 0.7 && t < 7.5 ? place(lot[t < 4 ? 1 : 5], t) : null),
      gestes: [[0.6, "oreilles_se_dressent"], [8.6, "queue_fretille"]],
    };
  };

  /** Un flocon ou une feuille se pose sur la truffe ; le renard louche dessus, puis éternue. */
  const surLeNez = (nom: string, e: number): Evenement => ({
    duree: nom === "flocon" ? 10 : 8.4,
    dessiner(t, couche) {
      if (couche !== "devant") return;
      const n = nez();
      const k = borne(t / 3.6, 0, 1);
      const echelle = e * taille();
      if (t < 6.08) {
        const bal = Math.sin(t * 2.6) * (1 - k) * 150 * taille();
        const p = { x: n.x + bal + (1 - k) * 260 * taille(), y: n.y - (1 - k) * 1050 * taille() - 6 * taille() };
        objet(nom, { ...p, e: echelle, a: Math.sin(t * 2.6 + 0.6) * (1 - k) * 0.9 + (nom === "flocon" ? k * 2 : 1.35 * k), opacite: doux(t, 0, 0.5) * discret(p) });
      } else {
        const s = t - 6.08;
        const p = { x: n.x - s * 900 * taille(), y: n.y + (s * 260 + s * s * 260) * taille() };
        objet(nom, { ...p, e: echelle, a: s * 11, opacite: (1 - doux(s, 0.5, 1.2)) * discret(p) });
        for (let i = 0; i < 9; i += 1) losange(n.x + (Math.cos(i * 2.4) * 60 - 130) * s * 3 * taille(), n.y + (Math.sin(i * 2.4) * 60 + 60) * s * 3 * taille(), 9 * taille(), nom === "flocon" ? "#dcebf5" : "#f6ead2", borne(1 - s * 1.6, 0, 1));
      }
    },
    regard(t) {
      if (t > 0.6 && t < 3.3) {
        const n = nez();
        const k = t / 3.6;
        return { x: n.x + (1 - k) * 260 * taille(), y: n.y - (1 - k) * 1050 * taille() };
      }
      // Le bonhomme de neige trouve ça drôle.
      if (nom === "flocon" && t > 7.6 && t < 9.4) {
        if (salut < debut) salut = temps;
        return duRenard(120, 1250);
      }
      return null;
    },
    gestes: [[3.4, "louche"], [4.72, "eternue"]],
  });

  const papillon = (): Evenement => {
    const duree = 11;
    const chemin = (t: number): Point => {
      const n = nez();
      const vole = { x: Math.sin(t * 2.3) * 70 * taille(), y: Math.sin(t * 3.7) * 55 * taille() };
      const a = doux(t, 0, 4.4);
      const p = courbe([duPaysage(droite() + 0.04, 0.25), duRenard(1500, 250), duRenard(700, 150), duRenard(640, 620), { x: n.x, y: n.y - 26 * taille() }], a);
      const libre = 1 - doux(t, 3.6, 4.4) + doux(t, 7.4, 8);
      return entre2({ x: p.x + vole.x * libre, y: p.y + vole.y * libre }, duPaysage(droite() + 0.08, 0.1), doux(t, 7.4, duree - 0.3));
    };
    return {
      duree,
      dessiner(t, couche) {
        if (couche !== "devant") return;
        const p = chemin(t);
        const pose = t > 4.4 && t < 7.4;
        objet("papillon", { ...p, e: 1.25 * taille(), a: pose ? 0.12 : Math.sin(t * 2.3) * 0.35, opacite: discret(p) }, pose ? t * 0.35 : t);
      },
      regard: (t) => (t > 0.6 && (t < 4.2 || (t > 7.4 && t < 9.8)) ? chemin(t) : null),
      gestes: [[4.4, "louche"], [5.9, "louche"], [9.9, "queue_balance"]],
    };
  };

  const poisson = (): Evenement => {
    const duree = 10;
    const chemin = (t: number): Point => {
      const k = t / duree;
      const p = courbe([duRenard(1900, 700), duRenard(900, 420), duRenard(-250, 620), duRenard(-150, 1250), duRenard(900, 1230), duRenard(2100, 700)], k);
      return { x: p.x, y: p.y + Math.sin(t * 2.4) * 26 * taille() };
    };
    return {
      duree,
      dessiner(t, couche) {
        // Il passe derrière le renard, fait demi-tour, puis repasse devant.
        if ((couche === "loin") !== t < 4.6) return;
        const p = chemin(t);
        const q = chemin(t + 0.05);
        objet("poisson", { ...p, e: 1.5 * taille(), face: 1 - 2 * doux(t, 4.2, 5), a: borne((q.y - p.y) * 0.05, -0.35, 0.35) * (t < 4.6 ? -1 : 1), opacite: discret(p) });
      },
      regard: (t) => (t > 0.5 && t < 9 ? chemin(t) : null),
      gestes: [[4.4, "oreilles_pivotent"], [9.2, "cligne_deux_fois"]],
    };
  };

  const avion = (): Evenement => {
    const duree = 7.5;
    const chemin = (k: number): Point => {
      const bord = droite();
      const p = duPaysage(mele(bord + 0.08, TEXTE - 0.02, k), 0.36 - Math.sin(k * Math.PI) * 0.1);
      // Une boucle au passage de la lune.
      const a = doux(k, 0.36, 0.66) * Math.PI * 2;
      const r = rep.paysage.l * 0.045;
      return { x: p.x - Math.sin(a) * r * 1.3, y: p.y - (1 - Math.cos(a)) * r };
    };
    return {
      duree,
      dessiner: (t, couche) => couche === "loin" && suivre("avion", chemin, t / duree, 0.95 * unite()),
      regard: (t) => (t > 0.4 && t < 6.8 ? chemin(t / duree) : null),
      gestes: [[0.3, "oreilles_se_dressent"], [6.9, "cligne_deux_fois"]],
    };
  };

  const hirondelles = (): Evenement => {
    const duree = 7;
    const chemin = (i: number) => (k: number): Point => {
      const q = k * 1.35 - i * 0.09;
      return duPaysage(mele(droite() + 0.06, TEXTE - 0.03, q), 0.2 + i * 0.045 - Math.sin(q * 5 + i) * 0.09);
    };
    return {
      duree,
      dessiner(t, couche) {
        if (couche !== "loin") return;
        for (let i = 0; i < 4; i += 1) suivre("hirondelle", chemin(i), t / duree, (0.7 - i * 0.07) * unite(), 1, 0.7);
      },
      regard: (t) => (t > 0.5 && t < 5 ? chemin(1)(t / duree) : null),
      gestes: [[5.4, "queue_balance"]],
    };
  };

  const toque = (): Evenement => ({
    duree: 5,
    dessiner(t, couche) {
      if (couche !== "devant") return;
      const k = (t - 0.5) / 1.42;
      const e = taille();
      if (k > 0 && k < 1) {
        const p = duRenard(1051 + Math.sin(k * Math.PI) * 60, 370 - 4 * k * (1 - k) * 470);
        objet("toque", { ...p, e, a: k * Math.PI * 2 }, t);
      }
      const s = t - 0.55;
      if (s > 0) {
        const couleurs = ["#dc2626", "#fbbf24", "#3b82f6", "#22a45a", "#7c3aed", "#E4742B"];
        for (let i = 0; i < 46; i += 1) {
          const a = -Math.PI / 2 + (((i * 0.618) % 1) - 0.5) * 2.4;
          const v = 620 + ((i * 0.37) % 1) * 620;
          const frein = (1 - Math.exp(-s * 1.7)) / 1.7;
          const p = duRenard(1051 + Math.cos(a) * v * frein * 1.2 + Math.sin(s * 3 + i) * 24, 360 + Math.sin(a) * v * frein + 130 * s * s);
          losange(p.x, p.y, 15 * e, couleurs[i % couleurs.length], (1 - doux(s, 3, 4.3)) * discret(p), s * (3 + (i % 5)) + i);
        }
      }
    },
    gestes: [[0, "lance_la_tete"], [2.9, "queue_fretille"]],
    cache: (t) => (t > 0.5 && t < 1.92 ? "toque" : ""),
  });

  const EVENEMENTS: Record<Moment, () => Evenement> = {
    rentree: avion,
    automne: () => surLeNez("feuille_0", 1.7),
    halloween: chauvesSouris,
    anniversaire: ballons,
    noel: traineau,
    "nouvel-an": feuDArtifice,
    hiver: () => surLeNez("flocon", 1.5),
    "poisson-avril": poisson,
    printemps: papillon,
    "fin-annee": toque,
    ete: hirondelles,
  };

  /* ----- Neige, feuilles, pétales, lucioles ----- */
  const ambiance = (couche: Couche) => {
    const quoi = moment && AMBIANCE[moment];
    if (!quoi) return;
    const [genre, nombre] = quoi;
    if (genre === "lucioles" && !nuit) return;
    const u = unite();
    const gauche = rep.l < 800 ? 0 : duPaysage(TEXTE, 0).x;
    for (const g of grains.slice(0, nombre)) {
      if (g.devant !== (couche === "devant")) continue;
      if (genre === "lucioles") {
        const p = duPaysage(TEXTE + 0.05 + g.x * (droite() - TEXTE - 0.05) + Math.sin(temps * 0.4 * g.v + g.phase) * 0.02, 0.5 + g.y * 0.35 + Math.sin(temps * 0.6 * g.v + g.phase * 2) * 0.03);
        const eclat = Math.max(0, Math.sin(temps * 1.3 * g.v + g.phase)) ** 2;
        ctx.globalAlpha = 0.22 * eclat;
        ctx.fillStyle = "#fde68a";
        ctx.beginPath();
        ctx.arc(p.x, p.y, 15 * u * g.taille, 0, 7);
        ctx.fill();
        losange(p.x, p.y, 6 * u * g.taille, "#fff3c4", eclat);
        ctx.globalAlpha = 1;
        continue;
      }
      const vitesse = { neige: 0.055, feuilles: 0.085, petales: 0.06 }[genre] * g.v;
      const y = ((g.y + temps * vitesse) % 1) * (rep.h * 1.08) - rep.h * 0.04;
      const balance = Math.sin(temps * (genre === "neige" ? 0.7 : 1.4) * g.v + g.phase);
      const x = gauche + ((g.x + temps * 0.004 * g.v) % 1) * (rep.l - gauche) + balance * (genre === "neige" ? 22 : 46) * u;
      const opacite = discret({ x, y }) * (1 - doux(y, rep.h * 0.82, rep.h * 0.95));
      if (genre === "neige") {
        ctx.globalAlpha = opacite * 0.95;
        ctx.fillStyle = nuit ? "#e8f1f8" : g.i % 2 ? "#ffffff" : "#d3e3ee";
        ctx.beginPath();
        ctx.arc(x, y, (couche === "devant" ? 7.5 : 5) * g.taille * u * 1.3, 0, 7);
        ctx.fill();
        ctx.globalAlpha = 1;
      } else if (genre === "feuilles") objet(`feuille_${g.i % 3}`, { x, y, e: 0.42 * g.taille * u * 1.3, a: balance * 1.1 + g.phase, face: Math.cos(temps * 1.1 * g.v + g.phase), opacite });
      else losange(x, y, 9 * u * g.taille * 1.3, g.i % 2 ? "#f9c5d1" : "#fbe3e8", opacite, balance + g.phase);
    }
  };

  const ombre = (x: number, y: number, rx: number, ry: number) => {
    ctx.fillStyle = nuit ? "rgb(4 16 20 / 0.42)" : "rgb(20 52 40 / 0.24)";
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, 7);
    ctx.fill();
  };

  const auSol = () => {
    const nom = moment && AU_SOL[moment];
    const e = 1.12 * taille();
    const p = duRenard(80, 1554);
    if (moment === "automne") {
      for (let i = 0; i < 9; i += 1) {
        const q = duRenard(60 + ((i * 0.618) % 1) * 250, 1560 - (i % 3) * 14);
        if (q.x > 20) objet(`feuille_${i % 3}`, { ...q, e: 1.25 * taille(), a: 1.2 + i * 1.9 });
      }
    }
    if (!nom || p.x < 175 * e) return;
    ombre(p.x, p.y, 175 * e, 17 * e);
    if (nom === "citrouille" && nuit) {
      ctx.globalAlpha = 0.16 + 0.04 * Math.sin(temps * 9) + 0.03 * Math.sin(temps * 23);
      ctx.fillStyle = "#fbbf24";
      ctx.beginPath();
      ctx.arc(p.x, p.y - 105 * e, 230 * e, 0, 7);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    if (nom === "bonhomme" && temps - salut < 2.4) objet(nom, { ...p, e }, temps - salut, "salue");
    else objet(nom, { ...p, e });
  };

  /* ----- Renard ----- */
  /** Sous un chapeau, les oreilles s'écartent : chaque saison a son modèle de tête. */
  const tenue = (): EnCours[] => {
    const geste = renard.gestes.find((g) => g.nom === `tenue_${tenueDe(moment)}`);
    return geste ? [{ geste, t: 0, vitesse: 1, ampleur: 1, sens: 1 }] : [];
  };
  /** Regard : la tête et le cou se tournent vers la cible. */
  const regarder = (dt: number): EnCours => {
    const cible = evenement?.regard?.(temps - debut) ?? null;
    const tete = duRenard(1051, 690);
    const x = cible ? borne(Math.atan((cible.x - tete.x) / (900 * taille())), -0.32, 0.32) : 0;
    const y = cible ? borne(Math.atan((cible.y - tete.y) / (1100 * taille())), -0.25, 0.16) : 0;
    const k = 1 - Math.exp(-dt * 4.5);
    vue.x += (x - vue.x) * k;
    vue.y += (y - vue.y) * k;
    const r = (ax: number, ay: number) => [Math.sin(ax / 2) * 1e4, Math.sin(ay / 2) * 1e4, 0];
    const geste: Geste = {
      nom: "regard",
      voie: "tete",
      poids: 0,
      miroir: false,
      images: 1,
      pistes: { tete: { r: r(vue.y, vue.x) }, cou: { r: r(0, vue.x * 0.28), d: [vue.x * 160, 0] } },
    };
    return { geste, t: 0, vitesse: 1, ampleur: 1, sens: 1 };
  };

  /**
   * Bonnet, pompon, écharpe : un ressort tiré par le mouvement de leur point d'attache. Un geste brusque anime lui-même ce
   * qui pend (s'ébrouer, éternuer) : le ressort lui laisse la main, sinon il répondrait à contretemps.
   */
  const balancer = (dt: number, enCours: EnCours[]) => {
    for (const b of ballants) {
      const [omega, frein, gain] = b.os.souple!;
      const parent = matrices[b.os.parent];
      const ici = [matrices[b.i][3], Math.atan2(parent[4], parent[0])];
      if (b.avant && dt > 0) {
        const vx = borne((ici[0] - b.avant[0]) / dt, -900, 900);
        b.vitesse += (vx - b.vitesse) * (1 - Math.exp(-dt * 18));
        const mene = enCours.some((e) => e.geste.pistes[b.os.nom]);
        const cible = mene ? 0 : -gain * (ici[1] + b.vitesse * 0.0011);
        const amorti = mene ? 1 : frein;
        for (let t = 0; t < dt; t += 0.01) {
          b.elan += (omega * omega * (cible - b.angle) - 2 * amorti * omega * b.elan) * 0.01;
          b.angle += b.elan * 0.01;
        }
        b.angle = borne(b.angle, -0.55, 0.55);
      }
      b.avant = ici;
      angles[b.os.nom] = b.angle;
    }
  };

  const commencer = () => {
    if (!moment) return;
    evenement = EVENEMENTS[moment]();
    debut = temps;
    faits = 0;
  };

  return {
    placer(r: Repere) {
      rep = r;
    },
    regler(m: Moment | "", dansLaNuit: boolean) {
      if (m !== moment) {
        evenement = null;
        prochain = temps + 3.5;
      }
      moment = m;
      nuit = dansLaNuit;
    },
    /** Lance l'événement de la saison dès que la tête est libre. */
    evenement() {
      if (!evenement) prochain = temps;
    },
    enCours: () => !!evenement,
    jouer: (nom?: string) => jeu.jouer(nom),
    avancer(dt: number) {
      temps += dt;
      souffle.t = (souffle.t + dt) % dureeSouffle;
      if (evenement) {
        const t = temps - debut;
        const gestes = evenement.gestes ?? [];
        while (faits < gestes.length && t >= gestes[faits][0]) jeu.jouer(gestes[faits++][1]);
        if (t >= evenement.duree) {
          evenement = null;
          prochain = temps + 22 + hasard() * 20;
        }
      } else if (moment && temps >= prochain && jeu.libre()) commencer();
      const enCours = jeu.avancer(dt, !!evenement || temps >= prochain - 0.5);
      matrices = poser(renard, [souffle, ...tenue(), regarder(dt), ...enCours], angles);
      balancer(dt, enCours);
    },
    dessiner(sur: CanvasRenderingContext2D) {
      ctx = sur;
      auSol();
      ambiance("loin");
      evenement?.dessiner(temps - debut, "loin");
      const e = taille();
      const pied = duRenard(860, 1558);
      ombre(pied.x, pied.y, 540 * e, 30 * e);
      ctx.save();
      ctx.translate(rep.place.x, rep.place.y);
      ctx.scale(e, e);
      ctx.translate(-CADRE.x, -CADRE.y);
      peindre(ctx, composer(renard, matrices, tenueDe(moment), lumiere, evenement?.cache?.(temps - debut) ?? ""), 1 / e);
      ctx.restore();
      evenement?.dessiner(temps - debut, "devant");
      ambiance("devant");
    },
  };
}

export type Reglages = { saison?: Moment | ""; nuit?: boolean };

/**
 * Anime la scène dans ce canvas, qui couvre le paysage. `place` est la boîte du renard, `paysage` l'image
 * du décor, tous trois placés dans le même bloc positionné.
 * Tout s'arrête hors de l'écran ; si les animations sont réduites, le renard reste assis sans bouger.
 */
export function animer(canvas: HTMLCanvasElement, donnees: { renard: Donnees; objets: Record<string, Donnees> }, place: HTMLElement, paysage: HTMLElement, reglages: Reglages = {}) {
  const ctx = canvas.getContext("2d")!;
  const calme = window.matchMedia("(prefers-reduced-motion: reduce)");
  const scene = creerScene(donnees.renard, donnees.objets);
  let finesse = Math.min(2, window.devicePixelRatio || 1);
  let image = 0;
  let avant = 0;
  let visible = false;
  let arret = false;
  let lent = 0;

  const mesurer = () => {
    // Mesures dans le repère du bloc commun, avant toute transformation : le décor grandit pendant son arrivée,
    // et peut être retourné en miroir. getBoundingClientRect donnerait la taille à cet instant de l'animation.
    const c = { width: canvas.offsetWidth, height: canvas.offsetHeight };
    const boite = (e: HTMLElement) => ({ x: e.offsetLeft - canvas.offsetLeft, y: e.offsetTop - canvas.offsetTop, l: e.offsetWidth, h: e.offsetHeight });
    canvas.width = Math.max(1, Math.round(c.width * finesse));
    canvas.height = Math.max(1, Math.round(c.height * finesse));
    scene.placer({ l: c.width, h: c.height, place: boite(place), paysage: boite(paysage) });
  };
  const peindreTout = () => {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(finesse, 0, 0, finesse, 0, 0);
    scene.dessiner(ctx);
  };
  const tour = (t: number) => {
    image = 0;
    if (arret || !visible || calme.matches) return;
    const dt = avant ? (t - avant) / 1000 : 0;
    avant = t;
    // Poste lent : on dessine moins fin plutôt que de saccader.
    lent = dt > 0.028 ? lent + 1 : Math.max(0, lent - 0.5);
    if (lent > 40 && finesse > 0.75) {
      finesse = Math.max(0.75, finesse * 0.7);
      lent = 0;
      mesurer();
    }
    scene.avancer(Math.min(0.05, dt));
    peindreTout();
    image = requestAnimationFrame(tour);
  };
  const relancer = () => {
    avant = 0;
    if (!image && !calme.matches) image = requestAnimationFrame(tour);
    else if (calme.matches) peindreTout();
  };
  const ecran = new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (visible) relancer();
  });
  const taille = new ResizeObserver(() => {
    mesurer();
    peindreTout();
  });

  scene.regler(reglages.saison ?? "", !!reglages.nuit);
  mesurer();
  peindreTout();
  ecran.observe(canvas);
  taille.observe(canvas);
  taille.observe(place);
  calme.addEventListener("change", relancer);

  return {
    jouer: scene.jouer,
    evenement: scene.evenement,
    regler(r: Reglages) {
      scene.regler(r.saison ?? "", !!r.nuit);
      peindreTout();
    },
    pause(oui: boolean) {
      arret = oui;
      if (!oui) relancer();
    },
    detruire() {
      arret = true;
      cancelAnimationFrame(image);
      ecran.disconnect();
      taille.disconnect();
      calme.removeEventListener("change", relancer);
    },
  };
}
