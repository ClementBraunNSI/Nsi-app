import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { composer, contour, creerHasard, dureeDe, eclairer, poser, type Donnees, type EnCours } from '../components/home/renard/pantin';

const d = JSON.parse(readFileSync('public/images/accueil/renard-anime.json', 'utf8')) as Donnees;
const jeu = (geste: string, t: number, sens: 1 | -1 = 1): EnCours => ({ geste: d.gestes.find((g) => g.nom === geste)!, t, vitesse: 1, ampleur: 1, sens });
const dessin = (enCours: EnCours[]) => {
  const m = poser(d, enCours);
  return d.formes.flatMap((f) => contour(d, f, m));
};
const repos = d.formes.flatMap((f) => f.poids.flatMap((_, i) => [f.points[i * 3], -f.points[i * 3 + 1], f.points[i * 3 + 2]]));
const ecart = (a: number[], b: number[]) => Math.max(...a.map((v, i) => Math.abs(v - b[i])));

describe('renard animé de l’accueil', () => {
  it('garde au repos exactement le dessin d’origine', () => {
    expect(ecart(dessin([]), repos)).toBeLessThan(0.05);
  });

  it.each(d.gestes.filter((g) => g.voie !== 'fond' && g.voie !== 'tenue').map((g) => g.nom))('%s : part du repos, y revient, bouge sans secousse ni pieds qui glissent', (nom) => {
    const geste = jeu(nom, 0).geste;
    const duree = dureeDe(d, geste);
    for (const sens of geste.miroir ? ([1, -1] as const) : ([1] as const)) {
      expect(ecart(dessin([jeu(nom, 0, sens)]), repos)).toBeLessThan(0.6);
      expect(ecart(dessin([jeu(nom, duree, sens)]), repos)).toBeLessThan(0.6);
      let avant = repos;
      let plus = 0;
      for (let t = 0; t <= duree; t += 1 / 30) {
        const ici = dessin([jeu(nom, t, sens)]);
        expect(ici.every(Number.isFinite)).toBe(true);
        // Aucun point ne saute de plus de 130 pixels du dessin (sur 1410) en un trentième de seconde.
        expect(ecart(ici, avant)).toBeLessThan(130);
        plus = Math.max(plus, ecart(ici, repos));
        avant = ici;
      }
      expect(plus).toBeGreaterThan(4);
    }
  });

  it('ferme les yeux sans les faire disparaître ni sortir de leur orbite', () => {
    const lumiere = eclairer(d);
    for (const cote of ['g', 'd']) {
      const oeil = d.formes.find((f) => f.nom === `oeil_${cote}`)!;
      const orbite = d.formes.find((f) => f.nom === `paupiere_${cote}`)!;
      for (const t of [0, 0.05, 0.1, 0.14]) {
        const m = poser(d, [jeu('cligne', t)]);
        const [o, p] = [contour(d, oeil, m), contour(d, orbite, m)];
        const bornes = (c: number[], k: number) => [Math.min(...c.filter((_, i) => i % 3 === k)), Math.max(...c.filter((_, i) => i % 3 === k))];
        for (const k of [0, 1]) {
          expect(bornes(o, k)[0]).toBeGreaterThanOrEqual(bornes(p, k)[0] - 0.5);
          expect(bornes(o, k)[1]).toBeLessThanOrEqual(bornes(p, k)[1] + 0.5);
        }
        // Peint après l'orbite, donc visible.
        const peints = composer(d, m, '', lumiere).map((f) => f.points.join());
        expect(peints.lastIndexOf(o.join())).toBeGreaterThan(peints.indexOf(p.join()));
        expect(peints.indexOf(p.join())).toBeGreaterThanOrEqual(0);
      }
    }
  });

  it('enchaîne les gestes au hasard, sans mêler deux gestes d’une même voie', () => {
    let graine = 7;
    const hasard = creerHasard(d, () => (graine = (graine * 16807) % 2147483647) / 2147483647);
    const vus = new Map<string, number>();
    const scenes: string[] = [];
    let avant = new Set<EnCours>();
    for (let i = 0; i < 60 * 60 * 10; i += 1) {
      const actifs = hasard.avancer(1 / 60);
      const voies = actifs.map((e) => e.geste.voie);
      expect(new Set(voies).size).toBe(voies.length);
      if (voies.includes('scene')) expect(voies.length).toBe(1);
      expect(voies).not.toContain('evenement');
      for (const e of actifs) {
        if (avant.has(e)) continue;
        vus.set(e.geste.nom, (vus.get(e.geste.nom) ?? 0) + 1);
        if (e.geste.voie === 'scene') scenes.push(e.geste.nom);
      }
      avant = new Set(actifs);
    }
    expect(vus.size).toBe(d.gestes.filter((g) => !['fond', 'evenement', 'tenue'].includes(g.voie)).length);
    scenes.forEach((nom, i) => i && expect(nom).not.toBe(scenes[i - 1]));
    expect(scenes.length).toBeGreaterThan(25);
  });
});
