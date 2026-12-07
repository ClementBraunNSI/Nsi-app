import fs from 'fs';
import path from 'path';
import matter from 'gray-matter';
import { compile } from '@mdx-js/mdx';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import { describe, expect, it } from 'vitest';
import { splitIntoSteps, stepTitle, wantsSteps } from '../lib/course-steps';
import { stripHiddenExerciseBlocks } from '../lib/exercise-statement';

describe('splitIntoSteps', () => {
  it('ouvre une étape à chaque titre ## et garde l\'introduction devant', () => {
    const md = '# Projet\n\nIntro\n\n## 1. Début <Icone nom="star" />\n\nA\n\n## 2. Suite\n\nB\n';
    const { markdown, steps } = splitIntoSteps(md);
    expect(steps).toEqual(['1. Début', '2. Suite']);
    expect(markdown.indexOf('Intro')).toBeLessThan(markdown.indexOf('<Etapes titres="1. Début|2. Suite">'));
    expect(markdown).toContain('<Etape numero="1">\n\n## 2. Suite\n\nB');
  });

  it('ignore les titres dans un bloc de code ou dans un composant', () => {
    const md = '## Un\n\n```md\n## pas un titre\n```\n\n<ExerciseTabs courseId="x">\n\n## dedans\n\n</ExerciseTabs>\n\n## Deux\n';
    expect(splitIntoSteps(md).steps).toEqual(['Un', 'Deux']);
  });

  it('ne découpe pas un cours qui n\'a qu\'un titre ##', () => {
    const md = '# T\n\n## Seul\n\ntexte\n';
    expect(splitIntoSteps(md)).toEqual({ markdown: md, steps: [] });
  });

  it('nettoie les titres pour la barre', () => {
    expect(stepTitle('## 3. Le `combat` <Icone nom="swords" />')).toBe('3. Le combat');
    expect(stepTitle('## A | "B"')).toBe("A ' 'B'");
  });

  it('découpe les projets, sauf avec etapes: false', () => {
    expect(wantsSteps({ chapter: 'Projets' })).toBe(true);
    expect(wantsSteps({ chapter: 'Projets', etapes: false })).toBe(false);
    expect(wantsSteps({ chapter: 'Python' })).toBe(false);
    expect(wantsSteps({ chapter: 'Python', etapes: true })).toBe(true);
  });

  it('produit un MDX valide pour chaque projet du site', async () => {
    const root = path.join(__dirname, '..', 'content');
    const files = fs.readdirSync(root).flatMap((level) => {
      const dir = path.join(root, level);
      return fs.statSync(dir).isDirectory()
        ? fs.readdirSync(dir).filter((f) => f.endsWith('.md')).map((f) => path.join(dir, f))
        : [];
    });
    let checked = 0;
    for (const file of files) {
      const { content, data } = matter(fs.readFileSync(file, 'utf8'));
      if (!wantsSteps(data)) continue;
      const { markdown } = splitIntoSteps(stripHiddenExerciseBlocks(content));
      await expect(compile(markdown, { remarkPlugins: [remarkGfm, remarkMath] }), file).resolves.toBeTruthy();
      checked += 1;
    }
    expect(checked).toBeGreaterThan(5);
  }, 60000);
});
