import { describe, expect, it } from 'vitest';
import { lirePlage } from './adresses';
import { ecrire, recopier } from './classeur';
import { evaluer, MISSIONS } from './missions';

const mission = (id: string) => MISSIONS.find((m) => m.id === id)!;
const premierEchec = (id: string, modifier: (c: ReturnType<ReturnType<typeof mission>['depart']>) => void) => {
  const c = mission(id).depart();
  modifier(c);
  return evaluer(mission(id), c).find((r) => !r.ok)?.message ?? null;
};

describe('missions de Boulier', () => {
  it('douze missions, identifiants uniques', () => {
    expect(MISSIONS).toHaveLength(12);
    expect(new Set(MISSIONS.map((m) => m.id)).size).toBe(12);
  });

  for (const m of MISSIONS) {
    it(`${m.id} : le départ n’est pas réussi, la solution l’est`, () => {
      const depart = m.depart();
      expect(evaluer(m, depart).some((r) => !r.ok)).toBe(true);
      const solution = m.depart();
      m.corriger(solution);
      const resultats = evaluer(m, solution);
      expect(resultats.filter((r) => !r.ok), m.id).toEqual([]);
    });
  }

  it('repère un total tapé à la main', () => {
    expect(premierEchec('total-courses', (c) => ecrire(c.feuilles[0], 'B8', '20,6'))).toContain('formule');
  });

  it('repère le « $ » oublié', () => {
    const message = premierEchec('budget-sortie', (c) => {
      ecrire(c.feuilles[0], 'C4', '=B4/B1');
      recopier(c.feuilles[0], lirePlage('C4')!, lirePlage('C4:C8')!);
    });
    expect(message).toMatch(/#DIV\/0!|B1/);
  });

  it('repère > à la place de >=', () => {
    const c = mission('badges-robotique').depart();
    ecrire(c.feuilles[0], 'C2', '=SI(B2>50;"Badge obtenu";"Encore un effort")');
    recopier(c.feuilles[0], lirePlage('C2')!, lirePlage('C2:C9')!);
    const r = evaluer(mission('badges-robotique'), c);
    expect(r.find((x) => !x.ok)?.message).toContain('C4 affiche « Encore un effort » au lieu de « Badge obtenu » (50 points)');
  });

  it('repère un tri sur une seule colonne', () => {
    const message = premierEchec('tournoi', (c) => {
      const f = c.feuilles[0];
      const points = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((l) => f.cellules[`D${l}`].s).sort((a, b) => Number(b) - Number(a));
      points.forEach((p, i) => ecrire(f, `D${i + 2}`, p));
    });
    expect(message).toContain('une seule colonne');
  });
});
