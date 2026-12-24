/*
 * Lecteur des marionnettes des activités (accueil). Le squelette, les pièces et l'animation viennent de Blender
 * (scripts/blender/renards_activites.py → public/images/accueil/lieux/<nom>.json). Chaque pièce est découpée selon les
 * formes du dessin et le porte comme texture : il reste aussi net que l'original, et ses facettes ne se tordent pas.
 */
import { poser, type Donnees } from "./pantin";

type Piece = {
  nom: string;
  /** x, y de chaque point, en pixels du dessin. */
  points: number[];
  /** Avancée de chaque point vers le regard : une tête en relief tourne vraiment. À plat sans elle. */
  z?: number[];
  /** Triangles : numéros de points, trois par trois. */
  faces: number[];
  /** Pour chaque point : os, part, os, part… */
  poids: number[][];
  /** Pièce d'une seule couleur, prise en ce point du dessin (paupière, tache). */
  uni?: number[];
  /** Décalage dans la texture : le dessous repeint, sous une pièce qui bouge. */
  decale?: number;
};
export type Marionnette = Pick<Donnees, "ips" | "os" | "gestes"> & { taille: [number, number]; texture: string; hauteurTexture: number; pieces: Piece[] };

/** Marge autour du dessin, en part de sa largeur : une queue ou une oreille peut en sortir. */
export const MARGE = 0.12;

export const dureeDe = (m: Marionnette) => (m.gestes[0].images - 1) / m.ips;

/** Place de tous les points à l'instant `t` de la boucle : x, y vers le bas, en pixels du dessin. */
export function placer(m: Marionnette, t: number, sortie: Float32Array) {
  const matrices = poser({ ...m, formes: [] }, [{ geste: m.gestes[0], t, vitesse: 1, ampleur: 1, sens: 1 }]);
  let n = 0;
  for (const piece of m.pieces) {
    piece.poids.forEach((liens, i) => {
      const [x, y] = [piece.points[2 * i], -piece.points[2 * i + 1]];
      let [px, py] = [0, 0];
      for (let k = 0; k < liens.length; k += 2) {
        const o = matrices[liens[k]];
        const pivot = m.os[liens[k]].pivot;
        const [u, v, w] = [x - pivot[0], y - pivot[1], (piece.z?.[i] ?? pivot[2]) - pivot[2]];
        px += liens[k + 1] * (o[0] * u + o[1] * v + o[2] * w + o[3]);
        py += liens[k + 1] * (o[4] * u + o[5] * v + o[6] * w + o[7]);
      }
      sortie[n] = px;
      sortie[n + 1] = -py;
      n += 2;
    });
  }
  return sortie;
}

const SOMMETS = "attribute vec2 p;attribute vec2 u;uniform vec4 k;varying vec2 v;void main(){v=u;gl_Position=vec4(p*k.xy+k.zw,0.,1.);}";
const PIXELS = "precision mediump float;varying vec2 v;uniform sampler2D i;void main(){gl_FragColor=texture2D(i,v);}";

/**
 * Anime une marionnette dans son canvas, qui dépasse le dessin de MARGE de chaque côté.
 * Toutes suivent la même horloge : la poule réagit au renard au bon moment. Avec `debut` (en secondes), la boucle part
 * de sa première image, identique au dessin fixe qu'elle remplace.
 * Renvoie `null` si l'appareil ne sait pas faire : l'image fixe reste alors en place.
 */
export function animerMarionnette(canvas: HTMLCanvasElement, texture: HTMLImageElement, m: Marionnette, debut = 0) {
  const gl = canvas.getContext("webgl2", { premultipliedAlpha: true, antialias: true });
  if (!gl) return null;
  const [L, H] = m.taille;

  const programme = gl.createProgram()!;
  for (const [type, code] of [[gl.VERTEX_SHADER, SOMMETS], [gl.FRAGMENT_SHADER, PIXELS]] as const) {
    const morceau = gl.createShader(type)!;
    gl.shaderSource(morceau, code);
    gl.compileShader(morceau);
    gl.attachShader(programme, morceau);
  }
  gl.linkProgram(programme);
  if (!gl.getProgramParameter(programme, gl.LINK_STATUS)) return null;
  gl.useProgram(programme);

  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, texture);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  // Les pièces à la suite, de l'arrière vers l'avant : l'ordre des triangles suffit.
  const dessin: number[] = [];
  const faces: number[] = [];
  for (const { points, faces: triangles, uni, decale = 0 } of m.pieces) {
    const debut = dessin.length / 2;
    for (let i = 0; i < points.length; i += 2) {
      const [x, y] = uni ?? [points[i], points[i + 1]];
      dessin.push(x / L, (y + decale) / m.hauteurTexture);
    }
    for (const f of triangles) faces.push(debut + f);
  }
  const points = new Float32Array(dessin.length);
  const poserTampon = (attribut: string, donnees: Float32Array, usage: number) => {
    const tampon = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, tampon);
    gl.bufferData(gl.ARRAY_BUFFER, donnees, usage);
    const place = gl.getAttribLocation(programme, attribut);
    gl.enableVertexAttribArray(place);
    gl.vertexAttribPointer(place, 2, gl.FLOAT, false, 0, 0);
    return tampon;
  };
  poserTampon("u", new Float32Array(dessin), gl.STATIC_DRAW);
  const tampon = poserTampon("p", points, gl.DYNAMIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(faces), gl.STATIC_DRAW);
  const marge = MARGE * L;
  gl.uniform4f(gl.getUniformLocation(programme, "k"), 2 / (L + 2 * marge), -2 / (H + 2 * marge), -L / (L + 2 * marge), H / (H + 2 * marge));

  const duree = dureeDe(m);
  let demande = 0;
  let visible = false;

  const dessiner = (instant = performance.now() / 1000 - debut) => {
    placer(m, instant % duree, points);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.bindBuffer(gl.ARRAY_BUFFER, tampon);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, points);
    gl.drawElements(gl.TRIANGLES, faces.length, gl.UNSIGNED_SHORT, 0);
  };
  const tour = () => {
    demande = 0;
    if (!visible) return;
    dessiner();
    demande = requestAnimationFrame(tour);
  };
  const taille = new ResizeObserver(() => {
    const finesse = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.max(1, Math.round(canvas.offsetWidth * finesse));
    canvas.height = Math.max(1, Math.round(canvas.offsetHeight * finesse));
    dessiner();
  });
  const ecran = new IntersectionObserver(([entree]) => {
    visible = entree.isIntersecting;
    if (visible && !demande) demande = requestAnimationFrame(tour);
  });
  taille.observe(canvas);
  ecran.observe(canvas);

  return {
    /** Montre un instant précis de la boucle (contrôle image par image). */
    montrer: dessiner,
    detruire() {
      visible = false;
      cancelAnimationFrame(demande);
      taille.disconnect();
      ecran.disconnect();
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
}
