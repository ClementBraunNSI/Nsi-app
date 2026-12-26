/**
 * Évaluations, défi du lundi et entraînement chronométré : ce que la page prépare pour s'afficher comme une fiche
 * d'exercices (components/travail/FeuilleTravail.tsx).
 */
import type { LabExercise } from "@/lib/exercise-catalog";
import type { ChallengeAnswer } from "./challenges";
import type { EvaluationExercise } from "./evaluation-subject";
import { frameExamples, splitExerciseLabel } from "./exercise-sheet";
import { splitStatement } from "./exercise-statement";

/** « Exercice 1 - Les nuits d'hiver (6 points) » : le titre seul. Son numéro et son barème sont écrits à côté. */
export function titreExercice(label: string): string {
  const seul = label
    .replace(/^\s*(?:exercice|question|partie)\s*\d+\s*[-–:.]?\s*/i, "")
    .replace(/\s*\(\s*\d+(?:[.,]\d+)?\s*(?:points?|pts?)\s*\)\s*$/i, "")
    .trim();
  return seul ? splitExerciseLabel(seul).title : label.trim();
}

export type MorceauEnonce = { exemple: boolean; texte: string };

/** Énoncé en Markdown, découpé comme dans une fiche : texte, exemples encadrés, puis les aides à part. */
export function lireEnonce(contenu: string, label = ""): { morceaux: MorceauEnonce[]; indices: string[]; astuce: { titre: string; texte: string } | null; penseBetes: string[] } {
  const parties = splitStatement(contenu, label);
  const texte = [parties.enonce, parties.consignes].filter(Boolean).join("\n\n");
  const morceaux = frameExamples(texte)
    .split(/^\s*<Exemple>\s*$([\s\S]*?)^\s*<\/Exemple>\s*$/m)
    .map((morceau, rang) => ({ exemple: rang % 2 === 1, texte: morceau.trim() }))
    .filter((morceau) => morceau.texte !== "");
  if (parties.exemples) morceaux.push({ exemple: true, texte: `Exemples :\n\n${parties.exemples}` });
  return {
    morceaux,
    indices: parties.hints ?? [],
    astuce: parties.indice ? { titre: parties.indiceTitle || "Indice", texte: parties.indice } : null,
    penseBetes: parties.postIts ?? [],
  };
}

/** Exercice d'une évaluation ou d'un défi, tel que l'éditeur l'attend. L'identifiant est propre à la page : le brouillon d'une fiche n'y entre pas. */
export function exerciceTravail(id: string, exercice: EvaluationExercise, page: { courseId: string; titre: string; verifie: boolean }): LabExercise {
  return {
    id,
    label: exercice.label,
    courseId: page.courseId,
    courseTitle: page.titre,
    content: "",
    starterCode: exercice.starter || undefined,
    sqlSetup: exercice.sqlSetup || undefined,
    pythonPackages: exercice.packages?.length ? exercice.packages : undefined,
    chapter: "",
    level: "",
    fileName: page.courseId,
    type: exercice.type,
    hasVerification: page.verifie,
  };
}

/** Code repris à l'ouverture d'un exercice à niveaux : celui du niveau le plus avancé déjà vérifié. */
export function dernierCode(niveaux: EvaluationExercise[], reponses: Record<string, ChallengeAnswer>): string | undefined {
  return [...niveaux].reverse().map((niveau) => reponses[niveau.id]?.code).find(Boolean);
}
