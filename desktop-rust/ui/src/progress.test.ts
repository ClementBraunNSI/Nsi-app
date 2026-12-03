import { describe, expect, it } from 'vitest';
import type { Sheet } from './api';
import { chaptersByLevel, exerciseMarker, levelLabel, nextMission, rankOf, sheetLock, sheetProgress, stripMarker } from './progress';

const sheet = (courseId: string, chapter: string, ids: string[], level = '2'): Sheet => ({
  courseId,
  courseTitle: courseId,
  chapter,
  level,
  pagePath: null,
  badge: null,
  art: null,
  gate: null,
  exercises: ids.map((id) => ({ id, label: id, type: 'python', hasVerification: true, localCheck: true })),
});

describe('rang', () => {
  it('suit le nombre d\'exercices validés', () => {
    expect(rankOf(0)).toMatchObject({ name: 'Renardeau', next: 5, ratio: 0 });
    expect(rankOf(7)).toMatchObject({ name: 'Éclaireur', floor: 5, next: 15 });
    expect(rankOf(7).ratio).toBeCloseTo(0.2);
    expect(rankOf(250)).toMatchObject({ name: 'Légende de la tanière', next: null, ratio: 1 });
  });
});

describe('progression', () => {
  const sheets = [sheet('a', 'Listes', ['a1', 'a2']), sheet('b', 'Listes', ['b1', 'b2', 'b3']), sheet('c', 'Boucles', ['c1'], '1')];

  it('compte les exercices vérifiés validés d\'une fiche', () => {
    expect(sheetProgress(sheets[1], new Set(['b1', 'b3']))).toEqual({ done: 2, total: 3, ratio: 2 / 3, complete: false });
  });

  it('regroupe les fiches par niveau puis par chapitre', () => {
    const levels = chaptersByLevel(sheets);
    expect([...levels.keys()]).toEqual(['1', '2']);
    expect(levels.get('2')!.map((c) => [c.chapter, c.sheets.length])).toEqual([['Listes', 2]]);
  });

  it('propose la suite de la fiche commencée la plus avancée', () => {
    expect(nextMission({ sheets, done: ['b1', 'b2'] })?.exercise.id).toBe('b3');
    expect(nextMission({ sheets, done: [] })?.exercise.id).toBe('a1');
    expect(nextMission({ sheets, done: ['a1', 'a2', 'b1', 'b2', 'b3', 'c1'] })).toBeNull();
  });

  it('lit le numéro d\'un exercice', () => {
    expect(exerciseMarker('2.3 Somme des carrés', 0)).toBe('2.3');
    expect(exerciseMarker('Somme', 4)).toBe('5');
    expect(stripMarker('2.3 Somme des carrés')).toBe('Somme des carrés');
  });
});

describe('verrou « Pas à pas »', () => {
  const piles = { ...sheet('piles', 'Piles', ['p1', 'p2', 'p3', 'i1', 'i2']), gate: { level: 'Pas à pas', ids: ['p1', 'p2', 'p3'] } };

  it('ouvre les exercices du niveau un par un, puis le reste de la fiche', () => {
    expect([...sheetLock(piles, new Set()).locked]).toEqual(['p2', 'p3', 'i1', 'i2']);
    expect([...sheetLock(piles, new Set(['p1'])).locked]).toEqual(['p3', 'i1', 'i2']);
    const finished = sheetLock(piles, new Set(['p1', 'p2', 'p3']));
    expect(finished.active).toBe(false);
    expect(finished.locked.size).toBe(0);
  });

  it('suit l\'ordre de la fiche même si un exercice plus loin a été validé avant', () => {
    expect(sheetLock(piles, new Set(['p2'])).locked.has('p2')).toBe(true);
    expect(sheetLock(piles, new Set(['p2'])).locked.has('p1')).toBe(false);
  });

  it('ne propose jamais un exercice verrouillé comme prochaine mission', () => {
    expect(nextMission({ sheets: [piles], done: ['p1'] })?.exercise.id).toBe('p2');
  });

  it('laisse ouverte une fiche sans verrou', () => {
    expect(sheetLock(sheet('a', 'Listes', ['a1', 'a2']), new Set()).locked.size).toBe(0);
  });
});

describe('catalogue du site', () => {
  it('range les niveaux envoyés par le site (SNT, 1NSI…) dans l\'ordre et avec leur nom', () => {
    const levels = chaptersByLevel([sheet('t', 'Récursivité', ['t1'], 'TNSI'), sheet('p', 'Listes', ['p1'], '1NSI'), sheet('s', 'Python', ['s1'], 'SNT')]);
    expect([...levels.keys()]).toEqual(['SNT', '1NSI', 'TNSI']);
    expect([...levels.keys()].map(levelLabel)).toEqual(['SNT', 'Première NSI', 'Terminale NSI']);
  });

  it('compte les réponses écrites validées d\'une fiche qui n\'a qu\'elles, pas celles d\'une fiche avec des exercices', () => {
    const written = { ...sheet('tp', 'IA', []), exercises: [{ id: 'w1', label: 'Rendre', type: 'reponse' as const, hasVerification: false, localCheck: false }] };
    expect(sheetProgress(written, new Set())).toEqual({ done: 0, total: 1, ratio: 0, complete: false });
    expect(sheetProgress(written, new Set(['w1']))).toMatchObject({ done: 1, total: 1, complete: true });
    const mixed = { ...sheet('m', 'IA', ['e1']), exercises: [...sheet('m', 'IA', ['e1']).exercises, ...written.exercises] };
    expect(sheetProgress(mixed, new Set(['e1']))).toMatchObject({ done: 1, total: 1, complete: true });
    expect(nextMission({ sheets: [written], done: [] })).toBeNull();
  });
});
