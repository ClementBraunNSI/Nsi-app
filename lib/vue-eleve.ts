/*
 * Vue élève : l'enseignant ouvre le site avec la session d'un élève fictif, pour voir ce que voit un élève.
 * Seule la classe d'essai est concernée : aucun compte réel ne peut être ouvert ainsi. Calcul sans base, testé dans
 * tests/vue-eleve.test.ts ; les sessions sont dans app/actions/vueEleve.ts.
 */

/** Classe des élèves fictifs. Le nom commence par « 1NSI » : le site la traite comme une classe de Première. */
export const CLASSE_ESSAI = "1NSI-TEST";

/** Jeton de retour de l'enseignant : illisible par le navigateur, effacé au retour. */
export const COOKIE_RETOUR = "nsi-retour-admin";
/** Qui est affiché, et les autres élèves fictifs : lu par la barre du bas. Des prénoms inventés, rien d'autre. */
export const COOKIE_VUE = "nsi-vue-eleve";
/** Une demi-journée : ensuite, l'enseignant se reconnecte. */
export const DUREE_VUE = 8 * 60 * 60;

/** Un compte peut être ouvert en vue élève seulement s'il est élève et dans la classe d'essai. */
export const estCompteEssai = (profil: { role?: string | null; classe?: string | null } | null | undefined) =>
  profil?.role === "student" && (profil.classe ?? "").trim() === CLASSE_ESSAI;

/** Évaluation ou défi destiné à la seule classe d'essai : il ne compte pas dans ce qui attend l'enseignant. */
export const seulementEssai = (classes: (string | null | undefined)[] | null | undefined) =>
  Boolean(classes?.length) && classes!.every((classe) => (classe ?? "").trim() === CLASSE_ESSAI);

export const prenomDe = (nom: string | null | undefined) => (nom ?? "").trim().split(/\s+/)[0] || "Élève";

export type Vue = { ici: string; eleves: { id: string; prenom: string }[] };

export const ecrireVue = (vue: Vue) => JSON.stringify([vue.ici, ...vue.eleves.map(({ id, prenom }) => [id, prenom])]);

/** Lit le cookie de la barre ; null s'il manque ou s'il est abîmé. */
export function lireVue(valeur: string | null | undefined): Vue | null {
  if (!valeur) return null;
  try {
    const [ici, ...reste] = JSON.parse(valeur) as [string, ...[string, string][]];
    const eleves = reste.filter((e) => Array.isArray(e) && e.length === 2).map(([id, prenom]) => ({ id: String(id), prenom: String(prenom) }));
    return typeof ici === "string" && eleves.some(({ id }) => id === ici) ? { ici, eleves } : null;
  } catch {
    return null;
  }
}

/** État d'un élève fictif dans le défi d'essai. */
export function etatDefi(copie: { started_at: string | null; finished_at: string | null; passed: boolean; locked: boolean } | undefined) {
  if (!copie?.started_at) return "Pas commencé";
  if (copie.passed) return "Réussi";
  if (copie.finished_at) return "Arrêté";
  return copie.locked ? "Verrouillé" : "En cours";
}

/** État d'un élève fictif dans l'évaluation d'essai. */
export function etatEvaluation(copie: { status: string; locked: boolean; total: string | number | null } | undefined) {
  if (!copie) return "Pas commencée";
  if (copie.status !== "rendue") return copie.locked ? "Verrouillée" : "En cours";
  return copie.total === null ? "Rendue, note à valider" : `Notée ${String(copie.total).replace(".", ",")}/20`;
}
