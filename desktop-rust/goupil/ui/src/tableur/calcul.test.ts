import { describe, expect, it } from 'vitest';
import { lirePlage } from './adresses';
import { Calcul } from './calcul';
import { classeurVide, feuilleDepuis, recopier, type Classeur } from './classeur';
import { afficher, estErreur, interpreter } from './format';
import { analyser, basculerDollar, decaler, ErreurEcriture, traduire } from './formules';

function classeur(contenu: Record<string, string | number>): Classeur {
  return { feuilles: [feuilleDepuis('Feuille1', contenu)], active: 0 };
}
const val = (c: Classeur, cle: string) => new Calcul(c).valeurA(0, cle);
const ecritureFausse = (formule: string) => {
  try {
    analyser(formule.slice(1));
    return null;
  } catch (e) {
    return (e as ErreurEcriture).message;
  }
};

describe('formules', () => {
  it('calcule les opérations dans l’ordre habituel', () => {
    const c = classeur({ A1: 2, A2: 3, B1: '=A1+A2*4', B2: '=(A1+A2)*4', B3: '=-A1^2', B4: '=2^3^2', B5: '=50%*A2', B6: '=A1&" et "&A2', B7: '=2,5*2' });
    expect(val(c, 'B1')).toBe(14);
    expect(val(c, 'B2')).toBe(20);
    expect(val(c, 'B3')).toBe(4); // comme Excel : le « - » s'applique avant la puissance
    expect(val(c, 'B4')).toBe(64);
    expect(val(c, 'B5')).toBe(1.5);
    expect(val(c, 'B6')).toBe('2 et 3');
    expect(val(c, 'B7')).toBe(5);
  });

  it('connaît les fonctions courantes', () => {
    const c = classeur({
      A1: 12, A2: 8, A3: 'absent', A4: 15, A5: '',
      B1: '=SOMME(A1:A5)', B2: '=MOYENNE(A1:A5)', B3: '=MIN(A1:A4)', B4: '=MAX(A1:A4)', B5: '=NB(A1:A5)', B6: '=NB.VAL(A1:A5)',
      B7: '=NB.SI(A1:A5;">10")', B8: '=SI(B2>=10;"Admis";"Refusé")', B9: '=ARRONDI(B2;1)', B10: '=somme(a1;a2;10)',
      B11: '=SOMME.SI(A1:A4;"<10")', B12: '=NB.SI(A1:A4;"abs*")', B13: '=ET(A1>10;A2>10)', B14: '=OU(A1>10;A2>10)', B15: '=RANG(A4;A1:A4)',
    });
    expect(val(c, 'B1')).toBe(35);
    expect(val(c, 'B2')).toBeCloseTo(35 / 3);
    expect(val(c, 'B3')).toBe(8);
    expect(val(c, 'B4')).toBe(15);
    expect(val(c, 'B5')).toBe(3);
    expect(val(c, 'B6')).toBe(4);
    expect(val(c, 'B7')).toBe(2);
    expect(val(c, 'B8')).toBe('Admis');
    expect(val(c, 'B9')).toBe(11.7);
    expect(val(c, 'B10')).toBe(30);
    expect(val(c, 'B11')).toBe(8);
    expect(val(c, 'B12')).toBe(1);
    expect(val(c, 'B13')).toBe(false);
    expect(val(c, 'B14')).toBe(true);
    expect(val(c, 'B15')).toBe(1);
  });

  it('RECHERCHEV exacte et approchée', () => {
    const c = classeur({
      A1: 0, B1: 'insuffisant', A2: 10, B2: 'passable', A3: 14, B3: 'bien',
      D1: '=RECHERCHEV(12;A1:B3;2)', D2: '=RECHERCHEV(14;A1:B3;2;FAUX)', D3: '=RECHERCHEV(13;A1:B3;2;FAUX)',
    });
    expect(val(c, 'D1')).toBe('passable');
    expect(val(c, 'D2')).toBe('bien');
    expect(estErreur(val(c, 'D3')) && (val(c, 'D3') as { erreur: string }).erreur).toBe('#N/A');
  });

  it('explique les erreurs de calcul', () => {
    const c = classeur({ A1: 5, A2: 'douze', B1: '=A1/C1', B2: '=A1+A2', B3: '=SOMME(B1:B2)', C5: '=C6', C6: '=C5+1', D1: '=B1:B2' });
    const b1 = val(c, 'B1');
    expect(estErreur(b1) && b1.erreur).toBe('#DIV/0!');
    expect(estErreur(b1) && b1.explication).toContain('C1');
    const b2 = val(c, 'B2');
    expect(estErreur(b2) && b2.explication).toContain('douze');
    const b3 = val(c, 'B3');
    expect(estErreur(b3) && b3.origine).toBe('B1');
    const c5 = val(c, 'C5');
    expect(estErreur(c5) && c5.erreur).toBe('#CIRC!');
    expect(estErreur(val(c, 'D1'))).toBe(true);
  });

  it('explique les formules mal écrites', () => {
    expect(ecritureFausse('=SOMME(A1,A2)')).toContain('« ; »');
    expect(ecritureFausse('=SUM(A1:A2)')).toContain('SOMME');
    expect(ecritureFausse('=SOMME(A1:A2')).toContain('jamais fermée');
    expect(ecritureFausse('=A1+')).toContain('s’arrête');
    expect(ecritureFausse('=Total')).toContain('guillemets');
    expect(ecritureFausse('=2 3')).toContain('opérateur');
    expect(ecritureFausse('=SI(A1>10;"oui";"non")')).toBeNull();
  });

  it('références entre feuilles et colonnes entières', () => {
    const c: Classeur = {
      feuilles: [feuilleDepuis('Dépenses', { A1: 4, A2: 6 }), feuilleDepuis('Bilan', { A1: '=SOMME(Dépenses!A1:A2)', A2: "='Dépenses'!A2*2", A3: '=SOMME(Dépenses!A:A)' })],
      active: 1,
    };
    const calcul = new Calcul(c);
    expect(calcul.valeurA(1, 'A1')).toBe(10);
    expect(calcul.valeurA(1, 'A2')).toBe(12);
    expect(calcul.valeurA(1, 'A3')).toBe(10);
  });
});

describe('recopie et références', () => {
  it('décale les références relatives et garde les absolues', () => {
    expect(decaler('=B2*C2', 1, 0)).toBe('=B3*C3');
    expect(decaler('=B2/$B$1', 3, 0)).toBe('=B5/$B$1');
    expect(decaler('=B$1*$A2', 2, 2)).toBe('=D$1*$A4');
    expect(decaler('=SOMME(B:D)', 0, 1)).toBe('=SOMME(C:E)');
    expect(decaler('=SOMME($B:D)', 5, 1)).toBe('=SOMME($B:E)');
    expect(decaler('=SOMME(B2:B9)', 0, 1)).toBe('=SOMME(C2:C9)');
    expect(decaler('=A1', -1, 0)).toBe('=#REF!');
    expect(decaler('="B2"&B2', 1, 0)).toBe('="B2"&B3');
  });

  it('F4 fait tourner les dollars', () => {
    let etat = { saisie: '=B1*2', curseur: 3 };
    const vus: string[] = [];
    for (let i = 0; i < 4; i++) {
      etat = basculerDollar(etat.saisie, etat.curseur);
      vus.push(etat.saisie);
    }
    expect(vus).toEqual(['=$B$1*2', '=B$1*2', '=$B1*2', '=B1*2']);
  });

  it('la poignée recopie les formules et continue les suites', () => {
    const c = classeur({ A1: 1, A2: 2, B1: 10, C1: '=A1*B1', D1: '=C1/$B$1' });
    const f = c.feuilles[0];
    recopier(f, lirePlage('A1:A2')!, lirePlage('A1:A5')!);
    recopier(f, lirePlage('B1')!, lirePlage('B1:B5')!);
    recopier(f, lirePlage('C1:D1')!, lirePlage('C1:D5')!);
    expect(f.cellules.A5.s).toBe('5');
    expect(f.cellules.B4.s).toBe('10');
    expect(f.cellules.C4.s).toBe('=A4*B4');
    expect(f.cellules.D5.s).toBe('=C5/$B$1');
    expect(val(c, 'D5')).toBe(5);
  });

  it('traduit pour les fichiers .xlsx, dans les deux sens', () => {
    expect(traduire('SI(MOYENNE(B2:B9)>=10,5;"Admis";FAUX)', 'versAnglais')).toBe('IF(AVERAGE(B2:B9)>=10.5,"Admis",FALSE)');
    expect(traduire('IF(AVERAGE(B2:B9)>=10.5,"Admis, ok",FALSE)', 'versFrancais')).toBe('SI(MOYENNE(B2:B9)>=10,5;"Admis, ok";FAUX)');
    expect(traduire('_xlfn.CONCAT(A1,B1)', 'versFrancais')).toBe('CONCAT(A1;B1)');
  });
});

describe('saisie et affichage', () => {
  it('lit les nombres à la française', () => {
    expect(interpreter('12,5').valeur).toBe(12.5);
    expect(interpreter('1 250').valeur).toBe(1250);
    expect(interpreter('15 %')).toEqual({ valeur: 0.15, format: 'pourcent' });
    expect(interpreter('12 €')).toEqual({ valeur: 12, format: 'euro' });
    expect(interpreter('09/12/2026').format).toBe('date');
    expect(interpreter("'0612").valeur).toBe('0612');
    expect(interpreter('Basket').valeur).toBe('Basket');
  });

  it('affiche selon le format', () => {
    expect(afficher(1234.5, { format: 'euro' })).toBe('1 234,50 €');
    expect(afficher(0.256, { format: 'pourcent', decimales: 1 })).toBe('25,6 %');
    expect(afficher(1 / 3)).toBe('0,3333333333');
    expect(afficher(2.5, { decimales: 0 })).toBe('3');
    expect(afficher(interpreter('09/12/2026').valeur, { format: 'date' })).toBe('09/12/2026');
  });

  it('un classeur vide a une feuille', () => {
    expect(classeurVide().feuilles).toHaveLength(1);
  });
});

describe('écriture des formules', () => {
  it('met les noms en majuscules et suit les feuilles renommées', async () => {
    const { normaliser, renommerFeuille } = await import('./formules');
    expect(normaliser('=somme(b2:b9)+si(a1>2;"oui";faux)')).toBe('=SOMME(B2:B9)+SI(A1>2;"oui";FAUX)');
    expect(renommerFeuille("=SOMME(Feuille1!B2:B9)+'Feuille1'!A1+A1", 'feuille1', 'Mes dépenses')).toBe("=SOMME('Mes dépenses'!B2:B9)+'Mes dépenses'!A1+A1");
  });
});
