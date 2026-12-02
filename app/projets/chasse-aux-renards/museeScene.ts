/**
 * Le musée 3D de la Chasse aux Ren'Arts : construction de la salle (murs, parquet, bancs, verrières),
 * accrochage des tableaux et petites textures dessinées (cartels, enseignes, halos des spots).
 * Rien ici ne dépend de React : Musee3D.tsx crée la scène et l'anime.
 */
import * as THREE from 'three';
import type { Piece, Room } from './pieces';

export const EYE = 1.62;
export const HALL_W = 9;
export const HALL_H = 5.2;
const SPACING = 4.8;
const CANVAS_H = 1.55;
const MAX_W = 2.7;
const HANG_Y = 1.72;

export type Theme = {
  dark: boolean;
  wall: string;
  ceiling: string;
  baseboard: string;
  floorTint: string;
  sky: string;
  ground: string;
  hemi: number;
  env: number;
  spot: string;
  spotOpacity: number;
  floorPool: number;
  skylight: string;
  paint: string;
  ink: string;
  inkSoft: string;
  accent: string;
  fog: string;
};

export const THEMES: Record<'light' | 'dark', Theme> = {
  light: {
    dark: false,
    wall: '#efe6d8',
    ceiling: '#f7f2ea',
    baseboard: '#d6c6ad',
    floorTint: '#ffffff',
    sky: '#fff8ee',
    ground: '#b08a62',
    hemi: 1.1,
    env: 0.55,
    spot: '#fff0d2',
    spotOpacity: 0.5,
    floorPool: 0.12,
    skylight: '#fffaf0',
    paint: '#ffffff',
    ink: '#14110e',
    inkSoft: '#5c564e',
    accent: '#ea580c',
    fog: '#efe6d8',
  },
  dark: {
    dark: true,
    wall: '#262d3a',
    ceiling: '#131821',
    baseboard: '#1a1f29',
    floorTint: '#7a6a5c',
    sky: '#8090b0',
    ground: '#2a2018',
    hemi: 0.32,
    env: 0.12,
    spot: '#ffd59a',
    spotOpacity: 0.95,
    floorPool: 0.32,
    skylight: '#2a3345',
    paint: '#efe9df',
    ink: '#f6f1ea',
    inkSoft: '#c4bdb3',
    accent: '#fb923c',
    fog: '#0c1017',
  },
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
  /** Toiles des tableaux, pour le lancer de rayons (userData.index). */
  canvases: THREE.Mesh[];
  /** Halos des spots, plus lumineux au survol. */
  glows: THREE.MeshBasicMaterial[];
  floor: THREE.Mesh;
  /** Charge les tableaux du plus proche au plus lointain ; onProgress(chargés, total). */
  loadPaintings: (onProgress: (done: number, total: number) => void) => void;
  dispose: () => void;
};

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

function parquetTexture() {
  const texture = canvasTexture(1024, 1024, (ctx) => {
    const rows = 8;
    const rowH = 1024 / rows;
    let seed = 7;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    };
    for (let r = 0; r < rows; r++) {
      let x = -rand() * 300;
      while (x < 1024) {
        const len = 260 + rand() * 340;
        const tone = 0.82 + rand() * 0.3;
        ctx.fillStyle = `rgb(${Math.round(186 * tone)}, ${Math.round(132 * tone)}, ${Math.round(84 * tone)})`;
        ctx.fillRect(x, r * rowH, len, rowH);
        // Veinage léger.
        ctx.strokeStyle = 'rgba(70, 40, 18, 0.08)';
        ctx.lineWidth = 2;
        for (let v = 0; v < 5; v++) {
          const y = r * rowH + 10 + rand() * (rowH - 20);
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.bezierCurveTo(x + len * 0.3, y + 6, x + len * 0.6, y - 6, x + len, y + 2);
          ctx.stroke();
        }
        ctx.fillStyle = 'rgba(40, 22, 10, 0.55)';
        ctx.fillRect(x, r * rowH, 3, rowH);
        x += len;
      }
      ctx.fillStyle = 'rgba(40, 22, 10, 0.6)';
      ctx.fillRect(0, r * rowH, 1024, 3);
    }
  });
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = 8;
  return texture;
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

function signTexture(lines: { text: string; size: number; color: string; bold?: boolean }[], font: string, width = 1400, height = 560) {
  return canvasTexture(width, height, (ctx) => {
    let y = 0;
    const total = lines.reduce((sum, l) => sum + l.size * 1.25, 0);
    y = (height - total) / 2;
    ctx.textAlign = 'center';
    for (const l of lines) {
      y += l.size;
      ctx.fillStyle = l.color;
      ctx.font = `${l.bold ? 'bold ' : ''}${l.size}px ${font}`;
      ctx.fillText(l.text, width / 2, y);
      y += l.size * 0.25;
    }
  });
}

/** Adresse de l'image optimisée par Next : un tableau de 4 Mo devient une image légère à la bonne taille. */
function textureUrl(src: string) {
  if (src.endsWith('.svg')) return src;
  return `/_next/image?url=${encodeURIComponent(src)}&w=1080&q=75`;
}

/* ---------- Construction de la salle ---------- */

const std = (color: string, extra: THREE.MeshStandardMaterialParameters = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness: 0.9, metalness: 0, ...extra });

function frameMaterial(style: Piece['frame']) {
  if (style === 'gold') return std('#d4a94f', { metalness: 0.9, roughness: 0.32 });
  if (style === 'black') return std('#15120f', { roughness: 0.45 });
  return std('#4b301d', { roughness: 0.55 });
}

export function buildHall(room: Room, theme: Theme, font: string): Hall {
  const group = new THREE.Group();
  const disposables: { dispose: () => void }[] = [];
  const keep = <T extends { dispose: () => void }>(item: T) => {
    disposables.push(item);
    return item;
  };

  const n = room.pieces.length;
  const slotsCount = Math.max(1, Math.ceil(n / 2));
  const length = slotsCount * SPACING + 10;
  const halfL = length / 2;
  const halfW = HALL_W / 2;

  /* Sol, murs, plafond. */
  const parquet = keep(parquetTexture());
  parquet.repeat.set(HALL_W / 1.5, length / 1.5);
  const floor = new THREE.Mesh(
    keep(new THREE.PlaneGeometry(HALL_W, length)),
    keep(std(theme.floorTint, { map: parquet, roughness: 0.55, metalness: 0.05 }))
  );
  floor.rotation.x = -Math.PI / 2;
  floor.name = 'sol';
  group.add(floor);

  const wallMat = keep(std(theme.wall, { roughness: 0.96 }));
  const sideGeo = keep(new THREE.PlaneGeometry(length, HALL_H));
  for (const side of [-1, 1]) {
    const wall = new THREE.Mesh(sideGeo, wallMat);
    wall.position.set(side * halfW, HALL_H / 2, 0);
    wall.rotation.y = side < 0 ? Math.PI / 2 : -Math.PI / 2;
    group.add(wall);
    // Plinthe et cimaise.
    const base = new THREE.Mesh(keep(new THREE.BoxGeometry(0.04, 0.16, length)), keep(std(theme.baseboard)));
    base.position.set(side * (halfW - 0.02), 0.08, 0);
    group.add(base);
    const rail = new THREE.Mesh(keep(new THREE.BoxGeometry(0.05, 0.035, length)), keep(std(theme.dark ? '#3a4252' : '#c9b89d')));
    rail.position.set(side * (halfW - 0.025), HALL_H - 0.9, 0);
    group.add(rail);
  }
  const endGeo = keep(new THREE.PlaneGeometry(HALL_W, HALL_H));
  for (const end of [-1, 1]) {
    const wall = new THREE.Mesh(endGeo, wallMat);
    wall.position.set(0, HALL_H / 2, end * halfL);
    wall.rotation.y = end < 0 ? 0 : Math.PI;
    group.add(wall);
    const base = new THREE.Mesh(keep(new THREE.BoxGeometry(HALL_W, 0.16, 0.04)), keep(std(theme.baseboard)));
    base.position.set(0, 0.08, end * (halfL - 0.02));
    group.add(base);
  }
  const ceiling = new THREE.Mesh(keep(new THREE.PlaneGeometry(HALL_W, length)), keep(std(theme.ceiling)));
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.y = HALL_H;
  group.add(ceiling);

  /* Verrières au plafond et bancs au milieu de la salle. */
  const skyMat = keep(new THREE.MeshBasicMaterial({ color: theme.skylight }));
  const skyGeo = keep(new THREE.BoxGeometry(1.6, 0.06, 2.6));
  const seatMat = keep(std('#7a5232', { roughness: 0.6 }));
  const legMat = keep(std('#2b2b2b', { roughness: 0.4, metalness: 0.6 }));
  const seatGeo = keep(new THREE.BoxGeometry(0.55, 0.07, 2));
  const legGeo = keep(new THREE.BoxGeometry(0.04, 0.42, 0.04));
  const blobMat = keep(new THREE.MeshBasicMaterial({ map: radialTexture(), color: '#000000', transparent: true, opacity: theme.dark ? 0.5 : 0.22, depthWrite: false }));
  for (let s = 0; s < slotsCount; s++) {
    const z = halfL - 5 - s * SPACING;
    const sky = new THREE.Mesh(skyGeo, skyMat);
    sky.position.set(0, HALL_H - 0.03, z);
    group.add(sky);
    if (s % 3 === 1) {
      const bench = new THREE.Group();
      const seat = new THREE.Mesh(seatGeo, seatMat);
      seat.position.y = 0.45;
      bench.add(seat);
      for (const dx of [-0.22, 0.22]) {
        for (const dz of [-0.88, 0.88]) {
          const leg = new THREE.Mesh(legGeo, legMat);
          leg.position.set(dx, 0.21, dz);
          bench.add(leg);
        }
      }
      const blob = new THREE.Mesh(keep(new THREE.PlaneGeometry(1.4, 2.8)), blobMat);
      blob.rotation.x = -Math.PI / 2;
      blob.position.y = 0.003;
      bench.add(blob);
      bench.position.set(0, 0, z - SPACING / 2);
      group.add(bench);
    }
  }

  /* Enseignes : le nom du musée à l'entrée, la salle au fond. */
  const entrance = new THREE.Mesh(
    keep(new THREE.PlaneGeometry(4.2, 1.68)),
    keep(
      new THREE.MeshBasicMaterial({
        map: keep(
          signTexture(
            [
              { text: 'LE MUSÉE DES ÉLÈVES', size: 56, color: theme.accent, bold: true },
              { text: "Chasse aux Ren'Arts", size: 150, color: theme.ink, bold: true },
            ],
            font
          )
        ),
        transparent: true,
      })
    )
  );
  entrance.position.set(0, 3.1, halfL - 0.02);
  entrance.rotation.y = Math.PI;
  group.add(entrance);

  const roomSign = new THREE.Mesh(
    keep(new THREE.PlaneGeometry(4.6, 1.84)),
    keep(
      new THREE.MeshBasicMaterial({
        map: keep(
          signTexture(
            [
              { text: `SALLE ${room.number}`, size: 60, color: theme.accent, bold: true },
              { text: room.name, size: 160, color: theme.ink, bold: true },
              { text: `Édition ${room.edition} · ${n} tableau${n > 1 ? 'x' : ''}`, size: 54, color: theme.inkSoft },
            ],
            font
          )
        ),
        transparent: true,
      })
    )
  );
  roomSign.position.set(0, 3.2, -halfL + 0.02);
  group.add(roomSign);

  // Le renard au pinceau, peint en grand sous l'enseigne du fond.
  const foxTexture = keep(new THREE.TextureLoader().load('/images/fox_chasse_renard.png'));
  foxTexture.colorSpace = THREE.SRGBColorSpace;
  const mural = new THREE.Mesh(
    keep(new THREE.PlaneGeometry(2.3, 2.3)),
    keep(new THREE.MeshBasicMaterial({ map: foxTexture, transparent: true, color: theme.dark ? '#d9d2c6' : '#ffffff' }))
  );
  mural.position.set(0, 1.25, -halfL + 0.03);
  group.add(mural);

  /* Les tableaux. */
  const slots: Slot[] = [];
  const canvases: THREE.Mesh[] = [];
  const glows: THREE.MeshBasicMaterial[] = [];
  const canvasMats: { mat: THREE.MeshBasicMaterial; src: string }[] = [];
  const matteMat = keep(std('#f5f0e7', { roughness: 0.95, emissive: '#f5f0e7', emissiveIntensity: theme.dark ? 0.12 : 0.4 }));
  const fixtureMat = keep(std('#1d1d1f', { roughness: 0.35, metalness: 0.7 }));
  const lensMat = keep(new THREE.MeshBasicMaterial({ color: theme.spot }));
  const fixtureGeo = keep(new THREE.CylinderGeometry(0.07, 0.11, 0.26, 16));
  const lensGeo = keep(new THREE.CircleGeometry(0.1, 16));

  room.pieces.forEach((piece, index) => {
    const side: -1 | 1 = index % 2 === 0 ? -1 : 1;
    const z = halfL - 5 - Math.floor(index / 2) * SPACING;
    let h = CANVAS_H;
    let w = h * piece.ratio;
    if (w > MAX_W) {
      w = MAX_W;
      h = w / piece.ratio;
    }
    const black = piece.frame === 'black';
    const margin = black ? 0.17 : 0.08;
    const ft = black ? 0.035 : 0.09;
    const outerW = w + 2 * margin + 2 * ft;
    const outerH = h + 2 * margin + 2 * ft;

    const art = new THREE.Group();
    art.position.set(side * (halfW - 0.01), HANG_Y, z);
    art.rotation.y = side < 0 ? Math.PI / 2 : -Math.PI / 2;

    // Halo du spot sur le mur, puis flaque de lumière au sol.
    const glowMat = keep(
      new THREE.MeshBasicMaterial({
        map: radialTexture(),
        color: theme.spot,
        transparent: true,
        opacity: theme.spotOpacity,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    glowMat.userData.base = theme.spotOpacity;
    glows.push(glowMat);
    const glow = new THREE.Mesh(keep(new THREE.PlaneGeometry(outerW * 2.1 + 0.6, outerH * 2.3 + 0.6)), glowMat);
    glow.position.set(0, 0.3, 0.004);
    art.add(glow);

    const frameMat = keep(frameMaterial(piece.frame));
    const bars: [number, number, number, number][] = [
      [0, (outerH - ft) / 2, outerW, ft],
      [0, -(outerH - ft) / 2, outerW, ft],
      [-(outerW - ft) / 2, 0, ft, outerH - 2 * ft],
      [(outerW - ft) / 2, 0, ft, outerH - 2 * ft],
    ];
    for (const [x, y, bw, bh] of bars) {
      const bar = new THREE.Mesh(keep(new THREE.BoxGeometry(bw, bh, 0.07)), frameMat);
      bar.position.set(x, y, 0.035);
      art.add(bar);
    }
    const matte = new THREE.Mesh(keep(new THREE.PlaneGeometry(outerW - 2 * ft, outerH - 2 * ft)), matteMat);
    matte.position.z = 0.02;
    art.add(matte);

    const canvasMat = keep(new THREE.MeshBasicMaterial({ color: '#d9cfbf', toneMapped: false }));
    canvasMats.push({ mat: canvasMat, src: piece.src });
    const canvas = new THREE.Mesh(keep(new THREE.PlaneGeometry(w, h)), canvasMat);
    canvas.position.z = 0.024;
    canvas.userData.index = index;
    art.add(canvas);
    canvases.push(canvas);

    // Cartel à droite du tableau.
    const cartel = new THREE.Mesh(
      keep(new THREE.PlaneGeometry(0.42, 0.24)),
      keep(new THREE.MeshBasicMaterial({ map: keep(cartelTexture(piece, font)), color: theme.dark ? '#d8d2c8' : '#ffffff', toneMapped: false }))
    );
    cartel.position.set(outerW / 2 + 0.42, -0.42, 0.01);
    art.add(cartel);
    group.add(art);

    // Spot accroché au plafond, tourné vers le tableau.
    const fixture = new THREE.Group();
    const body = new THREE.Mesh(fixtureGeo, fixtureMat);
    fixture.add(body);
    const lens = new THREE.Mesh(lensGeo, lensMat);
    lens.rotation.x = Math.PI / 2;
    lens.position.y = -0.131;
    fixture.add(lens);
    fixture.position.set(side * (halfW - 1.7), HALL_H - 0.35, z);
    fixture.rotation.z = side * -0.75;
    group.add(fixture);

    const pool = new THREE.Mesh(
      keep(new THREE.PlaneGeometry(outerW + 1.2, 1.6)),
      keep(
        new THREE.MeshBasicMaterial({
          map: radialTexture(),
          color: theme.spot,
          transparent: true,
          opacity: theme.floorPool,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      )
    );
    pool.rotation.x = -Math.PI / 2;
    pool.rotation.z = Math.PI / 2;
    pool.position.set(side * (halfW - 0.75), 0.004, z);
    group.add(pool);

    slots.push({
      piece,
      index,
      side,
      pos: new THREE.Vector3(side * (halfW - 0.01), HANG_Y, z),
      normal: new THREE.Vector3(-side, 0, 0),
      outerW,
      outerH,
    });
  });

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
