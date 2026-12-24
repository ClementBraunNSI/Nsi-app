/**
 * Accueil de l'élève (/espace) : fiche à reprendre, travail à faire et évaluations à venir, dans l'ordre où la page
 * les montre. Fonctions pures, sans base ni fichiers : testées dans tests/espace.test.ts.
 */
import type { ClassAssessment } from './class-info';
import type { MyMockSubject } from './mock-subjects';

// ---------- Progression ----------

export type SheetProgress = {
  /** Page de la fiche. */
  href: string;
  name: string;
  /** Un caractère par exercice, dans l'ordre de la fiche : « 1 » validé, « 0 » à faire. */
  steps: string;
  done: number;
  total: number;
};

export type ChapterProgress = {
  id: string;
  name: string;
  image: string | null;
  sheets: SheetProgress[];
  done: number;
  total: number;
};

export function sheetProgress(sheet: { href: string; name: string; ids: string[] }, completed: ReadonlySet<string>): SheetProgress {
  const steps = sheet.ids.map((id) => (completed.has(id) ? '1' : '0')).join('');
  return { href: sheet.href, name: sheet.name, steps, done: steps.split('1').length - 1, total: sheet.ids.length };
}

export const isComplete = (sheet: SheetProgress) => sheet.total > 0 && sheet.done >= sheet.total;
const isStarted = (sheet: SheetProgress) => sheet.done > 0 && !isComplete(sheet);

/**
 * Fiche à reprendre, dans cet ordre :
 * 1. la dernière travaillée, si elle n'est pas finie ;
 * 2. celle du prochain devoir ;
 * 3. la plus avancée des fiches commencées ;
 * 4. une fiche donnée à l'élève et pas encore commencée ;
 * 5. la suivante du chapitre qui vient d'être terminé ;
 * 6. pour commencer : le chapitre d'introduction, sinon la première fiche.
 */
export function pickResume(input: {
  chapters: ChapterProgress[];
  /** Fiches données à l'élève (cours particuliers, reprise). */
  given: SheetProgress[];
  /** Pages des exercices validés, de la plus récente à la plus ancienne. */
  recent: string[];
  /** Pages des devoirs à faire, du plus proche au plus lointain. */
  homework: string[];
}): SheetProgress | null {
  const { chapters, given, recent, homework } = input;
  const all = [...given, ...chapters.flatMap((chapter) => chapter.sheets)].filter((sheet) => sheet.total > 0);
  const at = (href: string | undefined) => all.find((sheet) => sheet.href === href);
  const open = (sheet: SheetProgress | undefined) => (sheet && !isComplete(sheet) ? sheet : null);

  const last = at(recent[0]);
  if (open(last)) return last!;
  for (const href of homework) if (open(at(href))) return at(href)!;
  const started = all.filter(isStarted).sort((a, b) => b.done / b.total - a.done / a.total);
  if (started[0]) return started[0];
  const notDone = given.find((sheet) => sheet.total > 0 && !isComplete(sheet));
  if (notDone) return notDone;
  const chapter = last && chapters.find((item) => item.sheets.some((sheet) => sheet.href === last.href));
  const next = chapter?.sheets.find((sheet) => sheet.total > 0 && !isComplete(sheet));
  if (next) return next;
  const intro = chapters.find((item) => /^(introduction|programmation python)/i.test(item.name) && item.done < item.total);
  return [...(intro ? [intro] : []), ...chapters].flatMap((item) => item.sheets).find((sheet) => sheet.total > 0 && !isComplete(sheet)) ?? null;
}

/** Renard de l'illustrateur : il dort quand tout est fait, attend, marche, puis bondit dans la dernière ligne droite. */
export type FoxMood = 'repos' | 'assis' | 'marche' | 'bond';

export function foxMood(resume: SheetProgress | null, openTasks: number): FoxMood {
  if (!resume) return openTasks === 0 ? 'repos' : 'assis';
  if (resume.done === 0) return 'assis';
  return resume.done / resume.total >= 0.75 ? 'bond' : 'marche';
}

// ---------- Dates ----------

const parisDay = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Paris' });

/** Jours entre aujourd'hui (heure de Paris) et un jour AAAA-MM-JJ ; négatif s'il est passé. */
export function daysUntil(day: string, now: Date): number {
  return Math.round((Date.parse(`${day}T00:00:00Z`) - Date.parse(`${parisDay.format(now)}T00:00:00Z`)) / 86_400_000);
}

export const parisDayOf = (iso: string) => parisDay.format(new Date(iso));

export function inDays(days: number): string {
  if (days === 0) return "aujourd'hui";
  if (days === 1) return 'demain';
  if (days === -1) return 'hier';
  return days > 0 ? `dans\u00a0${days}\u00a0jours` : `il y a ${-days}\u00a0jours`;
}

// ---------- À faire ----------

export type HomeworkInput = {
  id: string;
  title: string;
  description: string | null;
  due_at: string | null;
  page_path: string | null;
  status: 'assigned' | 'done';
  exerciseDone: number;
  exerciseTotal: number;
};

export type GivenEvaluation = { id: string; title: string; kind: 'rattrapage' | 'travail' | 'evaluation'; started: boolean };

export type Task = {
  key: string;
  kind: 'evaluation' | 'rattrapage' | 'travail' | 'devoir';
  title: string;
  description: string | null;
  href: string | null;
  dueAt: string | null;
  late: boolean;
  /** Exercices validés sur le total ; total à 0 quand le travail n'a pas d'exercice vérifié. */
  done: number;
  total: number;
  started: boolean;
  /** Devoir sans exercice vérifié : l'élève le marque lui-même comme terminé. */
  homeworkId: string | null;
};

/**
 * Travail à faire : évaluation ouverte, puis devoirs à venir du plus proche au plus lointain, fiches données,
 * travaux sans date, et enfin les retards, du plus récent au plus ancien.
 */
export function buildTasks(homework: HomeworkInput[], given: GivenEvaluation[], now: Date): Task[] {
  const time = (task: Task) => (task.dueAt ? Date.parse(task.dueAt) : 0);
  const fromHomework = homework
    .filter((item) => item.status !== 'done')
    .map((item): Task => ({
      key: `devoir-${item.id}`,
      kind: 'devoir',
      title: item.title,
      description: item.description?.trim() || null,
      href: item.page_path?.startsWith('/') ? item.page_path : null,
      dueAt: item.due_at,
      late: item.due_at ? Date.parse(item.due_at) < now.getTime() : false,
      done: item.exerciseDone,
      total: item.exerciseTotal,
      started: item.exerciseDone > 0,
      homeworkId: item.exerciseTotal === 0 ? item.id : null,
    }));
  const fromSheets = given.map((item): Task => ({
    key: `fiche-${item.id}`,
    kind: item.kind,
    title: item.title,
    description: null,
    href: `/evaluations/${item.id}`,
    dueAt: null,
    late: false,
    done: 0,
    total: 0,
    started: item.started,
    homeworkId: null,
  }));
  return [
    ...fromSheets.filter((task) => task.kind === 'evaluation'),
    ...fromHomework.filter((task) => task.dueAt && !task.late).sort((a, b) => time(a) - time(b)),
    ...fromSheets.filter((task) => task.kind === 'rattrapage'),
    ...fromSheets.filter((task) => task.kind === 'travail'),
    ...fromHomework.filter((task) => !task.dueAt),
    ...fromHomework.filter((task) => task.late).sort((a, b) => time(b) - time(a)),
  ];
}

// ---------- Évaluations à venir ----------

/** Dans les 14 jours qui précèdent l'épreuve, la page propose les exercices à refaire. */
export const REVISION_WINDOW = 14;

export type RevisionPlanInput<Item> = {
  assessment: { id: string };
  items: Item[];
  sheets: { courseId: string; courseTitle: string }[];
  unmatched: string[];
};

export type UpcomingEvaluation<Item> = {
  id: string;
  kind: ClassAssessment['kind'];
  title: string;
  day: string;
  time: string | null;
  days: number;
  chapters: string;
  /** Fiches à réviser, avec l'avancement de l'élève. */
  sheets: SheetProgress[];
  unmatched: string[];
  /** Exercices à refaire : seulement dans les 14 derniers jours. */
  redo: Item[];
  subjects: MyMockSubject[];
};

/** Réunit la date annoncée, ses fiches, ses exercices à refaire et ses sujets blancs, de la plus proche à la plus lointaine. */
export function upcomingEvaluations<Item>(
  assessments: ClassAssessment[],
  plans: RevisionPlanInput<Item>[],
  subjects: MyMockSubject[],
  sheetsByCourse: ReadonlyMap<string, SheetProgress>,
  now: Date,
): UpcomingEvaluation<Item>[] {
  return assessments
    .map((item) => {
      const plan = plans.find((other) => other.assessment.id === item.id);
      const days = daysUntil(item.day, now);
      const sheets = (plan?.sheets ?? []).flatMap((sheet) => sheetsByCourse.get(sheet.courseId) ?? []);
      return {
        id: item.id,
        kind: item.kind,
        title: item.title,
        day: item.day,
        time: item.time,
        days,
        chapters: item.chapters,
        sheets: sheets.filter((sheet, index) => sheets.findIndex((other) => other.href === sheet.href) === index),
        unmatched: plan?.unmatched ?? [],
        redo: days <= REVISION_WINDOW ? plan?.items ?? [] : [],
        subjects: subjects.filter((subject) => subject.assessmentId === item.id),
      };
    })
    .filter((item) => item.days >= 0)
    .sort((a, b) => a.day.localeCompare(b.day) || (a.time ?? '').localeCompare(b.time ?? ''));
}
