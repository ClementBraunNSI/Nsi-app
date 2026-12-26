import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { dernierCode, exerciceTravail, lireEnonce, titreExercice } from "../lib/feuille-travail";
import type { EvaluationExercise } from "../lib/evaluation-subject";

const exercice = (id: string): EvaluationExercise => ({ id, label: id, type: "python", statement: "", starter: "", sqlSetup: "", packages: [] });

describe("évaluations et défi affichés comme une fiche", () => {
  it("retire du titre le numéro et le barème, écrits à côté", () => {
    expect(titreExercice("Exercice 1 - Les nuits d'hiver (6 points)")).toBe("Les nuits d'hiver");
    expect(titreExercice("Exercice 12 : Le registre (2,5 pts)")).toBe("Le registre");
    expect(titreExercice("2.3 [Facile] - Somme d'une liste")).toBe("Somme d'une liste");
    expect(titreExercice("La réserve de noisettes")).toBe("La réserve de noisettes");
    expect(titreExercice("Exercice 3")).toBe("Exercice 3");
  });

  it("encadre les exemples et met les aides à part, sans perdre de texte", () => {
    const enonce = [
      "Écrire une fonction `reserve(noisettes)`.", "",
      "Exemples :", "", "```python", "reserve([3])  # renvoie 3", "```", "",
      "La fonction `sum` n'est pas autorisée.", "",
      "<PostIt>", "", "- `total = 0`", "", "</PostIt>", "",
      "<Indices>", "<Indice>Parcourir la liste.</Indice>", "<Indice>pseudo-code</Indice>", "</Indices>",
    ].join("\n");
    const { morceaux, indices, astuce, penseBetes } = lireEnonce(enonce, "La réserve");
    expect(morceaux.map(({ exemple }) => exemple)).toEqual([false, true, false]);
    expect(morceaux[1].texte).toContain("reserve([3])");
    expect(morceaux[2].texte).toContain("pas autorisée");
    expect(morceaux.map(({ texte }) => texte).join()).not.toMatch(/<\/?(Exemple|PostIt|Indices?)>/);
    expect(penseBetes).toEqual(["- `total = 0`"]);
    expect(indices).toEqual(["Parcourir la liste.", "pseudo-code"]);
    expect(astuce).toBeNull();
  });

  it("ne montre jamais une correction ni des tests laissés dans un énoncé", () => {
    const texte = JSON.stringify(lireEnonce("Écrire f.\n\n<Correction>def f(): return 42</Correction>\n<Verification>assert f() == 42</Verification>"));
    expect(texte).not.toContain("42");
  });

  it("reprend le code du niveau le plus avancé déjà vérifié", () => {
    const niveaux = [exercice("a"), exercice("a-2")];
    const reponse = (code: string) => ({ code, passed: true, attempts: 1 });
    expect(dernierCode(niveaux, { a: reponse("un"), "a-2": reponse("deux") })).toBe("deux");
    expect(dernierCode(niveaux, { a: reponse("un") })).toBe("un");
    expect(dernierCode(niveaux, {})).toBeUndefined();
  });

  it("n'offre la vérification que là où elle existe", () => {
    const page = { courseId: "evaluation", titre: "Éval", verifie: false };
    expect(exerciceTravail("x", exercice("a"), page).hasVerification).toBe(false);
  });

  it("garde l'éditeur verrouillé pendant une épreuve", () => {
    const lire = (chemin: string) => readFileSync(new URL(`../${chemin}`, import.meta.url), "utf8");
    for (const page of ["components/evaluations/EvaluationRunner.tsx", "components/challenges/ProctoredChallenge.tsx"]) {
      expect(lire(page)).toMatch(/<FeuilleTravail[\s\S]*?\bverrouille\r?\n/);
      // La copie n'est permise que depuis l'éditeur, reconnu à cette classe.
      expect(lire(page)).toContain('closest?.(".fiche-code")');
    }
    const editeur = lire("components/sheet/SheetCode.tsx");
    expect(editeur).toContain("className={`fiche-code$");
    expect(editeur).toContain("contextmenu: !lockdown");
    expect(editeur).toContain("dropIntoEditor: { enabled: !lockdown }");
  });
});
