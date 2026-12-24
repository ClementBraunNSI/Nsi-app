import { describe, expect, it } from "vitest";
import {
  buildTasks,
  daysUntil,
  foxMood,
  inDays,
  pickResume,
  sheetProgress,
  upcomingEvaluations,
  type ChapterProgress,
  type HomeworkInput,
  type SheetProgress,
} from "../lib/espace";

const sheet = (name: string, done: number, total: number): SheetProgress => ({ href: `/cours/essai/${name}`, name, steps: "1".repeat(done).padEnd(total, "0"), done, total });
const chapter = (name: string, sheets: SheetProgress[]): ChapterProgress => ({
  id: name,
  name,
  image: null,
  sheets,
  done: sheets.reduce((sum, item) => sum + item.done, 0),
  total: sheets.reduce((sum, item) => sum + item.total, 0),
});
const resume = (chapters: ChapterProgress[], rest: Partial<Parameters<typeof pickResume>[0]> = {}) =>
  pickResume({ chapters, given: [], recent: [], homework: [], ...rest })?.name ?? null;

describe("progression d'une fiche", () => {
  it("garde la place de chaque exercice validé", () => {
    expect(sheetProgress({ href: "/f", name: "F", ids: ["a", "b", "c"] }, new Set(["a", "c", "z"]))).toEqual({ href: "/f", name: "F", steps: "101", done: 2, total: 3 });
  });
});

describe("fiche à reprendre", () => {
  const chapters = [chapter("Algorithmique", [sheet("tris", 0, 5), sheet("knn", 9, 10)]), chapter("Introduction", [sheet("types", 5, 5), sheet("boucles", 2, 10)])];

  it("reprend la dernière fiche travaillée, même si une autre est plus avancée", () => {
    expect(resume(chapters, { recent: ["/cours/essai/boucles"] })).toBe("boucles");
  });

  it("passe au devoir, puis à la plus avancée, quand la dernière fiche est finie", () => {
    const recent = ["/cours/essai/types"];
    expect(resume(chapters, { recent, homework: ["/cours/essai/types", "/cours/essai/tris"] })).toBe("tris");
    expect(resume(chapters, { recent, homework: ["/cours/essai/inconnue"] })).toBe("knn");
  });

  it("propose une fiche donnée, puis la suite du chapitre terminé", () => {
    const fresh = [chapter("Algorithmique", [sheet("tris", 0, 5)]), chapter("Listes", [sheet("a", 4, 4), sheet("b", 0, 4)])];
    expect(resume(fresh, { recent: ["/cours/essai/a"], given: [sheet("vide", 0, 0), sheet("donnee", 0, 3)] })).toBe("donnee");
    expect(resume(fresh, { recent: ["/cours/essai/a"] })).toBe("b");
  });

  it("commence par l'introduction, et ne propose rien quand tout est fait", () => {
    expect(resume([chapter("Algorithmique", [sheet("tris", 0, 5)]), chapter("Introduction à Python", [sheet("types", 0, 5)])])).toBe("types");
    expect(resume([chapter("Listes", [sheet("a", 4, 4)])])).toBeNull();
    expect(resume([])).toBeNull();
  });
});

describe("renard", () => {
  it("suit la progression", () => {
    expect(foxMood(null, 0)).toBe("repos");
    expect(foxMood(null, 2)).toBe("assis");
    expect(foxMood(sheet("a", 0, 4), 0)).toBe("assis");
    expect(foxMood(sheet("a", 2, 4), 0)).toBe("marche");
    expect(foxMood(sheet("a", 3, 4), 0)).toBe("bond");
  });
});

describe("jours restants", () => {
  it("compte en jours de Paris, même tard le soir", () => {
    // 23 h 30 UTC le 5 janvier : déjà le 6 à Paris.
    expect(daysUntil("2027-01-06", new Date("2027-01-05T23:30:00Z"))).toBe(0);
    expect(daysUntil("2027-01-06", new Date("2027-01-05T10:00:00Z"))).toBe(1);
    // Le passage à l'heure d'été ne décale pas le compte.
    expect(daysUntil("2027-03-30", new Date("2027-03-26T10:00:00Z"))).toBe(4);
  });

  it("s'écrit en français", () => {
    expect([0, 1, 6, -1, -3].map((days) => inDays(days).replace(/\u00a0/g, " "))).toEqual(["aujourd'hui", "demain", "dans 6 jours", "hier", "il y a 3 jours"]);
  });
});

describe("travail à faire", () => {
  const now = new Date("2027-01-06T10:00:00Z");
  const homework = (id: string, due_at: string | null, rest: Partial<HomeworkInput> = {}): HomeworkInput => ({ id, title: id, description: null, due_at, page_path: null, status: "assigned", exerciseDone: 0, exerciseTotal: 0, ...rest });

  it("range les échéances proches d'abord et les retards à la fin", () => {
    const tasks = buildTasks(
      [homework("vieux", "2026-12-01T17:00:00Z"), homework("retard", "2027-01-05T17:00:00Z"), homework("loin", "2027-01-20T17:00:00Z"), homework("proche", "2027-01-07T17:00:00Z"), homework("libre", null), homework("fait", "2027-01-08T17:00:00Z", { status: "done" })],
      [{ id: "f", title: "fiche", kind: "travail", started: false }, { id: "r", title: "rattrapage", kind: "rattrapage", started: true }, { id: "e", title: "évaluation", kind: "evaluation", started: false }],
      now,
    );
    expect(tasks.map((task) => task.title)).toEqual(["évaluation", "proche", "loin", "rattrapage", "fiche", "libre", "retard", "vieux"]);
    expect(tasks.filter((task) => task.late).map((task) => task.title)).toEqual(["retard", "vieux"]);
  });

  it("laisse marquer comme terminé seulement un devoir sans exercice vérifié", () => {
    const [plain, checked] = buildTasks([homework("a", "2027-01-07T17:00:00Z"), homework("b", "2027-01-08T17:00:00Z", { exerciseTotal: 3, exerciseDone: 1, page_path: "/cours/x" })], [], now);
    expect([plain.homeworkId, plain.href]).toEqual(["a", null]);
    expect([checked.homeworkId, checked.href, checked.started]).toEqual([null, "/cours/x", true]);
  });
});

describe("évaluations à venir", () => {
  const now = new Date("2027-01-06T10:00:00Z");
  const date = (id: string, day: string) => ({ id, kind: "ds" as const, title: id, day, time: null, chapters: "" });
  const subject = (assessmentId: string) => ({ assessmentId, kind: "ds" as const, assessmentTitle: "", day: "", time: null, subjectId: "s", title: "Sujet d'essai", origin: "", hasCorrection: false, correctionAt: null });

  it("réunit fiches, exercices et sujets, et réserve les exercices à refaire aux 14 derniers jours", () => {
    const plan = (id: string) => ({ assessment: { id }, items: ["exercice"], sheets: [{ courseId: "a", courseTitle: "A" }, { courseId: "a2", courseTitle: "A" }, { courseId: "absente", courseTitle: "?" }], unmatched: [] });
    const page = sheet("a", 1, 2);
    const result = upcomingEvaluations([date("loin", "2027-01-21"), date("proche", "2027-01-20"), date("passé", "2027-01-05")], [plan("loin"), plan("proche")], [subject("loin")], new Map([["a", page], ["a2", page]]), now);
    expect(result.map((item) => [item.id, item.days, item.redo.length, item.sheets.length, item.subjects.length])).toEqual([
      ["proche", 14, 1, 1, 0],
      ["loin", 15, 0, 1, 1],
    ]);
  });

  it("montre une date sans fiche ni sujet", () => {
    expect(upcomingEvaluations([date("seule", "2027-01-06")], [], [], new Map(), now)).toMatchObject([{ id: "seule", days: 0, sheets: [], subjects: [], redo: [] }]);
  });
});
