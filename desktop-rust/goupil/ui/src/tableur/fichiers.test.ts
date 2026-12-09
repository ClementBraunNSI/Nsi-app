import { writeFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ecrireGoupil, lireGoupil } from '../commun/fichier';
import { Calcul } from './calcul';
import { feuilleDepuis, type Classeur } from './classeur';
import { ecrireCsv, lireCsv } from './csv';
import { ecrireXlsx, lireXlsx } from './xlsx';

function exemple(): Classeur {
  const budget = feuilleDepuis('Budget', {
    A1: 'Poste', B1: 'Montant', C1: 'Part',
    A2: 'Car', B2: 450, C2: '=B2/$B$6',
    A3: 'Entrées', B3: 312.5, C3: '=B3/$B$6',
    A4: 'Repas', B4: 186, C4: '=B4/$B$6',
    A5: 'Assurance', B5: 51.5, C5: '=B5/$B$6',
    A6: 'Total', B6: '=SOMME(B2:B5)', C6: '=SI(B6>1000;"Trop cher";"Budget tenu")',
    E1: 'Élèves', E2: 24, F2: '=ARRONDI(B6/E2;2)', G2: '="Part : "&F2',
  }, { 0: 140, 1: 110 });
  budget.cellules.A1.st = { gras: true, fond: '#fde68a', align: 'centre', bordure: true };
  budget.cellules.B2.st = { format: 'euro' };
  budget.cellules.C2.st = { format: 'pourcent', decimales: 1 };
  budget.cellules.B6.st = { format: 'euro', gras: true };
  budget.regles.push({ id: 'r1', plage: 'B2:B5', condition: 'sup', valeur: '300', style: { fond: '#fecaca', couleur: '#991b1b' } });
  budget.regles.push({ id: 'r2', plage: 'A2:A5', condition: 'contient', valeur: 'pas', style: { gras: true } });
  budget.filtre = { plage: 'A1:C5', masques: { 0: ['Repas'] } };
  const notes = feuilleDepuis('Notes', { A1: 'Nom', B1: 'Note', A2: 'Lina', B2: 14, A3: 'Hugo', B3: 9, B4: '=MOYENNE(Notes!B2:B3)', B5: "=Budget!B6" });
  return { feuilles: [budget, notes], active: 0 };
}

describe('fichier .goupil', () => {
  it('garde le classeur tel quel', () => {
    const c = exemple();
    const lu = lireGoupil(ecrireGoupil('tableur', c));
    expect(lu.module).toBe('tableur');
    expect(lu.contenu).toEqual(c);
  });

  it('refuse un fichier qui n’en est pas un', () => {
    expect(() => lireGoupil(new Uint8Array([1, 2, 3]))).toThrow(/Goupil/);
  });
});

describe('fichier .xlsx', () => {
  it('fait l’aller-retour (saisies, mise en forme, règles, filtre, largeurs)', () => {
    const c = exemple();
    const { octets, avertissements } = ecrireXlsx(c);
    if (process.env.GOUPIL_ESSAI) writeFileSync(`${process.env.GOUPIL_ESSAI}/essai.xlsx`, octets);
    expect(avertissements).toEqual([]);
    const { classeur: relu, avertissements: notes } = lireXlsx(octets);
    expect(notes).toEqual([]);
    expect(relu.feuilles.map((f) => f.nom)).toEqual(['Budget', 'Notes']);
    for (const [f, feuille] of c.feuilles.entries()) {
      for (const [cle, cellule] of Object.entries(feuille.cellules)) {
        expect(relu.feuilles[f].cellules[cle]?.s, cle).toBe(cellule.s);
        expect(relu.feuilles[f].cellules[cle]?.st ?? {}, cle).toEqual(cellule.st ?? {});
      }
    }
    expect(relu.feuilles[0].largeurs).toEqual({ 0: 140, 1: 110 });
    expect(relu.feuilles[0].regles.map(({ id: _, ...r }) => r)).toEqual(c.feuilles[0].regles.map(({ id: _, ...r }) => r));
    expect(relu.feuilles[0].filtre?.plage).toBe('A1:C5');
    const calcul = new Calcul(relu);
    expect(calcul.valeurA(0, 'B6')).toBe(1000);
    expect(calcul.valeurA(0, 'G2')).toBe('Part : 41,67');
    expect(calcul.valeurA(1, 'B5')).toBe(1000);
  });

  it('lit les formules partagées d’Excel', async () => {
    const { zipSync, strToU8 } = await import('fflate');
    const ns = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
    const octets = zipSync({
      'xl/workbook.xml': strToU8(`<workbook xmlns="${ns}" xmlns:r="r"><sheets><sheet name="Feuil1" sheetId="1" r:id="rId1"/></sheets></workbook>`),
      'xl/_rels/workbook.xml.rels': strToU8('<Relationships><Relationship Id="rId1" Target="worksheets/sheet1.xml"/></Relationships>'),
      'xl/worksheets/sheet1.xml': strToU8(
        `<worksheet xmlns="${ns}"><sheetData><row r="1"><c r="A1"><v>2</v></c><c r="B1"><f t="shared" ref="B1:B3" si="0">A1*10</f><v>20</v></c></row>` +
          `<row r="2"><c r="A2"><v>3.5</v></c><c r="B2"><f t="shared" si="0"/><v>35</v></c></row><row r="3"><c r="B3"><f t="shared" si="0"/></c><c r="C3" t="inlineStr"><is><t>texte</t></is></c></row></sheetData></worksheet>`,
      ),
    });
    const { classeur } = lireXlsx(octets);
    const cellules = classeur.feuilles[0].cellules;
    expect(cellules.B2.s).toBe('=A2*10');
    expect(cellules.B3.s).toBe('=A3*10');
    expect(cellules.A2.s).toBe('3,5');
    expect(cellules.C3.s).toBe('texte');
  });
});

describe('fichier .csv', () => {
  it('lit un fichier de données ouvertes', () => {
    const texte = '﻿commune,code_postal,population,surface\nAnnecy,74000,"131,715",66.94\n"Saint-Malo, Ille",35400,46803,36.58\n';
    const { classeur } = lireCsv(texte, 'communes');
    const c = classeur.feuilles[0].cellules;
    expect(c.A1.st?.gras).toBe(true);
    expect(c.D2.s).toBe('66,94');
    expect(c.A3.s).toBe('Saint-Malo, Ille');
    expect(c.C2.s).toBe('131,715');
  });

  it('écrit à la française', () => {
    const csv = ecrireCsv(exemple());
    const lignes = csv.replace('﻿', '').split('\r\n');
    expect(lignes[0]).toBe('Poste;Montant;Part;;Élèves;;');
    expect(lignes[1]).toBe('Car;450,00 €;45,0 %;;24;41,67;Part : 41,67');
  });
});
