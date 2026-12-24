/*
 * Page « Mes notes et ma progression » de l'élève : les notes papier et celles du site dans une seule liste, la moyenne,
 * les exercices validés semaine par semaine et les notions où des points sont perdus. Calcul pur, sans base.
 */

export type GradeKind = "interro" | "ds" | "evaluation" | "rattrapage" | "travail";

export const GRADE_KINDS: Record<GradeKind, string> = {
  interro: "Interro",
  ds: "DS",
  evaluation: "Évaluation sur le site",
  rattrapage: "Rattrapage",
  travail: "Travail noté",
};

export type Grade = {
  key: string;
  kind: GradeKind;
  title: string;
  /** Jour de l'épreuve ou du rendu, AAAA-MM-JJ à Paris. */
  day: string;
  points: number | null;
  max: number;
  absent: boolean;
  /** Moyenne de la classe sur 20 ; null en dessous de 5 copies. */
  mean: number | null;
  comment: string;
  chapters: string;
  /** Copie : fichier scanné, ou page de l'évaluation avec le code rendu. */
  copy: { href: string; scanned: boolean } | null;
  correction: { href: string } | null;
};

export const on20 = (grade: Pick<Grade, "points" | "max">) => (grade.points === null ? null : Math.round((grade.points / grade.max) * 2000) / 100);

export const byDay = (grades: Grade[]) => [...grades].sort((a, b) => a.day.localeCompare(b.day) || a.key.localeCompare(b.key));

/** Année scolaire d'un jour, du 1er août au 31 juillet : « 2026-2027 ». */
export function schoolYear(day: string) {
  const [year, month] = day.split("-").map(Number);
  const start = month >= 8 ? year : year - 1;
  return `${start}-${start + 1}`;
}

/** Moyenne simple des notes ramenées sur 20 : ni coefficient ni absence. */
export function average(grades: Grade[]): number | null {
  const values = grades.map(on20).filter((value): value is number => value !== null);
  return values.length ? Math.round((values.reduce((sum, value) => sum + value, 0) / values.length) * 100) / 100 : null;
}

export type Term = {
  index: 0 | 1 | 2;
  name: string;
  months: string;
  grades: Grade[];
  /** Moyenne simple du trimestre sur 20 ; null tant qu'aucune note n'est publiée. */
  mean: number | null;
};

const TERMS = [
  { name: "1er trimestre", months: "de septembre à décembre" },
  { name: "2e trimestre", months: "de janvier à mars" },
  { name: "3e trimestre", months: "d'avril à juin" },
] as const;

/** Trimestre d'un jour : août ouvre déjà le premier, juillet ferme le troisième. */
export function termOf(day: string): Term["index"] {
  const month = Number(day.slice(5, 7));
  return month >= 8 ? 0 : month <= 3 ? 1 : 2;
}

/** Les trois trimestres d'une même année scolaire, chacun avec ses notes, de la plus récente à la plus ancienne. */
export function termsOf(grades: Grade[]): Term[] {
  return TERMS.map((term, index) => {
    const mine = byDay(grades.filter((grade) => termOf(grade.day) === index)).reverse();
    return { ...term, index: index as Term["index"], grades: mine, mean: average(mine) };
  });
}

/** Écart entre le dernier trimestre noté et celui d'avant ; null s'il n'y en a qu'un. */
export function termTrend(terms: Term[]): string | null {
  const [last, before] = terms.filter((term) => term.mean !== null).reverse();
  if (!before) return null;
  const change = Math.round((last.mean! - before.mean!) * 10) / 10;
  if (change === 0) return "Même moyenne qu'au trimestre précédent.";
  const gap = String(Math.abs(change)).replace(".", ",");
  return `${change > 0 ? "+" : "\u2212"}${gap} point${Math.abs(change) >= 2 ? "s" : ""} par rapport au trimestre précédent.`;
}

export type Week = { monday: string; count: number };

const DAY = 86_400_000;
const iso = (time: number) => new Date(time).toISOString().slice(0, 10);
const mondayOf = (day: string) => {
  const time = Date.parse(`${day}T00:00:00Z`);
  return time - ((new Date(time).getUTCDay() + 6) % 7) * DAY;
};

/** Exercices validés par semaine, la dernière étant celle d'aujourd'hui. `days` : un jour par exercice validé. */
export function exercisesByWeek(days: string[], today: string, weeks: number): Week[] {
  const last = mondayOf(today);
  const counts = new Map<number, number>();
  for (const day of days) counts.set(mondayOf(day), (counts.get(mondayOf(day)) ?? 0) + 1);
  return Array.from({ length: weeks }, (_, index) => {
    const monday = last - (weeks - 1 - index) * 7 * DAY;
    return { monday: iso(monday), count: counts.get(monday) ?? 0 };
  });
}

/** Nombre de semaines à montrer : depuis le premier exercice de l'année scolaire, entre 6 et 20. */
export function weeksToShow(days: string[], today: string) {
  const year = days.filter((day) => schoolYear(day) === schoolYear(today)).sort();
  if (!year.length) return 6;
  return Math.min(20, Math.max(6, Math.round((mondayOf(today) - mondayOf(year[0])) / (7 * DAY)) + 1));
}

export type LostPoints = { evaluation: string; href: string; day: string; exercises: { review: string[]; points: number; max: number }[] };
export type Notion = { name: string; lost: number; from: { title: string; href: string }[] };

/** Notions où des points sont perdus dans les évaluations du site, de la plus coûteuse à la moins coûteuse. */
export function notionsToReview(results: LostPoints[], limit = 5): Notion[] {
  const notions = new Map<string, Notion>();
  for (const result of [...results].sort((a, b) => b.day.localeCompare(a.day))) {
    for (const exercise of result.exercises) {
      const lost = exercise.max - exercise.points;
      if (lost <= 0) continue;
      for (const name of exercise.review) {
        const notion = notions.get(name) ?? { name, lost: 0, from: [] };
        notion.lost += lost / exercise.review.length;
        if (!notion.from.some((item) => item.href === result.href)) notion.from.push({ title: result.evaluation, href: result.href });
        notions.set(name, notion);
      }
    }
  }
  return [...notions.values()].sort((a, b) => b.lost - a.lost || a.name.localeCompare(b.name, "fr")).slice(0, limit);
}

/** Une phrase sur les dernières notes, factuelle : la comparaison porte sur l'élève, jamais sur les autres. */
export function trend(grades: Grade[]): string | null {
  const values = byDay(grades).map(on20).filter((value): value is number => value !== null);
  if (values.length < 4) return null;
  const mean = (list: number[]) => list.reduce((sum, value) => sum + value, 0) / list.length;
  const change = mean(values.slice(-2)) - mean(values.slice(0, -2));
  if (Math.abs(change) < 1) return "Les deux dernières notes sont au niveau des précédentes.";
  const gap = String(Math.round(Math.abs(change) * 10) / 10).replace(".", ",");
  return `${change > 0 ? "+" : "\u2212"}${gap} point${Math.abs(change) >= 2 ? "s" : ""} sur les deux dernières notes.`;
}
