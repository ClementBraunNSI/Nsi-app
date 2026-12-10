import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { PAREFEU_DEFAUT, type Projet } from '../sim/projet';
import { CATALOGUE } from '../logiciels/types';
import { FICHES } from './tutoriel';

const publicDir = fileURLToPath(new URL('../../public', import.meta.url));

describe('tutoriel', () => {
  it('une fiche par composant de la palette et par logiciel, identifiants uniques, icônes présentes', () => {
    expect(new Set(FICHES.map((f) => f.id)).size).toBe(FICHES.length);
    for (const type of ['ordinateur', 'portable', 'switch', 'routeur', 'domestique', 'modem']) expect(FICHES.some((f) => f.id === type), type).toBe(true);
    for (const l of CATALOGUE) expect(FICHES.some((f) => f.id === l.id), l.id).toBe(true);
    for (const f of FICHES) if (f.icone) expect(existsSync(`${publicDir}${f.icone}`), f.icone).toBe(true);
  });

  // Chaque essai avec un réseau d'exemple est rejoué : il échoue avant les réglages demandés (quand il y en a),
  // et aboutit après.
  for (const f of FICHES.filter((x) => x.exemple && x.verifier)) {
    it(`essai « ${f.nom} »`, async () => {
      const projet = f.exemple!();
      // Pare-feu : la page s'affiche avant qu'il soit actif (première étape de l'essai), voir le test plus bas.
      if (f.appliquer) {
        if (f.id !== 'parefeu') expect(await f.verifier!(projet), 'avant les réglages').toBe(false);
        f.appliquer(projet);
      }
      expect(await f.verifier!(projet)).toBe(true);
    });
  }

  it('pare-feu : actif sans règle, la page ne passe plus', async () => {
    const f = FICHES.find((x) => x.id === 'parefeu')!;
    const projet: Projet = f.exemple!();
    // Sans pare-feu actif, la page s'affiche (première étape de l'essai).
    f.appliquer!(projet);
    const serveur = projet.noeuds.find((n) => n.id === 'w')!;
    serveur.logiciels.parefeu = { ...PAREFEU_DEFAUT(), actif: false };
    expect(await f.verifier!(projet)).toBe(true);
    serveur.logiciels.parefeu = { ...PAREFEU_DEFAUT(), actif: true };
    expect(await f.verifier!(projet)).toBe(false);
  });

  it('les autres exemples se construisent', () => {
    for (const f of FICHES.filter((x) => x.exemple)) {
      const projet = f.exemple!();
      expect(projet.noeuds.length, f.id).toBeGreaterThan(1);
      for (const c of projet.cables) for (const bout of [c.a, c.b]) expect(projet.noeuds.find((n) => n.id === bout.noeud)?.cartes.some((k) => k.id === bout.carte), `${f.id} ${c.id}`).toBe(true);
    }
  });
});
