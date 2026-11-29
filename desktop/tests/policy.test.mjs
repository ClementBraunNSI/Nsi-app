import { createRequire } from 'node:module';
import { describe, expect, it } from 'vitest';

const require = createRequire(import.meta.url);
const { classify } = require('../src/policy.js');

const SITE = 'https://www.clementbraun.info';

describe('navigation dans la fenêtre', () => {
  it('garde les pages du site', () => {
    expect(classify(`${SITE}/`, SITE)).toBe('inside');
    expect(classify(`${SITE}/exercice/listes-1?x=1`, SITE)).toBe('inside');
    expect(classify(`${SITE}/defis-anciens`, SITE)).toBe('inside');
  });

  it('envoie les évaluations et les défis dans le navigateur', () => {
    expect(classify(`${SITE}/evaluations`, SITE)).toBe('watched');
    expect(classify(`${SITE}/evaluations/abc-123`, SITE)).toBe('watched');
    expect(classify(`${SITE}/defi`, SITE)).toBe('watched');
    expect(classify(`${SITE}/defi?semaine=12`, SITE)).toBe('watched');
    expect(classify('http://localhost:3000/evaluations/x', 'http://localhost:3000')).toBe('watched');
  });

  it('ouvre les autres sites dans le navigateur et bloque le reste', () => {
    expect(classify('https://www.python.org/downloads/', SITE)).toBe('external');
    expect(classify('https://clementbraun.info/', SITE)).toBe('external');
    expect(classify('mailto:a@b.c', SITE)).toBe('external');
    expect(classify('file:///C:/Windows/win.ini', SITE)).toBe('blocked');
    expect(classify('javascript:alert(1)', SITE)).toBe('blocked');
    expect(classify('pas une adresse', SITE)).toBe('blocked');
  });
});
