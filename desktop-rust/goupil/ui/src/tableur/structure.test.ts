import { describe, expect, it } from 'vitest';
import { Calcul } from './calcul';
import { feuilleDepuis, type Classeur } from './classeur';
import { changerStructure, reecrire } from './structure';

const ligne = (debut: number, n: number) => ({ axe: 'ligne' as const, debut, n });
const col = (debut: number, n: number) => ({ axe: 'col' as const, debut, n });

describe('insérer et supprimer des lignes ou des colonnes', () => {
  it('références et plages', () => {
    // Ligne insérée avant la ligne 5 (indice 4).
    expect(reecrire('=A3+A5+$A$7', 'F', 'F', ligne(4, 1))).toBe('=A3+A6+$A$8');
    expect(reecrire('=SOMME(B2:B9)', 'F', 'F', ligne(4, 2))).toBe('=SOMME(B2:B11)');
    expect(reecrire('=SOMME(B6:B9)', 'F', 'F', ligne(4, 1))).toBe('=SOMME(B7:B10)');
    // Lignes 5 et 6 supprimées.
    expect(reecrire('=A5', 'F', 'F', ligne(4, -2))).toBe('=#REF!');
    expect(reecrire('=A8*2', 'F', 'F', ligne(4, -2))).toBe('=A6*2');
    expect(reecrire('=SOMME(B2:B9)', 'F', 'F', ligne(4, -2))).toBe('=SOMME(B2:B7)');
    expect(reecrire('=SOMME(B5:B6)', 'F', 'F', ligne(4, -2))).toBe('=SOMME(#REF!)');
    expect(reecrire('=SOMME(B5:B9)', 'F', 'F', ligne(4, -2))).toBe('=SOMME(B5:B7)');
    // Colonne B supprimée, colonnes entières.
    expect(reecrire('=C1+A1', 'F', 'F', col(1, -1))).toBe('=B1+A1');
    expect(reecrire('=SOMME(C:E)', 'F', 'F', col(1, 1))).toBe('=SOMME(D:F)');
    // Autres feuilles : seules les références vers la feuille changée bougent.
    expect(reecrire('=Notes!B5+B5', 'Bilan', 'Notes', ligne(0, 1))).toBe('=Notes!B6+B5');
    expect(reecrire("='Relevé 1'!B5", 'Bilan', 'Relevé 1', ligne(0, 1))).toBe("='Relevé 1'!B6");
    expect(reecrire('="B5"&B5', 'F', 'F', ligne(0, 1))).toBe('="B5"&B6');
  });

  it('le classeur suit : cellules, autres feuilles, règles, filtre, graphiques, largeurs', () => {
    const notes = feuilleDepuis('Notes', { A1: 'Nom', B1: 'Note', A2: 'Lina', B2: 14, A3: 'Hugo', B3: 9, A4: 'Total', B4: '=SOMME(B2:B3)' }, { 1: 120, 2: 80 });
    notes.regles.push({ id: 'r', plage: 'B2:B3', condition: 'inf', valeur: '10', style: { fond: '#fecaca' } });
    notes.filtre = { plage: 'A1:B3', masques: { 1: ['9'] } };
    notes.graphiques.push({ id: 'g', type: 'colonnes', plage: 'A1:B3', titre: '', legende: false, x: 0, y: 0, largeur: 300, hauteur: 200 });
    const bilan = feuilleDepuis('Bilan', { A1: '=Notes!B4' });
    const classeur: Classeur = { feuilles: [notes, bilan], active: 0 };

    changerStructure(classeur, 0, ligne(2, 1));
    expect(notes.cellules.A4.s).toBe('Hugo');
    expect(notes.cellules.B5.s).toBe('=SOMME(B2:B4)');
    expect(bilan.cellules.A1.s).toBe('=Notes!B5');
    expect(notes.regles[0].plage).toBe('B2:B4');
    expect(notes.filtre!.plage).toBe('A1:B4');
    expect(notes.graphiques[0].plage).toBe('A1:B4');
    expect(new Calcul(classeur).valeurA(1, 'A1')).toBe(23);

    changerStructure(classeur, 0, col(0, 1));
    expect(notes.cellules.C5.s).toBe('=SOMME(C2:C4)');
    expect(bilan.cellules.A1.s).toBe('=Notes!C5');
    expect(notes.largeurs).toEqual({ 2: 120, 3: 80 });
    expect(notes.filtre!.masques).toEqual({ 2: ['9'] });

    changerStructure(classeur, 0, col(0, -1));
    // Ligne de Lina supprimée : la ligne vide insérée plus haut reste en ligne 2.
    changerStructure(classeur, 0, ligne(1, -1));
    expect(notes.cellules.A3.s).toBe('Hugo');
    expect(notes.cellules.B4.s).toBe('=SOMME(B2:B3)');
    expect(notes.regles[0].plage).toBe('B2:B3');
    expect(new Calcul(classeur).valeurA(1, 'A1')).toBe(9);
  });
});
