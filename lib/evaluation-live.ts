import { challengeHeartbeat, type ChallengeBeat } from "@/app/actions/challenges";
import { evaluationHeartbeat, saveEvaluationAnswer, type EvaluationBeat } from "@/app/actions/evaluations";
import { supabase } from "./supabase";

/*
 * Appels répétés d'une évaluation ou d'un défi surveillé : présence toutes les 10 secondes, enregistrement du code.
 * Le navigateur appelle directement les fonctions de la base, qui vérifient elles-mêmes l'élève, sa copie, le verrou et l'heure.
 * Passer par le site n'ajoutait qu'un intermédiaire. S'il n'y a pas de réponse (base injoignable depuis ce réseau, session à
 * rafraîchir), le même appel repasse par le site : aucune copie ne dépend du seul chemin direct.
 */
async function direct<T>(fonction: string, args: Record<string, string>, lire: (data: any) => T, secours: () => Promise<T>): Promise<T> {
  try {
    const { data, error } = await supabase.rpc(fonction, args);
    if (!error && data) return lire(data);
  } catch {
    // Réseau coupé ou filtré : le chemin de secours répond, ou échoue comme avant.
  }
  return secours();
}

export const beatEvaluation = (attemptId: string) =>
  direct<EvaluationBeat>(
    "eval_heartbeat",
    { p_attempt: attemptId },
    (data) => ({ ok: true, locked: Boolean(data.locked), status: String(data.status), evaluationStatus: String(data.evaluationStatus), lockReason: data.lockReason ?? null }),
    () => evaluationHeartbeat(attemptId),
  );

export const beatChallenge = (challengeId: string) =>
  direct<ChallengeBeat>("challenge_heartbeat", { p_challenge: challengeId }, (data) => ({ ok: true, locked: Boolean(data.locked), lockReason: data.lockReason ?? null }), () => challengeHeartbeat(challengeId));

export const saveAnswer = (attemptId: string, exerciseId: string, code: string) =>
  direct<Awaited<ReturnType<typeof saveEvaluationAnswer>>>(
    "eval_save_answer",
    { p_attempt: attemptId, p_exercise: exerciseId, p_code: code },
    (data) => ({ ok: true, savedAt: String(data) }),
    () => saveEvaluationAnswer(attemptId, exerciseId, code),
  );
