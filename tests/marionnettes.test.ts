import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { dureeDe, placer, type Marionnette } from '../components/home/renard/marionnette';

const dossier = 'public/images/accueil/lieux/';
const NIVEAUX = 'public/images/cours/renards/';
const dossierDe = (nom: string) => (nom.startsWith('niveau-') ? NIVEAUX : dossier);
const lire = (nom: string): Marionnette => JSON.parse(readFileSync(`${dossierDe(nom)}${nom}.json`, 'utf8'));
const points = (m: Marionnette) => new Float32Array(m.pieces.reduce((n, p) => n + p.points.length, 0));

/** Points d'une pièce à l'instant t. */
function piece(m: Marionnette, nom: string, t: number) {
  const tous = placer(m, t, points(m));
  let debut = 0;
  for (const p of m.pieces) {
    if (p.nom === nom) return Array.from({ length: p.points.length / 2 }, (_, i) => [tous[debut + 2 * i], tous[debut + 2 * i + 1]]);
    debut += p.points.length;
  }
  throw new Error(nom);
}
const hauteur = (p: number[][]) => Math.max(...p.map(([, y]) => y)) - Math.min(...p.map(([, y]) => y));

describe('marionnettes des activités', () => {
  for (const nom of ['affut', 'poule', 'enquetes', 'renarts', 'astronaute', 'dormeur', 'niveau-0', 'niveau-1', 'niveau-3', 'niveau-4']) {
    const m = lire(nom);

    it(`${nom} : pièces complètes, et au repos le dessin est intact`, () => {
      expect(existsSync(`${dossierDe(nom)}${m.texture}`)).toBe(true);
      if (!nom.startsWith('niveau-')) expect(existsSync(`${dossier}renard-${nom}.webp`)).toBe(true);
      for (const p of m.pieces) {
        expect(Math.max(...p.faces)).toBeLessThan(p.points.length / 2);
        expect(p.poids).toHaveLength(p.points.length / 2);
        for (const liens of p.poids) expect(liens.reduce((s, v, i) => s + (i % 2 ? v : 0), 0)).toBeCloseTo(1, 1);
      }
      const repos = placer({ ...m, gestes: [{ ...m.gestes[0], pistes: {} }] }, 0, points(m));
      m.pieces.flatMap((p) => p.points).forEach((v, i) => expect(Math.abs(repos[i] - v)).toBeLessThan(0.6));
    });

    it(`${nom} : la boucle se referme, sans saut`, () => {
      const [debut, fin] = [placer(m, 0, points(m)), placer(m, dureeDe(m), points(m))];
      let i = 0;
      for (const p of m.pieces) for (const v of p.points) {
        // Une goutte invisible peut attendre ailleurs.
        if (!/goutte|eclat/.test(p.nom)) expect(Math.abs(debut[i] - fin[i]) + 0 * v).toBeLessThan(1.5);
        i += 1;
      }
    });
  }

  it('chaque goutte part du bout de la coulure, tombe tout droit et finit dans la flaque', () => {
    const m = lire('renarts');
    let chutes = 0;
    let avant = 0;
    for (let k = 0; k < dureeDe(m) * m.ips; k += 1) {
      const goutte = piece(m, 'goutte', k / m.ips);
      const h = hauteur(goutte);
      if (h > 20 && avant <= 20) {
        chutes += 1;
        const bas = piece(m, 'coulure', k / m.ips).reduce((a, b) => (b[1] > a[1] ? b : a));
        const milieu = goutte.reduce((s, [x]) => s + x, 0) / goutte.length;
        expect(Math.abs(milieu - bas[0])).toBeLessThan(26);
        expect(Math.min(...goutte.map(([, y]) => y))).toBeLessThan(bas[1]);
        // Une demi-seconde plus tard, elle est au sol, à la verticale de son départ.
        const sol = piece(m, 'goutte', (k + 9) / m.ips);
        expect(Math.abs(sol.reduce((s, [x]) => s + x, 0) / sol.length - milieu)).toBeLessThan(4);
      }
      avant = h;
    }
    expect(chutes).toBe(3);
  });

  it('renards des niveaux : la tête a du relief et tourne, les pattes au sol ne glissent pas', () => {
    for (const [nom, x, y] of [['niveau-1', 1000, 250], ['niveau-3', 1200, 180]] as const) {
      const m = lire(nom);
      const corps = m.pieces.find((p) => p.nom === 'corps')!;
      expect(Math.max(...corps.z!)).toBeGreaterThan(40);
      const pres = (px: number, py: number) => {
        const d = corps.poids.map((_, i) => Math.hypot(corps.points[2 * i] - px, corps.points[2 * i + 1] - py));
        return d.indexOf(Math.min(...d));
      };
      const sol = corps.points.flatMap((v, i) => (i % 2 && v > m.taille[1] - 4 ? [(i - 1) / 2] : []));
      const [museau, repos] = [pres(x, y), piece(m, 'corps', 0)];
      let ecart = 0;
      for (let t = 0; t < dureeDe(m); t += 0.1) {
        const la = piece(m, 'corps', t);
        ecart = Math.max(ecart, Math.hypot(la[museau][0] - repos[museau][0], la[museau][1] - repos[museau][1]));
        // La patte avant de la Terminale se lève : seule elle quitte le sol.
        for (const i of sol) if (corps.points[2 * i] < 900) expect(Math.hypot(la[i][0] - repos[i][0], la[i][1] - repos[i][1]), nom).toBeLessThan(0.5);
      }
      expect(ecart).toBeGreaterThan(20);
    }
  });
});
