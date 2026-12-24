import { describe, expect, it } from 'vitest';
import { average, exercisesByWeek, notionsToReview, on20, schoolYear, trend, weeksToShow, type Grade, termOf, termsOf, termTrend } from '../lib/progression';

const grade = (day: string, points: number | null, max = 20, more: Partial<Grade> = {}): Grade => ({
  key: day, kind: 'interro', title: 'Essai', day, points, max, absent: points === null, mean: null, comment: '', chapters: '', copy: null, correction: null, ...more,
});

describe('notes de l’élève', () => {
  it('ramène chaque note sur 20 et ignore les absences dans la moyenne', () => {
    expect(on20(grade('2026-10-01', 7.5, 10))).toBe(15);
    expect(on20(grade('2026-10-01', null))).toBeNull();
    expect(average([grade('2026-10-01', 7.5, 10), grade('2026-10-08', 11), grade('2026-10-15', null)])).toBe(13);
    expect(average([grade('2026-10-15', null)])).toBeNull();
    expect(average([])).toBeNull();
  });

  it('change d’année scolaire le 1er août', () => {
    expect(schoolYear('2026-07-31')).toBe('2025-2026');
    expect(schoolYear('2026-08-01')).toBe('2026-2027');
    expect(schoolYear('2027-01-05')).toBe('2026-2027');
  });

  it('ne parle d’évolution qu’à partir de quatre notes, dans l’ordre des dates', () => {
    const list = [grade('2026-12-01', 16), grade('2026-09-01', 10), grade('2026-10-01', 10), grade('2026-11-01', 14)];
    expect(trend(list.slice(0, 3))).toBeNull();
    expect(trend(list)).toBe('+5 points sur les deux dernières notes.');
    expect(trend([10, 10, 10.5, 10].map((points, i) => grade(`2026-1${i % 3}-0${i + 1}`, points)))).toContain('au niveau');
  });
});

describe('exercices par semaine', () => {
  it('range chaque exercice dans sa semaine, du lundi au dimanche', () => {
    // Le 24 décembre 2026 est un jeudi ; le 20 un dimanche, le 21 un lundi.
    const weeks = exercisesByWeek(['2026-12-20', '2026-12-21', '2026-12-24', '2026-12-14', '2025-01-01'], '2026-12-24', 3);
    expect(weeks).toEqual([{ monday: '2026-12-07', count: 0 }, { monday: '2026-12-14', count: 2 }, { monday: '2026-12-21', count: 2 }]);
  });

  it('montre entre 6 et 20 semaines, depuis le premier exercice de l’année', () => {
    expect(weeksToShow([], '2026-12-24')).toBe(6);
    expect(weeksToShow(['2026-12-22'], '2026-12-24')).toBe(6);
    expect(weeksToShow(['2026-10-12', '2025-11-03'], '2026-12-24')).toBe(11);
    expect(weeksToShow(['2026-08-20'], '2027-06-01')).toBe(20);
  });
});

describe('notions à retravailler', () => {
  it('additionne les points perdus et garde l’évaluation la plus récente en premier', () => {
    const notions = notionsToReview([
      { evaluation: 'A', href: '/a', day: '2026-10-01', exercises: [{ review: ['boucles'], points: 2, max: 6 }, { review: ['listes'], points: 6, max: 6 }] },
      { evaluation: 'B', href: '/b', day: '2026-12-01', exercises: [{ review: ['boucles', 'fonctions'], points: 3, max: 5 }] },
    ]);
    expect(notions).toEqual([
      { name: 'boucles', lost: 5, from: [{ title: 'B', href: '/b' }, { title: 'A', href: '/a' }] },
      { name: 'fonctions', lost: 1, from: [{ title: 'B', href: '/b' }] },
    ]);
  });
});

describe('moyennes des trimestres', () => {
  const note = (day: string, points: number) => ({ key: day, kind: 'interro' as const, title: '', day, points, max: 20, absent: false, mean: null, comment: '', chapters: '', copy: null, correction: null });

  it('range chaque jour : septembre à décembre, janvier à mars, avril à juin', () => {
    expect(['2026-09-01', '2026-12-31', '2027-01-01', '2027-03-31', '2027-04-01', '2027-06-30'].map(termOf)).toEqual([0, 0, 1, 1, 2, 2]);
  });

  it('calcule une moyenne par trimestre et compare les deux derniers', () => {
    const terms = termsOf([note('2026-11-10', 12), note('2026-12-15', 16), note('2027-02-09', 15.5)]);
    expect(terms.map((term) => term.mean)).toEqual([14, 15.5, null]);
    expect(termTrend(terms)).toBe('+1,5 point par rapport au trimestre précédent.');
    expect(termTrend(termsOf([note('2026-11-10', 12)]))).toBeNull();
  });
});
