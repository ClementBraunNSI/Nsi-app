/**
 * Le musée 3D de la Chasse aux Ren'Arts : assemblage de la salle à partir des modèles Blender
 * (scripts/blender/musee.py), accrochage des tableaux, cartels et bannières.
 * La lumière est calculée d'avance, de jour et de nuit : le site ne fait que l'afficher.
 * Rien ici ne dépend de React : Musee3D.tsx crée la scène et l'anime.
 */
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { Piece, Room } from './pieces';
import type { Box } from './museePlan';

export const EYE = 1.62;
export const HALL_W = 10;
/** Une travée porte deux tableaux face à face ; les bouts sont le vestibule et la grande baie. */
export const BAY = 4.8;
export const END = 3;
const CANVAS_H = 1.5;
const MAX_W = 2.35;
const HANG_Y = 1.98;
const DIR = '/images/chasse/musee';

type Rgb = [number, number, number];
/** Couleurs des murs, une par salle (valeurs linéaires, comme dans Blender). */
const PAINT: Record<number, { mur: Rgb; boiserie: Rgb; caisson: Rgb; banner: string }> = {
  1: { mur: [0.2, 0.34, 0.27], boiserie: [0.3, 0.4, 0.33], caisson: [0.5, 0.58, 0.5], banner: '#17402f' },
  2: { mur: [0.48, 0.17, 0.1], boiserie: [0.56, 0.3, 0.2], caisson: [0.66, 0.52, 0.42], banner: '#6e2413' },
  3: { mur: [0.11, 0.2, 0.36], boiserie: [0.22, 0.31, 0.44], caisson: [0.48, 0.55, 0.64], banner: '#15294a' },
};
const FIXED: Record<string, Rgb> = {
  sol: [1, 1, 1],
  pierre: [0.62, 0.58, 0.5],
  moulure: [0.84, 0.8, 0.72],
  laiton: [0.78, 0.55, 0.22],
  metal: [0.1, 0.13, 0.12],
  bois: [0.34, 0.19, 0.1],
};

export type Theme = { dark: boolean; env: number; sky: string; ground: string; hemi: number; paint: string; night: Rgb };
export const THEMES: Record<'light' | 'dark', Theme> = {
  light: { dark: false, env: 0.6, sky: '#f4f8ff', ground: '#c9a27a', hemi: 1.7, paint: '#ffffff', night: [1, 1, 1] },
  dark: { dark: true, env: 0.18, sky: '#8f9cc4', ground: '#5a4330', hemi: 0.75, paint: '#efe9df', night: [0.16, 0.24, 0.44] },
};

export type Slot = {
  piece: Piece;
  index: number;
  /** -1 : mur de gauche, 1 : mur de droite. */
  side: -1 | 1;
  /** Centre du tableau, posé sur le mur. */
  pos: THREE.Vector3;
  /** Vers l'intérieur de la salle. */
  normal: THREE.Vector3;
  outerW: number;
  outerH: number;
};

export type Hall = {
  group: THREE.Group;
  length: number;
  slots: Slot[];
  /** Bancs, statues et plantes : le visiteur et le renard les contournent. */
  obstacles: Box[];
  /** Toiles des tableaux, pour le lancer de rayons (userData.index). */
  canvases: THREE.Mesh[];
  /** Halos autour des tableaux, allumés au survol. */
  glows: THREE.MeshBasicMaterial[];
  floor: THREE.Mesh;
  /** Charge les tableaux du plus proche au plus lointain ; onProgress(chargés, total). */
  loadPaintings: (onProgress: (done: number, total: number) => void) => void;
  dispose: () => void;
};

/* ---------- Modèles et lumière (chargés une fois pour toute la page) ---------- */

type Module = 'travee' | 'fond' | 'entree';
export type Museum = { parts: Map<string, THREE.Object3D>; gains: Record<string, number>; lights: Map<string, THREE.Texture> };
let museumPromise: Promise<Museum> | null = null;

export function loadMuseum() {
  if (!museumPromise) {
    museumPromise = Promise.all([
      new GLTFLoader().loadAsync(`${DIR}/musee.glb`),
      fetch(`${DIR}/lumiere.json`).then((r) => r.json() as Promise<Record<string, number>>),
    ]).then(([gltf, gains]) => {
      const parts = new Map(gltf.scene.children.map((child) => [child.name, child]));
      // Couleurs d'origine de la forêt, relues à chaque changement de thème.
      const colors = new Map<string, THREE.Color>();
      parts.get('foret')?.traverse((child) => {
        const material = (child as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined;
        if (material?.color) colors.set(material.name, material.color.clone());
      });
      const woods = parts.get('foret');
      if (woods) woods.userData.colors = colors;
      return { parts, gains, lights: new Map<string, THREE.Texture>() };
    });
    museumPromise.catch(() => {
      museumPromise = null;
    });
  }
  return museumPromise;
}

/** Lumière des trois modules, de jour ou de nuit. */
export async function loadLight(museum: Museum, dark: boolean) {
  const loader = new THREE.TextureLoader();
  await Promise.all(
    (['travee', 'fond', 'entree'] as Module[]).map(async (name) => {
      const key = `${name}_${dark ? 'nuit' : 'jour'}`;
      if (museum.lights.has(key)) return;
      const texture = await loader.loadAsync(`${DIR}/${key}.webp`);
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.flipY = false;
      texture.channel = 1;
      texture.anisotropy = 4;
      museum.lights.set(key, texture);
    })
  );
}

/* ---------- Textures dessinées ---------- */

function canvasTexture(width: number, height: number, draw: (ctx: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (ctx) draw(ctx);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

let radial: THREE.Texture | null = null;
function radialTexture() {
  if (!radial) {
    radial = canvasTexture(256, 256, (ctx) => {
      const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
      g.addColorStop(0, 'rgba(255,255,255,1)');
      g.addColorStop(0.35, 'rgba(255,255,255,0.55)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 256, 256);
    });
  }
  return radial;
}

/** Parquet en point de Hongrie : quatre bandes, raccord dans les deux sens. */
function parquetTexture() {
  const texture = canvasTexture(1024, 1024, (ctx) => {
    let seed = 7;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    };
    const band = 256;
    const plank = 64;
    for (let c = 0; c < 4; c++) {
      const tones = Array.from({ length: 16 }, () => 0.84 + rand() * 0.26);
      const rise = c % 2 ? band * 0.75 : -band * 0.75;
      for (let i = -6; i < 22; i++) {
        const y = i * plank;
        const tone = tones[((i % 16) + 16) % 16];
        ctx.beginPath();
        ctx.moveTo(c * band, y);
        ctx.lineTo((c + 1) * band, y + rise);
        ctx.lineTo((c + 1) * band, y + rise + plank);
        ctx.lineTo(c * band, y + plank);
        ctx.closePath();
        ctx.fillStyle = `rgb(${Math.round(196 * tone)}, ${Math.round(142 * tone)}, ${Math.round(92 * tone)})`;
        ctx.fill();
        ctx.strokeStyle = 'rgba(70, 38, 16, 0.42)';
        ctx.lineWidth = 2.5;
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(60, 32, 14, 0.4)';
      ctx.fillRect(c * band - 1.5, 0, 3, 1024);
    }
  });
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(1 / 2.2, 1 / 2.2);
  texture.anisotropy = 8;
  return texture;
}

/** Ciel derrière la verrière et la baie : dégradé, étoiles la nuit. */
function skyTexture(dark: boolean) {
  return canvasTexture(512, 512, (ctx) => {
    const g = ctx.createLinearGradient(0, 0, 0, 512);
    const stops = dark
      ? [[0, '#070d20'], [0.3, '#111d3d'], [0.5, '#33496f'], [1, '#33496f']]
      : [[0, '#79b7e6'], [0.3, '#b7daf0'], [0.5, '#f6efdc'], [1, '#f6efdc']];
    stops.forEach(([at, color]) => g.addColorStop(at as number, color as string));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 512);
    if (!dark) return;
    let seed = 11;
    const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 170; i++) {
      ctx.fillStyle = `rgba(255, 250, 230, ${0.35 + rand() * 0.6})`;
      ctx.fillRect(rand() * 512, rand() * 225, 1, 1);
    }
  });
}

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, maxLines: number) {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let line = '';
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
      if (lines.length === maxLines) break;
    } else {
      line = test;
    }
  }
  if (lines.length < maxLines && line) lines.push(line);
  if (lines.length === maxLines && words.join(' ') !== lines.join(' ')) {
    let last = lines[maxLines - 1];
    while (ctx.measureText(`${last}…`).width > maxWidth && last.length > 1) last = last.slice(0, -1);
    lines[maxLines - 1] = `${last}…`;
  }
  return lines;
}

function cartelTexture(piece: Piece, font: string) {
  return canvasTexture(560, 320, (ctx) => {
    ctx.fillStyle = '#fbf8f2';
    ctx.fillRect(0, 0, 560, 320);
    ctx.fillStyle = '#ea580c';
    ctx.fillRect(36, 40, 6, 76);
    ctx.fillStyle = '#14110e';
    ctx.font = `bold 40px ${font}`;
    const title = wrapLines(ctx, piece.title, 470, 2);
    title.forEach((l, i) => ctx.fillText(l, 60, 76 + i * 46));
    ctx.fillStyle = '#5c564e';
    ctx.font = `30px ${font}`;
    const y = 76 + title.length * 46 + 16;
    ctx.fillText(piece.artist, 60, y);
    ctx.font = `24px ${font}`;
    ctx.fillStyle = '#8a8278';
    wrapLines(ctx, piece.original, 470, 2).forEach((l, i) => ctx.fillText(l, 60, y + 44 + i * 30));
  });
}

function titleTexture(font: string) {
  return canvasTexture(1400, 420, (ctx) => {
    ctx.textAlign = 'center';
    ctx.fillStyle = '#f4c98a';
    ctx.font = `600 52px ${font}`;
    ctx.fillText('LE MUSÉE DES ÉLÈVES', 700, 120);
    ctx.fillStyle = '#fbf5e6';
    ctx.font = `600 150px ${font}`;
    ctx.fillText("Chasse aux Ren'Arts", 700, 290);
  });
}

/** Bannière tendue de part et d'autre de la baie. */
function bannerTexture(font: string, color: string, small: string, big: string, foot: string) {
  return canvasTexture(512, 1100, (ctx) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(512, 0);
    ctx.lineTo(512, 1000);
    ctx.lineTo(256, 1100);
    ctx.lineTo(0, 1000);
    ctx.fill();
    ctx.strokeStyle = '#e2b56a';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(30, 0);
    ctx.lineTo(30, 978);
    ctx.lineTo(256, 1064);
    ctx.lineTo(482, 978);
    ctx.lineTo(482, 0);
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#f4c98a';
    ctx.font = `600 44px ${font}`;
    ctx.fillText(small, 256, 250, 420);
    ctx.fillStyle = '#fbf5e6';
    let size = big.length < 3 ? 330 : 92;
    ctx.font = `600 ${size}px ${font}`;
    const words = big.length < 3 ? [big] : wrapLines(ctx, big, 410, 3);
    while (words.some((w) => ctx.measureText(w).width > 410) && size > 40) ctx.font = `600 ${(size -= 4)}px ${font}`;
    words.forEach((w, i) => ctx.fillText(w, 256, (big.length < 3 ? 590 : 480) + i * size * 1.1));
    ctx.fillStyle = '#d9cbb0';
    ctx.font = `500 40px ${font}`;
    ctx.fillText(foot, 256, 860, 420);
  });
}

/** Adresse de l'image optimisée par Next : un tableau de 4 Mo devient une image légère à la bonne taille. */
function textureUrl(src: string) {
  if (src.endsWith('.svg')) return src;
  return `/_next/image?url=${encodeURIComponent(src)}&w=1080&q=75`;
}

/* ---------- Construction de la salle ---------- */

const rgb = (c: Rgb) => new THREE.Color().setRGB(...c, THREE.LinearSRGBColorSpace);
const FRAME = {
  wood: { part: 'cadre_bois', width: 0.135, margin: 0.07, lip: 0.03 },
  gold: { part: 'cadre_or', width: 0.172, margin: 0.05, lip: 0.026 },
  black: { part: 'cadre_noir', width: 0.034, margin: 0.17, lip: 0.045 },
} as const;

export function buildHall(room: Room, theme: Theme, font: string, museum: Museum): Hall {
  const group = new THREE.Group();
  const disposables: { dispose: () => void }[] = [];
  const keep = <T extends { dispose: () => void }>(item: T) => {
    disposables.push(item);
    return item;
  };
  const paint = PAINT[room.number] ?? PAINT[1];
  const n = room.pieces.length;
  const bays = Math.max(1, Math.ceil(n / 2));
  const length = bays * BAY + 2 * END;
  const halfL = length / 2;
  const halfW = HALL_W / 2;
  const bayZ = (i: number) => halfL - END - BAY / 2 - i * BAY;

  /* Travées, vestibule et baie : couleur × lumière calculée. */
  const parquet = keep(parquetTexture());
  const lampMat = keep(new THREE.MeshBasicMaterial({ color: '#fff0cf' }));
  const surfaces = (name: Module) => {
    const key = `${name}_${theme.dark ? 'nuit' : 'jour'}`;
    const made = new Map<string, THREE.Material>();
    return (material: string) => {
      if (material === 'lampe') return lampMat;
      if (!made.has(material)) {
        const color = paint[material as 'mur' | 'boiserie' | 'caisson'] ?? FIXED[material] ?? [1, 1, 1];
        made.set(
          material,
          keep(
            new THREE.MeshBasicMaterial({
              color: rgb(color as Rgb),
              map: material === 'sol' ? parquet : null,
              lightMap: museum.lights.get(key) ?? null,
              lightMapIntensity: Math.PI * (museum.gains[key] ?? 1),
              side: THREE.DoubleSide,
            })
          )
        );
      }
      return made.get(material)!;
    };
  };
  const place = (name: string, z: number, turn = 0, material?: (name: string) => THREE.Material, x = 0, y = 0) => {
    const source = museum.parts.get(name);
    if (!source) return null;
    const object = source.clone(true);
    object.position.set(x, y, z);
    object.rotation.set(0, turn, 0);
    object.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (mesh.isMesh && material) mesh.material = material((mesh.material as THREE.Material).name);
    });
    group.add(object);
    return object;
  };
  const bayPaint = surfaces('travee');
  for (let i = 0; i < bays; i++) place('travee', bayZ(i), 0, bayPaint);
  place('entree', halfL - END / 2, Math.PI, surfaces('entree'));
  place('fond', -halfL + END / 2, 0, surfaces('fond'));

  /* Dehors : ciel, astre, collines et sapins derrière la baie. */
  const sky = new THREE.Mesh(
    keep(new THREE.SphereGeometry(90, 32, 24)),
    keep(new THREE.MeshBasicMaterial({ map: keep(skyTexture(theme.dark)), side: THREE.BackSide, depthWrite: false }))
  );
  group.add(sky);
  const disc = new THREE.Mesh(keep(new THREE.CircleGeometry(3.4, 48)), keep(new THREE.MeshBasicMaterial({ color: theme.dark ? '#e6e3c4' : '#ffe9b4' })));
  disc.position.set(3.2, 6.2, -halfL - 40);
  group.add(disc);
  const woods = new Map<string, THREE.Material>();
  place('foret', -halfL, 0, (name) => {
    if (!woods.has(name)) {
      const base = (museum.parts.get('foret')?.userData.colors as Map<string, THREE.Color> | undefined)?.get(name);
      const color = (base ?? new THREE.Color('#4c7a5a')).clone().multiply(rgb(theme.night));
      woods.set(name, keep(new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide })));
    }
    return woods.get(name)!;
  });

  /* Mobilier, posé entre deux travées pour laisser libre le recul devant les tableaux. */
  const obstacles: Box[] = [];
  const furniture: Record<string, THREE.Material> = {
    bois: keep(new THREE.MeshStandardMaterial({ color: '#8a5a37', roughness: 0.55 })),
    mur: keep(new THREE.MeshStandardMaterial({ color: rgb(paint.mur), roughness: 0.8 })),
    laiton: keep(new THREE.MeshStandardMaterial({ color: '#c08a3e', roughness: 0.38, metalness: 0.75 })),
    moulure: keep(new THREE.MeshStandardMaterial({ color: '#ece4d4', roughness: 0.7 })),
    pierre: keep(new THREE.MeshStandardMaterial({ color: '#c9bfae', roughness: 0.85 })),
    boiserie: keep(new THREE.MeshStandardMaterial({ color: '#4f7a5c', roughness: 0.85 })),
  };
  const bronze = keep(new THREE.MeshStandardMaterial({ color: '#a9713a', roughness: 0.42, metalness: 0.7 }));
  const blob = keep(
    new THREE.MeshBasicMaterial({ map: radialTexture(), color: '#1c120a', transparent: true, opacity: theme.dark ? 0.55 : 0.4, depthWrite: false })
  );
  const shadow = (x: number, z: number, w: number, d: number) => {
    const mesh = new THREE.Mesh(keep(new THREE.PlaneGeometry(w, d)), blob);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(x, 0.004, z);
    group.add(mesh);
  };
  const dress = (name: string) => furniture[name] ?? furniture.moulure;
  for (let i = 0; i + 1 < bays; i++) {
    const z = (bayZ(i) + bayZ(i + 1)) / 2;
    if (i % 2 === 0) {
      place('banc', z, 0, dress);
      shadow(0, z, 1.5, 3.1);
      obstacles.push({ x: 0, z, hx: 0.34, hz: 1.07 });
    } else {
      place('socle', z, 0, dress);
      place('statue', z, 0, () => bronze, 0, 0.97);
      shadow(0, z, 1.9, 1.9);
      obstacles.push({ x: 0, z, hx: 0.47, hz: 0.47 });
    }
  }
  for (const x of [-3.75, 3.75]) {
    place('laurier', -halfL + 0.75, x, dress, x);
    shadow(x, -halfL + 0.75, 1.1, 1.1);
    obstacles.push({ x, z: -halfL + 0.75, hx: 0.3, hz: 0.3 });
  }

  /* Titre au-dessus de la porte, bannières de part et d'autre de la baie. */
  const panel = (texture: THREE.Texture, w: number, h: number, x: number, y: number, z: number, turn = 0) => {
    const mesh = new THREE.Mesh(
      keep(new THREE.PlaneGeometry(w, h)),
      keep(new THREE.MeshBasicMaterial({ map: keep(texture), transparent: true, color: theme.dark ? '#b9b2a6' : '#ffffff' }))
    );
    mesh.position.set(x, y, z);
    mesh.rotation.y = turn;
    group.add(mesh);
  };
  panel(titleTexture(font), 4.4, 1.32, 0, 5.15, halfL - 0.03, Math.PI);
  panel(bannerTexture(font, paint.banner, 'SALLE', String(room.number), `${n} tableau${n > 1 ? 'x' : ''}`), 0.86, 1.85, -3.78, 3.02, -halfL + 0.06);
  panel(bannerTexture(font, paint.banner, 'ÉDITION', room.name, room.edition), 0.86, 1.85, 3.78, 3.02, -halfL + 0.06);

  /* Les tableaux. */
  const slots: Slot[] = [];
  const canvases: THREE.Mesh[] = [];
  const glows: THREE.MeshBasicMaterial[] = [];
  const canvasMats: { mat: THREE.MeshBasicMaterial; src: string }[] = [];
  const matteMat = keep(new THREE.MeshBasicMaterial({ color: theme.dark ? '#cfc8ba' : '#f7f2e8' }));
  const frameMats = {
    wood: keep(new THREE.MeshStandardMaterial({ color: '#7a4a2a', roughness: 0.5 })),
    gold: keep(new THREE.MeshStandardMaterial({ color: '#d9a94a', roughness: 0.34, metalness: 0.8 })),
    black: keep(new THREE.MeshStandardMaterial({ color: '#1b1917', roughness: 0.4 })),
  };
  const frameShadow = keep(
    canvasTexture(256, 256, (ctx) => {
      ctx.filter = 'blur(18px)';
      ctx.fillStyle = '#fff';
      ctx.fillRect(40, 40, 176, 176);
    })
  );
  const shadowMat = keep(new THREE.MeshBasicMaterial({ map: frameShadow, color: '#0c0805', transparent: true, opacity: theme.dark ? 0.6 : 0.42, depthWrite: false }));

  /** Cadre à la taille du tableau : les angles gardent leur forme, seuls les côtés s'allongent. */
  const frameGeometry = (style: Piece['frame'], w: number, h: number) => {
    let mesh: THREE.Mesh | null = null;
    museum.parts.get(FRAME[style].part)?.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) mesh ??= child as THREE.Mesh;
    });
    if (!mesh) return null;
    const geometry = keep((mesh as THREE.Mesh).geometry.clone());
    const at = geometry.getAttribute('position');
    for (let i = 0; i < at.count; i++) {
      const x = at.getX(i);
      const y = at.getY(i);
      at.setXY(i, Math.abs(x) > 0.4 ? x + Math.sign(x) * (w / 2 - 0.5) : x, Math.abs(y) > 0.4 ? y + Math.sign(y) * (h / 2 - 0.5) : y);
    }
    return geometry;
  };

  room.pieces.forEach((piece, index) => {
    const side: -1 | 1 = index % 2 === 0 ? -1 : 1;
    const z = bayZ(Math.floor(index / 2));
    let h = CANVAS_H;
    let w = h * piece.ratio;
    if (w > MAX_W) {
      w = MAX_W;
      h = w / piece.ratio;
    }
    const { width: band, margin, lip } = FRAME[piece.frame];
    const openW = w + 2 * margin;
    const openH = h + 2 * margin;
    const outerW = openW + 2 * band;
    const outerH = openH + 2 * band;

    const art = new THREE.Group();
    art.position.set(side * (halfW - 0.045), HANG_Y, z);
    art.rotation.y = side < 0 ? Math.PI / 2 : -Math.PI / 2;

    const dark = new THREE.Mesh(keep(new THREE.PlaneGeometry(outerW * 1.42, outerH * 1.42)), shadowMat);
    dark.position.set(0, -0.07, 0.001);
    art.add(dark);
    const glowMat = keep(
      new THREE.MeshBasicMaterial({ map: radialTexture(), color: '#ffdca4', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    glowMat.userData.base = 0;
    glows.push(glowMat);
    const glow = new THREE.Mesh(keep(new THREE.PlaneGeometry(outerW * 1.9, outerH * 1.9)), glowMat);
    glow.position.z = 0.002;
    art.add(glow);

    const geometry = frameGeometry(piece.frame, openW, openH);
    if (geometry) art.add(new THREE.Mesh(geometry, frameMats[piece.frame]));
    const matte = new THREE.Mesh(keep(new THREE.PlaneGeometry(openW, openH)), matteMat);
    matte.position.z = lip - 0.003; // au ras du cadre : pas de mur visible entre les deux
    art.add(matte);

    const canvasMat = keep(new THREE.MeshBasicMaterial({ color: '#d9cfbf', toneMapped: false }));
    canvasMats.push({ mat: canvasMat, src: piece.src });
    const canvas = new THREE.Mesh(keep(new THREE.PlaneGeometry(w, h)), canvasMat);
    canvas.position.z = lip + 0.004;
    canvas.userData.index = index;
    art.add(canvas);
    canvases.push(canvas);

    // Cartel à droite du tableau.
    const cartel = new THREE.Mesh(
      keep(new THREE.PlaneGeometry(0.37, 0.211)),
      keep(new THREE.MeshBasicMaterial({ map: keep(cartelTexture(piece, font)), color: theme.dark ? '#d8d2c8' : '#ffffff', toneMapped: false }))
    );
    cartel.position.set(outerW / 2 + 0.29, -0.5, 0.012);
    art.add(cartel);
    group.add(art);

    slots.push({
      piece,
      index,
      side,
      pos: new THREE.Vector3(side * (halfW - 0.045), HANG_Y, z),
      normal: new THREE.Vector3(-side, 0, 0),
      outerW,
      outerH,
    });
  });

  // Sol invisible, pour savoir où le visiteur a cliqué.
  const floor = new THREE.Mesh(keep(new THREE.PlaneGeometry(HALL_W, length)), keep(new THREE.MeshBasicMaterial({ visible: false })));
  floor.rotation.x = -Math.PI / 2;
  floor.name = 'sol';
  group.add(floor);

  const loader = new THREE.TextureLoader();
  let cancelled = false;
  const loadPaintings = (onProgress: (done: number, total: number) => void) => {
    let done = 0;
    const total = canvasMats.length;
    onProgress(0, total);
    // Six téléchargements à la fois, du premier tableau au dernier.
    let next = 0;
    const startOne = () => {
      if (cancelled || next >= canvasMats.length) return;
      const { mat, src } = canvasMats[next++];
      loader.load(
        textureUrl(src),
        (texture) => {
          if (cancelled) {
            texture.dispose();
            return;
          }
          texture.colorSpace = THREE.SRGBColorSpace;
          texture.anisotropy = 8;
          mat.map = texture;
          mat.color.set(theme.paint);
          mat.needsUpdate = true;
          disposables.push(texture);
          onProgress(++done, total);
          startOne();
        },
        undefined,
        () => {
          onProgress(++done, total);
          startOne();
        }
      );
    };
    for (let i = 0; i < 6; i++) startOne();
  };

  return {
    group,
    length,
    slots,
    obstacles,
    canvases,
    glows,
    floor,
    loadPaintings,
    dispose: () => {
      cancelled = true;
      for (const item of disposables) item.dispose();
    },
  };
}
