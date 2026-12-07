import { describe, expect, it } from 'vitest';
import { buildLibraryModule, extractForLibrary, providedNames, topLevelBlocks } from '../lib/project-library.mjs';

const STUDENT = `from foxmon_regles import *  # tes fonctions déjà réussies

import csv

def lire(nom):
    """Lit le fichier.
def pas_une_fonction():
"""
    with open(nom) as f:
        return f.read().split('#')

def _aide(x):
    return (x,
1)

TUILES = {
    ".": 1,
}

foxdex = lire("foxdex.csv")
print(lire("foxdex.csv"))
`;

describe('bibliothèque de projet', () => {
  it('découpe un programme en instructions de premier niveau', () => {
    const kinds = topLevelBlocks(STUDENT).map((b) => [b.kind, b.name]);
    expect(kinds).toEqual([
      ['import', ''], ['import', ''], ['def', 'lire'], ['def', '_aide'], ['assign', 'TUILES'], ['assign', 'foxdex'], ['other', ''],
    ]);
  });

  it('lit dans une correction les fonctions et constantes fournies', () => {
    expect(providedNames(STUDENT)).toEqual(['lire', '_aide', 'TUILES']);
  });

  it('garde imports, fonctions et constantes, pas les essais ni l\'import de la bibliothèque', () => {
    const { imports, blocks } = extractForLibrary(STUDENT, ['lire'], new Set(['lire', 'autre']), 'foxmon_regles');
    expect(imports).toEqual(['import csv']);
    const text = blocks.join('\n');
    expect(text).toContain('def lire(nom):');
    expect(text).toContain('def _aide(x):');
    expect(text).toContain('TUILES = {');
    expect(text).not.toContain('print(');
    expect(text).not.toContain('foxdex =');
  });

  it('remplace une fonction pas encore réussie par un message vers son exercice', () => {
    const text = buildLibraryModule({
      moduleName: 'foxmon_regles',
      title: 'FoxMon',
      entries: [
        { label: '1.2 Lire', names: ['lire'], source: STUDENT },
        { label: '1.3 Chercher', names: ['chercher'], source: null },
      ],
    });
    expect(text).toContain('def lire(nom):');
    expect(text).toContain('def chercher(*args, **kwargs):');
    expect(text).toContain("réussir d'abord l'exercice « 1.3 Chercher »");
    expect(text.indexOf('import csv')).toBeLessThan(text.indexOf('def lire'));
  });

  it('signale la fonction manquante quand l\'essai réussi ne la définit plus', () => {
    const text = buildLibraryModule({
      moduleName: 'm',
      title: 'T',
      entries: [{ label: '2.1 X', names: ['absente'], source: 'print(1)\n' }],
    });
    expect(text).toContain('def absente(*args, **kwargs):');
  });
});
