import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import CHAPITRES from '../lib/chapter-images.json';
import OBJETS from '../lib/chapter-objects.json';
import { chapterObject } from '../lib/chapter-utils';
import { NSI_LEVELS } from '../lib/nsi-levels';
import { decorDe, SEASONS } from '../lib/seasons';

const css = readFileSync('app/cours/paysage.css', 'utf8');
const regles = css.replace(/\/\*[\s\S]*?\*\//g, '');

describe('paysage des cours et des fiches', () => {
  it('chaque période a son paysage, de jour et de nuit', () => {
    for (const { id } of SEASONS) {
      const decor = decorDe(id);
      if (decor === 'lisiere') continue;
      expect(regles).toContain(`\n.course-shell[data-decor="${decor}"]`);
      expect(regles).toContain(`.dark .course-shell[data-decor="${decor}"]`);
    }
    const images = [...regles.matchAll(/url\("([^"]+)"\)/g)].map(([, chemin]) => chemin);
    expect(images).toHaveLength(16);
    for (const chemin of images) expect(existsSync(`public${chemin}`), chemin).toBe(true);
  });

  it('le décor est fixe : aucune animation pendant la lecture', () => {
    expect(regles).not.toMatch(/@keyframes|animation/);
  });

  it('le décor disparaît en mode « Rester concentré » et en contraste élevé', () => {
    expect(regles).toMatch(/:is\(\.calme, \.high-contrast\) :is\(\.cours-paysage, \.fiche-horizon, \.sheet-next > img\) \{ display: none; \}/);
  });

  it('chaque scène de chapitre a sa version détourée (python scripts/objets-chapitres.py)', () => {
    const scenes = Object.values(CHAPITRES as Record<string, Record<string, string>>).flatMap((niveau) => Object.values(niveau));
    expect(scenes.length).toBeGreaterThan(40);
    for (const scene of scenes) {
      const chemin = scene.replace(/^\/images\/chapitres\/(.+)\.png$/, '/images/chapitres/scenes/$1.webp');
      expect(chemin).not.toBe(scene);
      expect(existsSync(`public${chemin}`), chemin).toBe(true);
    }
  });

  it('chaque chapitre a son objet près du renard, posé au sol et pas plus grand que le paysage', () => {
    for (const [niveau, chapitres] of Object.entries(CHAPITRES as Record<string, Record<string, string>>)) {
      for (const [nom, scene] of Object.entries(chapitres)) {
        const objet = chapterObject(niveau, nom);
        expect(objet, scene).not.toBeNull();
        expect(existsSync(`public${objet!.image}`), objet!.image).toBe(true);
        expect(objet!.y, scene).toBeGreaterThan(-0.25);
        expect(objet!.y, scene).toBeLessThanOrEqual(0);
        // Les dormeurs du collège sont bas : leur chevalet peut les dépasser davantage.
        expect(objet!.y + objet!.h, scene).toBeLessThan(niveau === '0' ? 1.9 : 1.45);
      }
    }
    expect(Object.keys(OBJETS)).toHaveLength(54);
    expect(chapterObject('2', 'Chapitre inconnu')).toBeNull();
  });

  it('chaque niveau a son renard pour la fin de fiche', () => {
    for (const { image } of Object.values(NSI_LEVELS)) {
      if (!image.endsWith('.png')) continue;
      const chemin = image.replace(/^\/images\/fox_(\d)\.png$/, '/images/cours/renards/niveau-$1.webp');
      expect(existsSync(`public${chemin}`), chemin).toBe(true);
    }
  });
});
