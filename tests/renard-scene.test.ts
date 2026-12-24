import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import { animer, creerScene, OBJETS, type Moment, type Repere } from '../components/home/renard/scene';
import { SEASONS } from '../lib/seasons';

const lire = (nom: string) => JSON.parse(readFileSync(`public/images/accueil/${nom}.json`, 'utf8'));
const renard = lire('renard-anime');
const objets = Object.fromEntries([...new Set(Object.values(OBJETS).flat())].map((nom) => [nom, lire(`decors/${nom}`)]));
const ordinateur: Repere = { l: 1440, h: 846, place: { x: 960, y: 200, l: 420, h: 550 }, paysage: { x: -329, y: -36, l: 2059, h: 882 } };
const telephone: Repere = { l: 390, h: 760, place: { x: 80, y: 320, l: 304, h: 398 }, paysage: { x: -800, y: 150, l: 1430, h: 613 } };

/** Faux canvas : compte les points tracés, retient le plus à gauche des points visibles, et refuse les nombres impossibles. */
function toile() {
  const vu = { points: 0, gauche: Infinity };
  const pile: { m: number[]; a: number }[] = [];
  let m = [1, 0, 0, 1, 0, 0];
  let a = 1;
  const par = (n: number[]) => {
    if (!n.every(Number.isFinite)) throw new Error(`transformation impossible : ${n}`);
    m = [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3], m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]];
  };
  const point = (x: number, y: number) => {
    if (!Number.isFinite(x + y) || !Number.isFinite(a)) throw new Error('point impossible');
    vu.points += 1;
    if (a > 0.05) vu.gauche = Math.min(vu.gauche, m[0] * x + m[2] * y + m[4]);
  };
  const ctx = {
    save: () => pile.push({ m, a }),
    restore: () => ({ m, a } = pile.pop()!),
    translate: (x: number, y: number) => par([1, 0, 0, 1, x, y]),
    rotate: (r: number) => par([Math.cos(r), Math.sin(r), -Math.sin(r), Math.cos(r), 0, 0]),
    scale: (x: number, y: number) => par([x, 0, 0, y, 0, 0]),
    beginPath() {}, closePath() {}, fill() {}, stroke() {},
    moveTo: point, lineTo: point,
    arc: (x: number, y: number, r: number) => (r < 0 ? point(NaN, 0) : point(x, y)),
    ellipse: (x: number, y: number) => point(x, y),
    set globalAlpha(v: number) { a = v; },
    get globalAlpha() { return a; },
    lineJoin: '', lineWidth: 1, fillStyle: '', strokeStyle: '',
  };
  return { ctx: ctx as unknown as CanvasRenderingContext2D, vu, pile };
}

describe('scène de l’accueil au fil de l’année', () => {
  it.each(SEASONS.map((s) => s.id as Moment))('%s : l’événement se déroule en entier, sans déborder sur le texte', (moment) => {
    for (const [repere, nuit] of [[ordinateur, false], [telephone, true]] as const) {
      let graine = 11;
      const scene = creerScene(renard, objets, () => (graine = (graine * 16807) % 2147483647) / 2147483647);
      scene.placer(repere);
      scene.regler(moment, nuit);
      let images = 0;
      for (let i = 0; i < 30 * 17; i += 1) {
        scene.avancer(1 / 30);
        if (scene.enCours()) images += 1;
        if (i % 3) continue;
        const t = toile();
        scene.dessiner(t.ctx);
        expect(t.pile.length).toBe(0);
        // Le titre et la connexion occupent la gauche de l'écran d'ordinateur.
        if (repere === ordinateur) expect(t.vu.gauche).toBeGreaterThan(600);
      }
      expect(images).toBeGreaterThan(30 * 4);
      expect(scene.enCours()).toBe(false);
    }
  });

  it('sans saison, le renard reste seul et ne lance aucun événement', () => {
    const scene = creerScene(renard, objets);
    scene.placer(ordinateur);
    scene.regler('', false);
    scene.evenement();
    for (let i = 0; i < 300; i += 1) scene.avancer(1 / 30);
    const t = toile();
    scene.dessiner(t.ctx);
    expect(t.vu.points).toBeGreaterThan(200);
  });

  it("mesure la taille réelle du canvas, pas celle qu'il a pendant l'animation d'arrivée", () => {
    vi.stubGlobal('window', { matchMedia: () => ({ matches: true, addEventListener() {}, removeEventListener() {} }), devicePixelRatio: 1 });
    vi.stubGlobal('cancelAnimationFrame', () => undefined);
    const observateur = class { observe() {} disconnect() {} };
    vi.stubGlobal('IntersectionObserver', observateur);
    vi.stubGlobal('ResizeObserver', observateur);
    const { place, paysage, l, h } = ordinateur;
    const bloc = (b: { x: number; y: number; l: number; h: number }) => ({ offsetLeft: b.x, offsetTop: b.y, offsetWidth: b.l, offsetHeight: b.h }) as HTMLElement;
    const t = toile();
    const ctx = Object.assign(t.ctx, { setTransform() {}, clearRect() {} });
    // Au tout début de l'arrivée, le canvas est affiché à 60 % de sa taille.
    const canvas = Object.assign(bloc({ x: 0, y: 0, l, h }), { width: 0, height: 0, getContext: () => ctx, getBoundingClientRect: () => ({ width: l * 0.6, height: h * 0.6 }) });
    animer(canvas as unknown as HTMLCanvasElement, { renard, objets }, bloc(place), bloc(paysage), { saison: 'noel' }).detruire();
    expect([canvas.width, canvas.height]).toEqual([l, h]);
    vi.unstubAllGlobals();
  });
});
