import { runTrustedPython } from "./run-exercise-check";
import type { NyaocNiveau } from "./nyaoc";

/*
 * Générateur de données du New Year Advent of Code, côté serveur seulement.
 * Les sources (corrections des deux versions et generer_donnees.py) viennent de la base ; elles tournent dans le
 * processus Pyodide isolé des vérifications. Résultat pour une graine : les données de l'élève (littéral Python),
 * la réponse attendue et l'expression de contrôle qui appelle les fonctions de l'élève sur ces données.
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
    donnees, reponse, expression = generateur.controle(niveau, int(demande["jour"]), int(demande["graine"]))
    return {"data": donnees, "answer": reponse, "expr": expression}
`;

export type NyaocInput = { data: string; answer: string; expr: string };

/** Données, réponse attendue et contrôle d'une graine pour un jour et une version ; null si le générateur échoue. */
export async function generateNyaocInput(engine: NyaocEngine, niveau: NyaocNiveau, day: number, seed: number): Promise<NyaocInput | null> {
  const result = await runTrustedPython(
    NYAOC_RUNNER,
    JSON.stringify({ niveau, jour: day, graine: seed }),
    JSON.stringify(engine),
  );
  if (!result || typeof result !== "object") return null;
  const { data, answer, expr } = result as Record<string, unknown>;
  if (typeof data !== "string" || typeof answer !== "string" || typeof expr !== "string" || !data.trim() || !expr.trim()) return null;
  return { data, answer: answer.trim(), expr };
}
