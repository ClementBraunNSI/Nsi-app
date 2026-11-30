import { runTrustedPython } from "./run-exercise-check";
import type { NyaocNiveau } from "./nyaoc";

/*
 * Générateur de données du New Year Advent of Code, côté serveur seulement.
 * Les sources (corrections des deux versions et generer_donnees.py) viennent de la base ; elles tournent dans le
 * processus Pyodide isolé des vérifications. Le résultat : le fichier de données de l'élève et la réponse attendue.
 */

export type NyaocEngine = { corrections_premiere: string; corrections_terminale: string; generer_donnees: string };

const NYAOC_RUNNER = String.raw`
import json
import sys
import types


def _nsi_module(nom, source):
    module = types.ModuleType(nom)
    module.__file__ = "/nyaoc/" + nom + ".py"
    sys.modules[nom] = module
    exec(compile(source, nom + ".py", "exec"), module.__dict__)
    return module


def _nsi_run(user, tests):
    demande = json.loads(user)
    sources = json.loads(tests)
    _nsi_module("corrections_premiere", sources["corrections_premiere"])
    _nsi_module("corrections_terminale", sources["corrections_terminale"])
    generateur = _nsi_module("generer_donnees", sources["generer_donnees"])
    niveau = "Première" if demande["niveau"] == "premiere" else "Terminale"
    jour = int(demande["jour"])
    graine = int(demande["graine"])
    donnees, reponse = generateur.GENERATEURS[niveau](jour, graine)
    return {"data": generateur.fichier_donnees(niveau, jour, graine, donnees), "answer": str(reponse)}
`;

export type NyaocInput = { data: string; answer: string };

/** Données et réponse attendue d'une graine pour un jour et une version ; null si le générateur échoue. */
export async function generateNyaocInput(engine: NyaocEngine, niveau: NyaocNiveau, day: number, seed: number): Promise<NyaocInput | null> {
  const result = await runTrustedPython(
    NYAOC_RUNNER,
    JSON.stringify({ niveau, jour: day, graine: seed }),
    JSON.stringify(engine),
  );
  if (!result || typeof result !== "object") return null;
  const { data, answer } = result as Record<string, unknown>;
  if (typeof data !== "string" || typeof answer !== "string" || !data.trim() || !answer.trim()) return null;
  return { data, answer: answer.trim() };
}
