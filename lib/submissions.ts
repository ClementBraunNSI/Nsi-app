import { createAdminClient } from "@/utils/supabase/admin";

/** Taille maximale d'un rendu, alignée sur la contrainte de la table. */
export const SUBMISSION_LIMIT = 60_000;

export type SubmissionKind = "code" | "reponse";
export type SubmissionStatus = "auto" | "en_attente" | "validee" | "a_revoir";

/**
 * Garde une trace du travail d'un élève dans exercise_submissions.
 * Module serveur, sans "use server" : l'appelant a déjà vérifié l'élève et l'exercice.
 */
export async function recordSubmission(row: {
  userId: string;
  exerciseId: string;
  courseId: string;
  kind: SubmissionKind;
  content: string;
  passed: boolean | null;
  status: SubmissionStatus;
  /** Suivi de frappe : résumé calculé par le serveur, et l'historique complet pour un essai réussi. */
  typing?: unknown;
  /** Carnet d'erreurs : résumé de l'erreur d'un essai refusé. */
  error?: unknown;
}): Promise<{ id: string } | null> {
  const admin = createAdminClient();
  if (!admin) return null;
  const base = {
    user_id: row.userId,
    exercise_id: row.exerciseId,
    course_id: row.courseId,
    kind: row.kind,
    content: row.content.slice(0, SUBMISSION_LIMIT),
    passed: row.passed,
    status: row.status,
    ...(row.typing ? { typing: row.typing } : {}),
  };
  const insert = (values: Record<string, unknown>) => admin.from("exercise_submissions").insert(values).select("id").maybeSingle();
  let { data, error } = await insert(row.error ? { ...base, error: row.error } : base);
  // Base pas encore migrée (colonne error absente) : l'essai est gardé sans le résumé.
  if (error && row.error) ({ data, error } = await insert(base));
  if (error || !data) return null;
  return { id: String(data.id) };
}

export type WrittenAnswerResult = { ok: true; createdAt: string } | { ok: false; error: string };

/**
 * Réponse écrite d'un élève à un exercice sans éditeur, enregistrée en attente de correction. Même règles pour le
 * site (app/actions/submissions.ts) et l'application de bureau (app/api/desktop/reponse) : l'appelant a vérifié
 * l'identité et trouvé l'exercice parmi ceux que l'élève peut ouvrir.
 */
export async function saveWrittenAnswer(input: {
  userId: string;
  role: string | null | undefined;
  exercise: { id: string; courseId: string } | null;
  content: unknown;
}): Promise<WrittenAnswerResult> {
  if (input.role !== "student" && input.role !== "invite") {
    return { ok: false, error: "Seul un compte élève rend une réponse." };
  }
  const text = String(input.content ?? "").trim();
  if (!text) return { ok: false, error: "La réponse est vide." };
  if (text.length > SUBMISSION_LIMIT) return { ok: false, error: "La réponse est trop longue." };
  if (!input.exercise) return { ok: false, error: "Cet exercice n'accepte pas de réponse écrite." };

  const saved = await recordSubmission({
    userId: input.userId,
    exerciseId: input.exercise.id,
    courseId: input.exercise.courseId,
    kind: "reponse",
    content: text,
    passed: null,
    status: "en_attente",
  });
  if (!saved) return { ok: false, error: "La réponse n'a pas pu être enregistrée." };
  return { ok: true, createdAt: new Date().toISOString() };
}
