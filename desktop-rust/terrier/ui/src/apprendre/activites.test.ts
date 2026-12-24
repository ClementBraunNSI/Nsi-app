// Chaque activité : le réseau de départ ne passe pas la vérification, une solution la passe ; le message explique
// le premier écart.

import { describe, expect, it } from 'vitest';
import { normaliser } from '../sim/projet';
import { ACTIVITES, NIVEAUX } from './activites';
import { diagnostiquer } from './diagnostic';
import { NOTIONS } from './notions';

const activite = (id: string) => ACTIVITES.find((a) => a.id === id)!;
const noeud = (projet: ReturnType<typeof activite>['depart'] extends () => infer P ? P : never, id: string) => projet.noeuds.find((n) => n.id === id)!;

describe('activités', () => {
  it('ont des identifiants uniques et un réseau de départ valide', () => {
    expect(new Set(ACTIVITES.map((a) => a.id)).size).toBe(ACTIVITES.length);
    for (const a of ACTIVITES) expect(() => normaliser(JSON.parse(JSON.stringify(a.depart())))).not.toThrow();
  });

  for (const a of ACTIVITES) {
    it(`${a.titre} : le départ échoue, la solution réussit`, async () => {
      const depart = await a.verifier(a.depart());
      expect(depart.ok, depart.message).toBe(false);
      expect(depart.message.length).toBeGreaterThan(10);
      const projet = a.depart();
      const reponses = a.corriger(projet) ?? {};
      expect(Object.keys(reponses).sort()).toEqual((a.questions ?? []).map((q) => q.id).sort());
      const solution = await a.verifier(projet, reponses);
      expect(solution.ok, solution.message).toBe(true);
      // Le réseau enregistré puis rouvert (activité reprise plus tard) passe aussi.
      const repris = await a.verifier(normaliser(JSON.parse(JSON.stringify(projet))), reponses);
      expect(repris.ok, repris.message).toBe(true);
    }, 60_000);
  }

  it('se suivent par niveau puis par thème, avec une notion qui existe', () => {
    const rangs = ACTIVITES.map((a) => NIVEAUX.indexOf(a.niveau));
    expect(rangs).toEqual([...rangs].sort((a, b) => a - b));
    for (const niveau of NIVEAUX) {
      const themes = ACTIVITES.filter((a) => a.niveau === niveau).map((a) => a.theme);
      const suites = themes.filter((t, i) => t !== themes[i - 1]);
      expect(new Set(suites).size, `${niveau} : ${suites.join(', ')}`).toBe(suites.length);
    }
    for (const a of ACTIVITES) expect(NOTIONS.some((n) => n.id === a.notion), a.id).toBe(true);
  });

  it('une réponse proposée au choix figure dans la liste', () => {
    for (const a of ACTIVITES.filter((x) => x.questions)) {
      const reponses = a.corriger(a.depart()) as Record<string, string>;
      for (const q of a.questions!) if (q.type === 'choix') expect(q.choix, `${a.id} ${q.id}`).toContain(reponses[q.id]);
    }
  });
});

describe('messages', () => {
  it('relier deux ordinateurs : il manque un câble', async () => {
    expect((await activite('premier-reseau').verifier(activite('premier-reseau').depart())).message).toContain('ne sont pas reliés');
  });

  it('passerelle : absente, puis hors du réseau, puis le retour', async () => {
    const a = activite('passerelle');
    const projet = a.depart();
    expect((await a.verifier(projet)).message).toContain('a besoin d\'une passerelle');
    noeud(projet, 'a').passerelle = '192.168.2.1';
    expect((await a.verifier(projet)).message).toContain('n\'est pas dans son réseau');
    noeud(projet, 'a').passerelle = '192.168.1.1';
    expect((await a.verifier(projet)).message).toContain('L\'aller est bon, mais pas le retour');
  });

  it('tables de routage : la route manquante est nommée', async () => {
    const a = activite('table-routage');
    expect((await a.verifier(a.depart())).message).toContain('R2 ne connaît aucune route vers le réseau 192.168.3.0/24');
  });

  it('OSPF : il faut OSPF partout', async () => {
    const a = activite('ospf');
    const projet = a.depart();
    noeud(projet, 'r1').routage = { auto: true, routes: [], protocole: 'rip' };
    expect((await a.verifier(projet)).message).toContain('n\'a pas le routage automatique');
  });

  it('panne : les routes ajoutées à la main restent prioritaires', async () => {
    const a = activite('panne');
    const projet = a.depart();
    for (const r of projet.noeuds.filter((n) => n.type === 'routeur')) r.routage = { ...r.routage, auto: true, protocole: 'rip' };
    expect((await a.verifier(projet)).message).toContain('routes ajoutées à la main');
  });

  it('diagnostic : adresse en double', () => {
    const projet = activite('meme-reseau').depart();
    noeud(projet, 'b').cartes[0].ip = '192.168.1.10';
    expect(diagnostiquer(projet, noeud(projet, 'a'), '192.168.1.10')).toContain('Deux machines ont la même adresse');
    const autre = activite('passerelle').depart();
    noeud(autre, 'c').cartes[0].ip = '192.168.1.10';
    expect(diagnostiquer(autre, noeud(autre, 'b'), '192.168.1.10')).toContain('Deux machines ont la même adresse');
  });
});
