import { describe, expect, it } from "vitest";
import {
  checkMockSubject,
  correctionState,
  isCorrectionFile,
  isMissingTable,
  parseMyMockSubjects,
  releaseDate,
  splitMarkdownTitle,
} from "../lib/mock-subjects";

// Textes d'essai inventés : aucun sujet réel dans le dépôt, qui est public.
const base = { title: "Sujet d'essai", origin: "", subject: "Texte d'essai", correction: "" };
const now = new Date("2027-01-06T10:00:00Z");
const id = (n: number) => `00000000-0000-4000-8000-00000000000${n}`;

describe("saisie d'un sujet blanc", () => {
  it("accepte un sujet sans correction ni origine", () => {
    expect(checkMockSubject(base)).toBeNull();
  });

  it("refuse un titre, un texte ou une longueur invalides", () => {
    expect(checkMockSubject({ ...base, title: " " })).toMatch(/titre/);
    expect(checkMockSubject({ ...base, subject: "\n" })).toMatch(/sujet est obligatoire/);
    expect(checkMockSubject({ ...base, origin: "x".repeat(121) })).toMatch(/120/);
    expect(checkMockSubject({ ...base, correction: "x".repeat(200001) })).toMatch(/200 000/);
  });

  it("donne la date d'ouverture de la correction", () => {
    expect(releaseDate("fermee", "2027-01-10T17:00:00Z", now)).toEqual({ value: null });
    expect(releaseDate("maintenant", null, now)).toEqual({ value: now.toISOString() });
    expect(releaseDate("date", "2027-01-10T17:00:00Z", now)).toEqual({ value: "2027-01-10T17:00:00.000Z" });
    expect(releaseDate("date", null, now)).toHaveProperty("error");
    expect(releaseDate("date", "demain", now)).toHaveProperty("error");
  });
});

describe("import d'un fichier .md", () => {
  it("sort le premier titre du texte", () => {
    expect(splitMarkdownTitle("\uFEFF# Le **potager**\r\n\r\n## Exercice 1\r\nTexte")).toEqual({ title: "Le potager", body: "## Exercice 1\nTexte" });
  });

  it("garde un texte sans titre, ou qui commence par un titre d'exercice", () => {
    expect(splitMarkdownTitle("Texte seul\n# plus loin")).toEqual({ title: "", body: "Texte seul\n# plus loin" });
    expect(splitMarkdownTitle("## Exercice 1")).toEqual({ title: "", body: "## Exercice 1" });
  });

  it("reconnaît la correction à son nom de fichier", () => {
    expect(isCorrectionFile("potager_correction.md")).toBe(true);
    expect(isCorrectionFile("Corrigé potager.md")).toBe(true);
    expect(isCorrectionFile("potager_sujet.md")).toBe(false);
  });
});

describe("sujets blancs de l'élève", () => {
  const row = { assessmentId: id(1), kind: "ds", assessmentTitle: "", day: "2027-01-15", time: "08:00", subjectId: id(5), title: "Sujet d'essai", origin: "", hasCorrection: true, correctionAt: null };

  it("ignore une réponse inattendue", () => {
    expect(parseMyMockSubjects(null)).toEqual([]);
    expect(parseMyMockSubjects([null, { subjectId: "x" }])).toEqual([]);
  });

  it("ouvre la correction à la première ouverture prévue pour la classe", () => {
    const rows = parseMyMockSubjects([row, { ...row, assessmentId: id(2), correctionAt: "2027-01-09T17:00:00Z" }, { ...row, assessmentId: id(3), correctionAt: "2027-01-05T17:00:00+00:00" }, { ...row, subjectId: id(6) }]);
    expect(rows.map((item) => item.correctionAt)).toEqual(["2027-01-05T17:00:00+00:00", "2027-01-05T17:00:00+00:00", "2027-01-05T17:00:00+00:00", null]);
  });

  it("dit où en est la correction", () => {
    expect(correctionState({ hasCorrection: false, correctionAt: "2027-01-01T00:00:00Z" }, now)).toBe("absente");
    expect(correctionState({ hasCorrection: true, correctionAt: null }, now)).toBe("fermee");
    expect(correctionState({ hasCorrection: true, correctionAt: "2027-01-06T10:00:01Z" }, now)).toBe("programmee");
    expect(correctionState({ hasCorrection: true, correctionAt: "2027-01-06T10:00:00Z" }, now)).toBe("ouverte");
  });
});

describe("base pas encore migrée", () => {
  it("reconnaît une table ou une fonction absente, pas une autre erreur", () => {
    expect(["PGRST205", "PGRST202", "42P01"].every((code) => isMissingTable({ code }))).toBe(true);
    expect(isMissingTable({ code: "42501" })).toBe(false);
    expect(isMissingTable(null)).toBe(false);
  });
});
