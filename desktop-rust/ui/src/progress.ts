// Progression façon jeu : rang du renard, niveaux, prochaine mission. Fonctions pures, testées dans progress.test.ts.
import type { Catalogue, ExerciseSummary, Sheet } from './api';

export const LEVELS: Record<string, { label: string; short: string }> = {
  '0': { label: 'SNI', short: 'SNI' },
  '1': { label: 'SNT', short: '2de' },
  '2': { label: 'Première NSI', short: '1re' },
  '3': { label: 'Terminale NSI', short: 'Tle' },
  '4': { label: 'BTS SIO', short: 'BTS' },
};

export function levelLabel(level: string): string {
  return LEVELS[level]?.label ?? `Niveau ${level}`;
}

export const RANKS = [
  { min: 0, name: 'Renardeau' },
  { min: 5, name: 'Éclaireur' },
  { min: 15, name: 'Pisteur' },
  { min: 30, name: 'Chasseur' },
  { min: 60, name: 'Stratège' },
  { min: 100, name: 'Légende de la tanière' },
] as const;

export type Rank = { name: string; index: number; done: number; floor: number; next: number | null; ratio: number };

/** Rang d'après le nombre d'exercices validés, avec la progression vers le rang suivant. */
export function rankOf(done: number): Rank {
  let index = 0;
  for (let i = 0; i < RANKS.length; i += 1) if (done >= RANKS[i].min) index = i;
  const floor = RANKS[index].min;
  const next = index + 1 < RANKS.length ? RANKS[index + 1].min : null;
  const ratio = next === null ? 1 : (done - floor) / (next - floor);
  return { name: RANKS[index].name, index, done, floor, next, ratio };
}

/** Exercices réalisables dans l'application : Python, avec ou sans vérification. */
export function playable(exercise: ExerciseSummary): boolean {
  return exercise.type === 'python';
}

export type SheetProgress = { done: number; total: number; ratio: number; complete: boolean };

export function sheetProgress(sheet: Sheet, done: Set<string>): SheetProgress {
  const counted = sheet.exercises.filter((exercise) => exercise.hasVerification);
  const total = counted.length;
  const finished = counted.filter((exercise) => done.has(exercise.id)).length;
  return { done: finished, total, ratio: total === 0 ? 0 : finished / total, complete: total > 0 && finished === total };
}

export type SheetLock = {
  /** Le verrou s'applique encore : des exercices du niveau `level` restent à valider. */
  active: boolean;
  level: string;
  done: number;
  total: number;
  locked: Set<string>;
};

/**
 * Verrou d'une fiche, même règle que lib/exercise-gate.ts sur le site : les exercices du niveau `gate.level`
 * s'ouvrent un par un, chacun une fois le précédent validé ; le reste de la fiche s'ouvre quand tout ce niveau l'est.
 */
export function sheetLock(sheet: Sheet, done: Set<string>): SheetLock {
  const ids = sheet.gate?.ids ?? [];
  const finished = ids.filter((id) => done.has(id)).length;
  const active = ids.length > 0 && finished < ids.length;
  const locked = new Set<string>();
  if (active) {
    const firstTodo = ids.findIndex((id) => !done.has(id));
    for (const exercise of sheet.exercises) {
      const rank = ids.indexOf(exercise.id);
      if (rank < 0 || rank > firstTodo) locked.add(exercise.id);
    }
  }
  return { active, level: sheet.gate?.level ?? '', done: finished, total: ids.length, locked };
}

export type Chapter = { level: string; chapter: string; art: string | null; sheets: Sheet[] };

/** Chapitres par niveau, dans l'ordre du catalogue. */
export function chaptersByLevel(sheets: Sheet[]): Map<string, Chapter[]> {
  const levels = new Map<string, Chapter[]>();
  for (const sheet of sheets) {
    const chapters = levels.get(sheet.level) ?? [];
    let chapter = chapters.find((item) => item.chapter === sheet.chapter);
    if (!chapter) {
      chapter = { level: sheet.level, chapter: sheet.chapter, art: sheet.art, sheets: [] };
      chapters.push(chapter);
    }
    chapter.sheets.push(sheet);
    levels.set(sheet.level, chapters);
  }
  return new Map([...levels.entries()].sort(([a], [b]) => a.localeCompare(b)));
}

export type Mission = { sheet: Sheet; exercise: ExerciseSummary };

/**
 * Prochaine mission : la fiche commencée la plus avancée sans être finie, sinon la première fiche non commencée.
 * Dans la fiche, le premier exercice vérifié et pas encore validé.
 */
export function nextMission(catalogue: Pick<Catalogue, 'sheets' | 'done'>): Mission | null {
  const done = new Set(catalogue.done);
  const candidates = catalogue.sheets
    .map((sheet) => ({ sheet, progress: sheetProgress(sheet, done) }))
    .filter(({ sheet, progress }) => progress.total > 0 && !progress.complete && sheet.exercises.some(playable));
  const started = candidates.filter(({ progress }) => progress.done > 0).sort((a, b) => b.progress.ratio - a.progress.ratio);
  const pick = started[0] ?? candidates[0];
  if (!pick) return null;
  const { locked } = sheetLock(pick.sheet, done);
  const exercise = pick.sheet.exercises.find((item) => playable(item) && item.hasVerification && !done.has(item.id) && !locked.has(item.id));
  return exercise ? { sheet: pick.sheet, exercise } : null;
}

/** Numéro court d'un exercice (« 2.3 » dans « 2.3 Somme des carrés »), sinon sa position. */
export function exerciseMarker(label: string, index: number): string {
  return label.match(/^(\d+(?:\.\d+)*)\b/)?.[1] ?? String(index + 1);
}

export function stripMarker(label: string): string {
  return label.replace(/^\d+(?:\.\d+)*\s*[.)-]?\s*/, '') || label;
}
