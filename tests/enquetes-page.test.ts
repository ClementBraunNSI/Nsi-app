import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { insecable } from '../app/applications/insecable';
import { ENQUETES } from '../lib/enquetes/cases';
import { stagesOf } from '../lib/enquetes/types';

describe('page de choix des enquêtes', () => {
  it('donne à chaque enquête son renard, dans les deux thèmes, et une phrase courte', () => {
    for (const { slug, teaser } of ENQUETES) {
      for (const suffix of ['', '-sombre']) expect(existsSync(`public/images/enquetes/renard-${slug}${suffix}.webp`)).toBe(true);
      expect(teaser.length).toBeLessThanOrEqual(65);
      expect(teaser).toMatch(/^\p{Lu}.*\.$/u);
    }
  });

  it('s’adresse à l’élève sans tutoiement : objectif et indices à l’infinitif', () => {
    for (const stage of ENQUETES.flatMap(stagesOf)) {
      expect(stage.objective).toMatch(/^Trouver /);
      for (const text of [...stage.story, stage.objective, ...stage.hints]) {
        expect(text).not.toMatch(/(?<![\p{L}'’-])(tu|te|toi|ton|ta|tes)(?![\p{L}-])/iu);
      }
    }
  });

  it('numérote les enquêtes dans l’ordre', () => {
    expect(ENQUETES.map(({ numero }) => numero)).toEqual(ENQUETES.map((_, index) => index + 1));
  });
});

describe('espaces insécables', () => {
  it('garde une heure et la ponctuation double sur la même ligne', () => {
    expect(insecable('À 20 h 30 : fini')).toBe('À 20\u00a0h\u00a030\u00a0: fini');
    expect(insecable('vers 21 h, au « Vieux Moulin »')).toBe('vers 21\u00a0h, au «\u00a0Vieux Moulin\u00a0»');
    expect(insecable('3 hiboux')).toBe('3 hiboux');
  });
});
