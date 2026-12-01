import { describe, expect, it } from 'vitest';
import { readExerciseFiles } from '../lib/exercise-files';
import { stripHiddenExerciseBlocks } from '../lib/exercise-statement';

const SECTION = `
    <Fichier nom="villes.csv">
    \`\`\`csv
    nom;population
    Lille;236000
    \`\`\`
    </Fichier>
    <Fichier nom="notes.txt">
      sans bloc de code
    </Fichier>
    <Fichier nom="../evil.py">
    x = 1
    </Fichier>
    <Enonce>Lire villes.csv.</Enonce>
`;

describe('fichiers des exercices', () => {
  it("lit le contenu tel quel, sans le bloc de code ni l'indentation, avec une fin de ligne", () => {
    expect(readExerciseFiles(SECTION)).toEqual([
      { name: 'villes.csv', content: 'nom;population\nLille;236000\n' },
      { name: 'notes.txt', content: 'sans bloc de code\n' },
    ]);
  });

  it('ne montre pas les fichiers dans la fiche', () => {
    expect(stripHiddenExerciseBlocks(SECTION)).not.toContain('Fichier');
    expect(stripHiddenExerciseBlocks(SECTION)).toContain('<Enonce>Lire villes.csv.</Enonce>');
  });
});
