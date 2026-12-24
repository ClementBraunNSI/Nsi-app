import { describe, expect, it } from 'vitest';
import { checkCopyFile, COPY_PATH, matchStudent, readGrade, readPastedGrades } from '../lib/student-copies';

const students = [
  { id: 'a', name: 'Léa Martin' },
  { id: 'b', name: 'Noé Dupont-Roy' },
  { id: 'c', name: 'Léa Martin Durand' },
];

describe('note tapée', () => {
  it('accepte la virgule, le point, le barème et l’absence', () => {
    expect(readGrade('12,5', 20)).toEqual({ points: 12.5, absent: false });
    expect(readGrade(' 7.25 / 10 ', 10)).toEqual({ points: 7.25, absent: false });
    expect(readGrade('ABS', 20)).toEqual({ points: null, absent: true });
    expect(readGrade('', 20)).toEqual({ points: null, absent: false });
  });

  it('refuse ce qui n’est pas une note de ce barème', () => {
    for (const text of ['21', '-3', '12/10', 'douze', '1,234']) expect(readGrade(text, 20), text).toBeNull();
  });
});

describe('copies scannées', () => {
  it('reconnaît l’élève dans le nom du fichier, sans accent ni ordre', () => {
    expect(matchStudent('1NSI1_DUPONT-ROY_Noe', students)?.id).toBe('b');
    expect(matchStudent('durand martin lea', students)?.id).toBe('c');
    expect(matchStudent('martin_lea', students)?.id).toBe('a');
    expect(matchStudent('scan_0012', students)).toBeNull();
    expect(matchStudent('martin', students)).toBeNull();
  });

  it('ne choisit pas entre deux homonymes', () => {
    expect(matchStudent('Léa Martin', [{ id: 'x', name: 'Léa Martin' }, { id: 'y', name: 'Martin Léa' }])).toBeNull();
  });

  it('vérifie le type et la taille', () => {
    expect(checkCopyFile({ type: 'application/pdf', size: 1000 })).toEqual({ ok: true, ext: 'pdf' });
    expect(checkCopyFile({ type: 'application/zip', size: 1000 }).ok).toBe(false);
    expect(checkCopyFile({ type: 'image/png', size: 11 * 1024 * 1024 }).ok).toBe(false);
    expect(COPY_PATH.test('00000000-0000-4000-8000-000000000001/00000000-0000-4000-8000-000000000002.pdf')).toBe(true);
    expect(COPY_PATH.test('../secret.pdf')).toBe(false);
  });
});

describe('colonne collée', () => {
  it('descend à partir de la case quand il n’y a pas de nom', () => {
    expect(readPastedGrades('12\r\nabs\r\n', students, 1, 20)).toEqual({
      grades: [{ studentId: 'b', points: 12, absent: false }, { studentId: 'c', points: null, absent: true }],
      ignored: [],
    });
  });

  it('suit les noms quand ils sont là, et rend les lignes non placées', () => {
    const { grades, ignored } = readPastedGrades('Dupont-Roy Noé\t14,5\nMARTIN\tLéa\t9\nInconnu Paul\t11', students, 0, 20);
    expect(grades).toEqual([{ studentId: 'b', points: 14.5, absent: false }, { studentId: 'a', points: 9, absent: false }]);
    expect(ignored).toEqual(['Inconnu Paul\t11']);
  });
});
