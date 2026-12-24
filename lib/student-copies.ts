import { foldText } from "./revisions";

/*
 * Notes et copies papier (table student_copies) : lecture d'une note tapée ou collée, rapprochement des fichiers
 * scannés avec les élèves. Calcul pur, partagé par le navigateur et les actions serveur.
 */

export const COPY_BUCKET = "student-copies";
export const MAX_COPY_BYTES = 10 * 1024 * 1024;
export const COPY_TYPES: Record<string, string> = { "application/pdf": "pdf", "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp" };
export const COPY_ACCEPT = Object.keys(COPY_TYPES).join(",");
export const COPY_PATH = /^[0-9a-f-]{36}\/[0-9a-f-]{36}\.(pdf|png|jpg|webp)$/;
export const MAX_COMMENT = 1000;

export type GradeInput = { points: number | null; absent: boolean };

/** « 12,5 », « 12.5/20 », « abs » ou rien ; null quand le texte n'est pas une note possible sur ce barème. */
export function readGrade(text: string, max: number): GradeInput | null {
  const value = text.trim().toLowerCase().replace(/\s+/g, "");
  if (!value) return { points: null, absent: false };
  if (/^(abs\.?|absente?|a)$/.test(value)) return { points: null, absent: true };
  const match = value.match(/^(\d{1,3}(?:[.,]\d{1,2})?)(?:\/(\d{1,3}))?$/);
  if (!match || (match[2] && Number(match[2]) !== max)) return null;
  const points = Number(match[1].replace(",", "."));
  return points <= max ? { points, absent: false } : null;
}

export const showGrade = (points: number) => String(Math.round(points * 100) / 100).replace(".", ",");

type Student = { id: string; name: string };
const words = (text: string) => foldText(text).split(/[^a-z0-9]+/).filter(Boolean);

/** L'élève dont tous les mots du nom sont dans ce texte ; null si aucun ou plusieurs conviennent. */
export function matchStudent<T extends Student>(text: string, students: T[]): T | null {
  const found = new Set(words(text));
  const fits = students.filter((student) => {
    const name = words(student.name);
    return name.length > 0 && name.every((word) => found.has(word));
  });
  if (fits.length <= 1) return fits[0] ?? null;
  // « Léa Martin » et « Léa Martin Durand » : le nom le plus complet l'emporte, s'il est seul à l'être.
  const longest = Math.max(...fits.map((student) => words(student.name).length));
  const best = fits.filter((student) => words(student.name).length === longest);
  return best.length === 1 ? best[0] : null;
}

export type PastedGrade = GradeInput & { studentId: string };

/**
 * Colonne copiée d'un tableur, collée dans une case de note. Avec les noms, chaque ligne va à son élève ; sans nom,
 * les notes descendent à partir de la case. `ignored` : les lignes qui n'ont pas pu être placées.
 */
export function readPastedGrades(text: string, students: Student[], from: number, max: number): { grades: PastedGrade[]; ignored: string[] } {
  const lines = text.replace(/\r/g, "").split("\n").filter((line, index, all) => line.trim() || index < all.length - 1);
  const grades: PastedGrade[] = [];
  const ignored: string[] = [];
  lines.forEach((line, index) => {
    const cells = line.split(/\t|;/).map((cell) => cell.trim());
    const label = cells.filter((cell) => /[a-zà-ÿ]{2}/i.test(cell) && !/^abs(ente?|\.)?$/i.test(cell)).join(" ");
    const student = label ? matchStudent(label, students) : students[from + index];
    const grade = cells.map((cell) => (cell && cell !== label ? readGrade(cell, max) : null)).filter((item): item is GradeInput => item !== null && (item.absent || item.points !== null)).pop();
    if (student && grade) grades.push({ studentId: student.id, ...grade });
    else if (line.trim()) ignored.push(line.trim().slice(0, 80));
  });
  return { grades, ignored };
}

export type FileCheck = { ok: true; ext: string } | { ok: false; error: string };

export function checkCopyFile(file: { type: string; size: number }): FileCheck {
  const ext = COPY_TYPES[file.type];
  if (!ext) return { ok: false, error: "PDF, PNG, JPEG ou WebP seulement." };
  if (file.size <= 0) return { ok: false, error: "Le fichier est vide." };
  if (file.size > MAX_COPY_BYTES) return { ok: false, error: "Le fichier dépasse 10 Mo." };
  return { ok: true, ext };
}
