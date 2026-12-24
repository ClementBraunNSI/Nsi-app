import { describe, expect, it } from "vitest";
import { buildChapters, buildRows, chapterPosition, chapterSummary, notionName, sheetToResume, type ChapterResource } from "../lib/chapter-rows";
import { chapterImageFromData, getResourceKind } from "../lib/chapter-utils";
import { listMarkdownFilesForContentLevel } from "../lib/course-utils";
import { readLevelResources, readSheetChapter } from "../lib/level-chapters";
import { NSI_LEVELS } from "../lib/nsi-levels";

const teacher = { isElevated: true, isAuthenticated: true };
const visitor = { isElevated: false, isAuthenticated: false };

const sheet = (title: string, kind: ChapterResource["kind"], extra: Partial<ChapterResource> = {}): ChapterResource => ({
  slug: title,
  title,
  description: "",
  href: `/cours/1nsi/${encodeURIComponent(title)}`,
  kind,
  order: 999,
  exercises: 0,
  done: 0,
  group: null,
  ...extra,
});
const version = (name: string, code: string) => sheet(`Projet ${name}`, "projet", { group: { id: "g", title: "Le projet", version: name, code } });

describe("lignes d'un chapitre", () => {
  it("réunit le cours et sa fiche d'exercices du même nom", () => {
    const rows = buildRows([sheet("Exercices : Les listes", "exercices"), sheet("Les listes", "cours")]);
    expect(rows.map((row) => [row.name, row.items.map((item) => item.label)])).toEqual([["Les listes", ["Cours", "Exercices"]]]);
  });

  it("garde l'annexe d'un groupe hors des boutons, sans avancer la ligne", () => {
    const annex = sheet("Fichiers", "cours", { group: { id: "g", title: "Le projet", version: "Fichiers (ZIP)", annex: true } });
    const rows = buildRows([annex, sheet("Un cours", "cours"), version("Français", "FR"), version("Anglais", "EN")]);
    expect(rows.map((row) => row.name)).toEqual(["Un cours", "Le projet"]);
    expect(rows[1].versions).toBe(true);
    expect(rows[1].annexes.map((item) => item.label)).toEqual(["Fichiers (ZIP)"]);
  });

  it("numérote deux fiches du même type", () => {
    const group = { id: "tris", title: "Les tris" };
    const [row] = buildRows([sheet("A", "exercices", { group }), sheet("B", "exercices", { group })]);
    expect(row.items.map((item) => item.label)).toEqual(["Exercices 1", "Exercices 2"]);
  });

  it("raccourcit les titres sans les vider", () => {
    expect(notionName("Exercices : Les listes")).toBe("Les listes");
    expect(notionName("TP Python : Géolocalisation")).toBe("Géolocalisation");
    expect(notionName("Projet")).toBe("Projet");
  });
});

describe("précédente et suivante", () => {
  it("compte les versions d'une activité pour une seule étape", () => {
    const rows = buildRows([sheet("Un cours", "cours"), version("Français", "FR"), version("Anglais", "EN"), sheet("Zoo", "projet")]);
    const english = rows[1].items.find((item) => item.label === "Anglais")!;
    const position = chapterPosition(rows, english.href)!;
    expect(position.previous?.name).toBe("Un cours");
    expect(position.next?.name).toBe("Zoo");
    expect(chapterPosition(rows, position.next!.href)?.previous?.href).toBe(rows[1].items[0].href);
  });
});

describe("chapitres d'un niveau", () => {
  it("réunit deux écritures d'un même nom et finit par les fiches réservées", () => {
    const chapters = buildChapters([
      { ...sheet("a", "cours"), chapter: "Cours particuliers" },
      { ...sheet("b", "cours"), chapter: "Réseaux" },
      { ...sheet("c", "exercices"), chapter: "Reseaux" },
    ]);
    expect(chapters.map((chapter) => [chapter.id, chapter.total, chapter.isPrivate])).toEqual([
      ["reseaux", 2, false],
      ["cours-particuliers", 1, true],
    ]);
    expect(chapterSummary(chapters[0])).toBe("1 cours, 1 fiche d'exercices");
  });

  it("propose de reprendre la fiche commencée la plus avancée", () => {
    const chapters = buildChapters([
      { ...sheet("a", "exercices", { exercises: 10, done: 2 }), chapter: "X" },
      { ...sheet("b", "exercices", { exercises: 10, done: 8 }), chapter: "X" },
      { ...sheet("c", "exercices", { exercises: 10, done: 10 }), chapter: "X" },
    ]);
    expect(sheetToResume(chapters)?.item.title).toBe("b");
  });

  it("lit le type écrit dans l'en-tête avant de le deviner", () => {
    expect(getResourceKind({ title: "Gestion de projet", slug: "x", description: "", type: "cours" })).toBe("cours");
    expect(getResourceKind({ title: "Gestion des risques", slug: "x", description: "Les risques d'un projet" })).toBe("cours");
    expect(getResourceKind({ title: "Images en HTML", slug: "x", description: "Mini-activité" })).toBe("tp");
  });

  it.each(Object.keys(NSI_LEVELS))("affiche une fois chaque fiche du niveau %s et la retrouve depuis sa page", (folder) => {
    const resources = readLevelResources(folder, teacher);
    const chapters = buildChapters(resources);
    const shown = chapters.flatMap((chapter) => chapter.rows.flatMap((row) => [...row.items, ...row.annexes].map((item) => item.slug)));
    expect(shown.sort()).toEqual(listMarkdownFilesForContentLevel(folder).map((file) => file.slug).sort());

    // Deux noms différents ne doivent pas tomber sur la même adresse (?chapitre=…).
    const spelled = new Set(resources.map((resource) => resource.chapter));
    expect(chapters.map((chapter) => chapter.name).sort()).toEqual([...spelled].sort());
  });

  it("suit l'ordre affiché, du premier au dernier, dans chaque chapitre de Première", () => {
    for (const chapter of buildChapters(readLevelResources("2", visitor))) {
      const order = chapter.rows.flatMap((row) => [...row.items, ...row.annexes].map((item) => item.href));
      const first = chapter.rows[0].items[0];
      const position = readSheetChapter("2", first.slug, visitor)!.position;
      expect(position.steps.map((step) => step.href)).toEqual(order);
      expect(position.previous).toBeNull();
    }
  });

  it("n'envoie jamais les comptes nommés dans `audience`", () => {
    for (const resource of readLevelResources("particuliers", teacher)) expect(JSON.stringify(resource)).not.toMatch(/"audience"|"accounts":|@/);
    expect(readLevelResources("particuliers", visitor).every((resource) => resource.access === "public")).toBe(true);
  });

  it("garde l'illustration de chaque chapitre de SNI", () => {
    for (const chapter of buildChapters(readLevelResources("0", visitor))) expect(chapterImageFromData("0", chapter.name)).toContain("/images/chapitres/0/");
  });
});
