import { describe, expect, it } from 'vitest';
import { lirePlage } from './adresses';
import { Calcul } from './calcul';
import { ecrire, recopier, styler, type Classeur } from './classeur';
import { DEFIS } from './defis';
import { trier } from './operations';

const defi = (id: string) => DEFIS.find((d) => d.id === id)!;

/** Classeur de départ du défi, modifié comme le ferait un élève. */
function resolu(id: string, agir: (c: Classeur) => void): Classeur {
  const c = defi(id).depart();
  agir(c);
  return c;
}
const feuille = (c: Classeur) => c.feuilles[0];
const poser = (c: Classeur, cle: string, s: string) => ecrire(feuille(c), cle, s);
const recopie = (c: Classeur, source: string, cible: string) => recopier(feuille(c), lirePlage(source)!, lirePlage(cible)!);

describe('défis de Boulier', () => {
  it('aucun défi n’est réussi au départ', () => {
    for (const d of DEFIS) expect(d.verifier(d.depart()), d.id).not.toBeNull();
  });

  it('identifiants uniques', () => {
    expect(new Set(DEFIS.map((d) => d.id)).size).toBe(DEFIS.length);
  });

  it('somme : la formule passe, le nombre tapé non', () => {
    expect(defi('somme').verifier(resolu('somme', (c) => poser(c, 'B8', '=SOMME(B2:B7)')))).toBeNull();
    expect(defi('somme').verifier(resolu('somme', (c) => poser(c, 'B8', '990')))).toMatch(/écrit à la main/);
    expect(defi('somme').verifier(resolu('somme', (c) => poser(c, 'B8', '=SOMME(B2:B6)')))).toMatch(/pas le résultat/);
    expect(defi('somme').verifier(resolu('somme', (c) => poser(c, 'B8', '=B2+B3+B4+B5+B6+B7')))).toMatch(/SOMME/);
  });

  it('statistiques', () => {
    const c = resolu('statistiques', (x) => {
      poser(x, 'B10', '=MOYENNE(B2:B9)');
      poser(x, 'B11', '=MAX(B2:B9)');
      poser(x, 'B12', '=min(b2:b9)');
    });
    expect(defi('statistiques').verifier(c)).toBeNull();
  });

  it('recopie et référence absolue', () => {
    expect(defi('recopie').verifier(resolu('recopie', (c) => {
      poser(c, 'D2', '=B2*C2');
      recopie(c, 'D2', 'D2:D7');
    }))).toBeNull();
    expect(defi('recopie').verifier(resolu('recopie', (c) => poser(c, 'D2', '=B2*C2')))).toMatch(/D3 est vide/);

    const sansDollar = resolu('absolue', (c) => {
      poser(c, 'C2', '=B2/B6');
      recopie(c, 'C2', 'C2:C5');
    });
    expect(defi('absolue').verifier(sansDollar)).toMatch(/C3/);
    const juste = resolu('absolue', (c) => {
      poser(c, 'C2', '=B2/$B$6');
      recopie(c, 'C2', 'C2:C5');
    });
    expect(defi('absolue').verifier(juste)).toMatch(/pourcentage/);
    styler(feuille(juste), lirePlage('C2:C5')!, (st) => ({ ...st, format: 'pourcent' }));
    expect(defi('absolue').verifier(juste)).toBeNull();
  });

  it('SI, NB.SI, RECHERCHEV', () => {
    expect(defi('si').verifier(resolu('si', (c) => {
      poser(c, 'C2', '=SI(B2>=10;"Admis";"Ajourné")');
      recopie(c, 'C2', 'C2:C9');
    }))).toBeNull();
    // Seuil faux : Capucine (10) serait ajournée.
    expect(defi('si').verifier(resolu('si', (c) => {
      poser(c, 'C2', '=SI(B2>10;"Admis";"Ajourné")');
      recopie(c, 'C2', 'C2:C9');
    }))).toMatch(/C4/);

    expect(defi('nbsi').verifier(resolu('nbsi', (c) => {
      poser(c, 'F2', '=NB.SI($B$2:$B$16;E2)');
      recopie(c, 'F2', 'F2:F4');
    }))).toBeNull();
    expect(defi('nbsi').verifier(resolu('nbsi', (c) => {
      poser(c, 'F2', '=NB.SI(B2:B16;"Roux")');
      poser(c, 'F3', '=NB.SI(B2:B16;"Polaire")');
      poser(c, 'F4', '=NB.SI(B2:B10;"Fennec")');
    }))).toMatch(/F4/);

    expect(defi('recherchev').verifier(resolu('recherchev', (c) => poser(c, 'E3', '=RECHERCHEV(E2;A2:B6;2;FAUX)')))).toBeNull();
    expect(defi('recherchev').verifier(resolu('recherchev', (c) => poser(c, 'E3', '=RECHERCHEV(E2;A2:B6;2)')))).toMatch(/FAUX/);
  });

  it('tri, mise en forme conditionnelle, graphique, filtre', () => {
    const tri = resolu('tri', (c) => trier(feuille(c), 0, new Calcul(c), lirePlage('A1:B8')!, [{ col: 1, croissant: false }], true));
    expect(defi('tri').verifier(tri)).toBeNull();
    const colonneSeule = resolu('tri', (c) => trier(feuille(c), 0, new Calcul(c), lirePlage('B1:B8')!, [{ col: 1, croissant: false }], true));
    expect(defi('tri').verifier(colonneSeule)).toMatch(/score/);

    expect(defi('mfc').verifier(resolu('mfc', (c) => feuille(c).regles.push({ id: 'r', plage: 'B2:B15', condition: 'inf', valeur: '0', style: { fond: '#bfdbfe' } })))).toBeNull();
    const aLaMain = resolu('mfc', (c) => {
      for (const cle of ['B3', 'B4', 'B8', 'B9', 'B12', 'B15']) styler(feuille(c), lirePlage(cle)!, (st) => ({ ...st, fond: '#bfdbfe' }));
    });
    // Couleur posée à la main : le fond fait partie du style, pas d'une règle ; la vérification ne voit rien.
    expect(defi('mfc').verifier(aLaMain)).toMatch(/pas colorée/);

    const graphique = resolu('graphique', (c) =>
      feuille(c).graphiques.push({ id: 'g', type: 'courbe', plage: 'A1:B11', titre: 'Renards polaires', legende: false, x: 300, y: 20, largeur: 420, hauteur: 280 }),
    );
    expect(defi('graphique').verifier(graphique)).toBeNull();
    feuille(graphique).graphiques[0].titre = '';
    expect(defi('graphique').verifier(graphique)).toMatch(/titre/);

    const filtre = resolu('filtre', (c) => {
      feuille(c).filtre = { plage: 'A1:C13', masques: { 1: ['Arras', 'Douai', 'Lens', 'Valenciennes'] } };
    });
    expect(defi('filtre').verifier(filtre)).toBeNull();
    feuille(filtre).filtre!.masques = { 1: ['Arras'] };
    expect(defi('filtre').verifier(filtre)).toMatch(/encore visible/);
  });
});
