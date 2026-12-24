/**
 * Sujets blancs associés aux interros et DS annoncés : contrôle de la saisie, import d'un fichier .md,
 * lecture de mock_subjects_mine() et état de la correction. Fonctions pures, testées dans tests/mock-subjects.test.ts.
 */
import { DS_MAX_MARKDOWN } from './ds-corrections';

export const MOCK_MAX_ORIGIN = 120;

/** Ouverture de la correction pour une date annoncée. */
export type CorrectionRelease = 'fermee' | 'maintenant' | 'date';

export type MockSubjectInput = {
  title: string;
  /** Année ou origine, facultative. */
  origin: string;
  subject: string;
  correction: string;
};

/** Sujet blanc vu par l'élève : une ligne par date annoncée et par sujet, sans texte. */
export type MyMockSubject = {
  assessmentId: string;
  kind: 'interro' | 'ds';
  assessmentTitle: string;
  /** Jour de l'épreuve, AAAA-MM-JJ. */
  day: string;
  time: string | null;
  subjectId: string;
  title: string;
  origin: string;
  hasCorrection: boolean;
  /** Ouverture de la correction (ISO), ou null tant que l'enseignant ne l'a pas ouverte. */
  correctionAt: string | null;
};

/** Message d'erreur à afficher, ou null si la saisie est complète. */
export function checkMockSubject(input: MockSubjectInput): string | null {
  const title = input.title.trim();
  if (!title || title.length > 200) return 'Le titre doit faire entre 1 et 200 caractères.';
  if (input.origin.trim().length > MOCK_MAX_ORIGIN) return `L'année ou l'origine ne doit pas dépasser ${MOCK_MAX_ORIGIN} caractères.`;
  if (!input.subject.trim()) return 'Le texte du sujet est obligatoire.';
  if (input.subject.length > DS_MAX_MARKDOWN || input.correction.length > DS_MAX_MARKDOWN) return 'Un texte dépasse 200 000 caractères.';
  return null;
}

/** Date d'ouverture à enregistrer. `at` : date choisie (ISO), lue seulement pour « à partir d'une date ». */
export function releaseDate(release: CorrectionRelease, at: string | null, now = new Date()): { value: string | null } | { error: string } {
  if (release === 'fermee') return { value: null };
  if (release === 'maintenant') return { value: now.toISOString() };
  if (!at || Number.isNaN(Date.parse(at))) return { error: "La date d'ouverture de la correction est obligatoire." };
  return { value: new Date(at).toISOString() };
}

export type CorrectionState = 'absente' | 'fermee' | 'programmee' | 'ouverte';

export function correctionState(item: { hasCorrection: boolean; correctionAt: string | null }, now = new Date()): CorrectionState {
  if (!item.hasCorrection) return 'absente';
  if (!item.correctionAt) return 'fermee';
  return Date.parse(item.correctionAt) <= now.getTime() ? 'ouverte' : 'programmee';
}

/** Fichier .md importé : son premier titre « # … » devient le titre du sujet et sort du texte. */
export function splitMarkdownTitle(text: string): { title: string; body: string } {
  const source = text.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  const match = source.match(/^\s*#[ \t]+(.+?)[ \t]*#*[ \t]*(?:\n|$)/);
  if (!match) return { title: '', body: source.trim() };
  return { title: match[1].replace(/[*_`]/g, '').trim(), body: source.slice(match[0].length).trim() };
}

const fold = (text: string) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

/** Sujet ou correction, d'après le nom du fichier : « ds-listes_correction.md ». */
export function isCorrectionFile(fileName: string): boolean {
  return /corrig|correction/.test(fold(fileName));
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const isMockId = (value: unknown): value is string => typeof value === 'string' && UUID.test(value);

/** Réponse de mock_subjects_mine() ; une valeur inattendue donne une liste vide. */
export function parseMyMockSubjects(value: unknown): MyMockSubject[] {
  if (!Array.isArray(value)) return [];
  const rows = value.flatMap((row): MyMockSubject[] => {
    if (!row || !isMockId(row.assessmentId) || !isMockId(row.subjectId) || typeof row.day !== 'string') return [];
    return [{
      assessmentId: row.assessmentId,
      kind: row.kind === 'ds' ? 'ds' : 'interro',
      assessmentTitle: String(row.assessmentTitle ?? ''),
      day: row.day,
      time: typeof row.time === 'string' ? row.time : null,
      subjectId: row.subjectId,
      title: String(row.title ?? ''),
      origin: String(row.origin ?? ''),
      hasCorrection: Boolean(row.hasCorrection),
      correctionAt: typeof row.correctionAt === 'string' ? row.correctionAt : null,
    }];
  });
  // Un sujet associé à plusieurs dates de la classe : sa correction s'ouvre à la première ouverture prévue, comme en base.
  return rows.map((row) => {
    const openings = rows.flatMap((other) => (other.subjectId === row.subjectId && other.correctionAt ? [other.correctionAt] : []));
    return { ...row, correctionAt: openings.sort((a, b) => Date.parse(a) - Date.parse(b))[0] ?? null };
  });
}

/** Table absente de la base (migration pas encore appliquée) : PostgREST ou PostgreSQL. */
export function isMissingTable(error: { code?: string } | null | undefined): boolean {
  return ['PGRST205', 'PGRST202', '42P01', '42883'].includes(error?.code ?? '');
}
