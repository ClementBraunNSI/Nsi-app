import fs from 'fs';
import path from 'path';
import matter from 'gray-matter';
import { compile } from '@mdx-js/mdx';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import { describe, expect, it } from 'vitest';
import { encadreType, splitIntoParts, transformEncadres, wantsParts } from '../lib/course-parts';
import { wantsSteps } from '../lib/course-steps';
import { stripHiddenExerciseBlocks } from '../lib/exercise-statement';

describe('splitIntoParts', () => {
  it('retire le titre #, met l\'introduction dans la première partie et ferme la dernière par <FinCours />', () => {
    const md = '# Titre\n\nIntro\n\n## 1. Début <Icone nom="star" />\n\nA\n\n## À retenir\n\nB\n';
    const { markdown, parts } = splitIntoParts(md);
    expect(parts).toEqual(['Début', 'À retenir']);
    expect(markdown).not.toContain('# Titre');
    expect(markdown).toMatch(/^<CoursParties titres="Début\|À retenir">/);
    expect(markdown).toContain('<Partie numero="0">\n\n\nIntro\n\n## 1. Début');
    expect(markdown).toContain('<Partie numero="1">\n\n## À retenir\n\nB\n\n\n<FinCours />\n\n</Partie>');
  });

  it('ignore les titres dans un bloc de code ou dans un composant', () => {
    const md = '## Un\n\n```md\n## pas un titre\n```\n\n<Encadre type="definition" etiquette="Définition">\n\n## dedans\n\n</Encadre>\n\n## Deux\n';
    expect(splitIntoParts(md).parts).toEqual(['Un', 'Deux']);
  });

  it('ne découpe pas un cours qui n\'a qu\'un titre ##', () => {
    expect(splitIntoParts('## Seul\n\ntexte\n').parts).toEqual([]);
  });
});

describe('wantsParts', () => {
  const cours = '# Titre\n\nIntro\n\n## Un\n\nA\n\n## Deux\n\nB\n';
  it('découpe un cours qui a au moins deux titres ##', () => {
    expect(wantsParts({}, cours)).toBe(true);
    expect(wantsParts({}, '## Seul\n\nA\n')).toBe(false);
  });

  it('laisse les fiches d\'exercices et les cours découpés en plusieurs titres #', () => {
    expect(wantsParts({}, cours + '\n<ExerciseTabs courseId="x">\n</ExerciseTabs>\n')).toBe(false);
    expect(wantsParts({}, '# Partie 1\n\n## a\n\n# Partie 2\n\n## b\n')).toBe(false);
    expect(wantsParts({}, cours + '\n```py\n# commentaire\n```\n')).toBe(true);
  });

  it('suit parties: true ou false dans l\'en-tête', () => {
    expect(wantsParts({ parties: false }, cours)).toBe(false);
    expect(wantsParts({ parties: true }, '## Seul\n')).toBe(true);
  });
});

describe('transformEncadres', () => {
  it('transforme une définition en <Encadre>, une phrase par paragraphe', () => {
    const md = 'Avant\n\n> **Définition : bit et octet**\n> Un **bit** vaut 0 ou 1.\n> Un **octet** compte 8 bits.\n\nAprès';
    expect(transformEncadres(md)).toBe(
      'Avant\n\n<Encadre type="definition" etiquette="Définition" titre="bit et octet">\n\nUn **bit** vaut 0 ou 1.\n\nUn **octet** compte 8 bits.\n\n</Encadre>\n\nAprès',
    );
  });

  it('garde les listes et accepte une étiquette seule', () => {
    const md = '> **Méthode**\n> 1. Écrire.\n> 2. Arrondir.';
    expect(transformEncadres(md)).toBe('<Encadre type="methode" etiquette="Méthode">\n\n1. Écrire.\n2. Arrondir.\n\n</Encadre>');
  });

  it('laisse les citations ordinaires et le code tels quels', () => {
    const md = '> Pour cet exposé, l\'agent a servi.\n\n```\n> **Définition : x**\n```\n\n> **Internet** est un réseau.';
    expect(transformEncadres(md)).toBe(md);
  });

  it('accepte deux-points à la fin de l\'étiquette', () => {
    expect(transformEncadres('> **Remarque :** texte')).toBe('<Encadre type="remarque" etiquette="Remarque">\n\ntexte\n\n</Encadre>');
  });

  it('reconnaît les genres d\'encadrés', () => {
    expect(encadreType('Règle 1')).toBe('regle');
    expect(encadreType('À retenir')).toBe('retenir');
    expect(encadreType('Pour information')).toBe('remarque');
    expect(encadreType('Repères historiques')).toBe('histoire');
    expect(encadreType('Internet')).toBeNull();
  });
});

describe('cours réels', () => {
  const root = path.join(__dirname, '..', 'content');
  const files: string[] = [];
  const walk = (dir: string) => {
    for (const name of fs.readdirSync(dir)) {
      const full = path.join(dir, name);
      if (fs.statSync(full).isDirectory()) walk(full);
      else if (/\.mdx?$/.test(name)) files.push(path.relative(root, full));
    }
  };
  walk(root);
  const parted = files.filter((name) => {
    const { content, data } = matter(fs.readFileSync(path.join(root, name), 'utf8'));
    return !wantsSteps(data) && wantsParts(data, stripHiddenExerciseBlocks(content, { keepCorrection: false }));
  });

  it('découpe la plupart des cours, dont tous les cours IAI', () => {
    expect(parted.length).toBeGreaterThan(80);
    for (const name of files.filter((f) => /^iai\/c\d+_cours_/.test(f))) expect(parted).toContain(name);
  });

  it.each(parted)('%s se découpe en parties et compile', async (name) => {
    const { content } = matter(fs.readFileSync(path.join(root, name), 'utf8'));
    const encadres = transformEncadres(stripHiddenExerciseBlocks(content, { keepCorrection: false }));
    const { markdown, parts } = splitIntoParts(encadres);
    expect(parts.length).toBeGreaterThanOrEqual(2);
    expect(encadres).not.toMatch(/^> \*\*(Définition|Méthode)/m);
    await expect(compile(markdown, { remarkPlugins: [remarkGfm, remarkMath] })).resolves.toBeTruthy();
  });
});
