import { describe, expect, it } from "vitest";
import { providedBlocks, providedHead } from "../components/sheet/code-theme";

const PILE = [
  "class Pile:",
  "    def __init__(self):",
  "        self.elements = []",
  "",
  "    def est_vide(self):",
  "        return len(self.elements) == 0",
];
const lines = (...parts: string[]) => parts.join("\n");

describe("code fourni par un exercice", () => {
  it("replie la classe placée avant la fonction à écrire", () => {
    const starter = lines(...PILE, "", "", "def renverser(p):", "    ...");
    expect(providedBlocks(starter, starter)).toEqual([{ start: 1, end: 6 }]);
  });

  it("reconnaît une valeur à compléter et un corps réduit à pass", () => {
    const values = lines(...PILE, "", "contenu = ...", "a = ...");
    expect(providedBlocks(values, values)).toEqual([{ start: 1, end: 6 }]);
    const empty = lines(...PILE, "", "class File:", "    pass");
    expect(providedBlocks(empty, empty)).toEqual([{ start: 1, end: 6 }]);
  });

  it("ne prend pas pour une partie à écrire des points dans un texte ou un commentaire", () => {
    const starter = lines(...PILE, "", "# à suivre ...", 'print("...")');
    expect(providedBlocks(starter, starter)).toEqual([]);
  });

  it("garde ouverte la fonction qui contient la partie à écrire", () => {
    const starter = lines("def neurone(x):", "    somme = 0", "    for v in x:", "        somme = ...", "    return somme");
    expect(providedBlocks(starter, starter)).toEqual([]);
  });

  it("garde ouverte la classe à compléter, avec ses méthodes déjà écrites", () => {
    const own = lines(...PILE, "", "    def vider(self):", "        ...");
    expect(providedBlocks(own, own)).toEqual([]);
    const both = lines(...PILE.map((line) => line.replace("Pile", "File")), "", "", own);
    expect(providedBlocks(both, both)).toEqual([{ start: 1, end: 6 }]);
  });

  it("sans partie à écrire, laisse visibles les fonctions à reprendre et la dernière définition", () => {
    const functions = lines("def f(x):", "    if x:", "        return True", "    else:", "        return False", "", "def g(x):", "    return x");
    expect(providedBlocks(functions, functions)).toEqual([]);
    const classes = lines(...PILE, "", "class PileMin:", "    def __init__(self):", "        self.valeurs = Pile()", "        self.minimums = Pile()");
    expect(providedBlocks(classes, classes)).toEqual([{ start: 1, end: 6 }]);
    expect(providedBlocks(lines(...PILE), lines(...PILE))).toEqual([]);
  });

  it("ne replie pas une classe que l'élève a modifiée", () => {
    const starter = lines(...PILE, "", "def renverser(p):", "    ...");
    expect(providedBlocks(starter, starter.replace("== 0", "< 1"))).toEqual([]);
  });

  it("donne les lignes cachées au-dessus de l'éditeur tactile", () => {
    const starter = lines(...PILE, "", "", "def renverser(p):", "    ...");
    expect(providedHead(starter, starter)).toEqual({ titles: [{ line: 1, text: "class Pile:" }], lines: 8 });
    // Un élève qui efface toute la partie visible ne voit pas revenir le code replié.
    expect(providedHead(starter, lines(...PILE, "", "", ""))).toEqual({ titles: [{ line: 1, text: "class Pile:" }], lines: 8 });
    // Une ligne en dehors des classes doit rester visible.
    const imported = lines("import math", "", starter);
    expect(providedHead(imported, imported)).toBeNull();
  });
});
