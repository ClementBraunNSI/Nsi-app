import { describe, expect, it } from "vitest";
import { ADMIN_CREATE, ADMIN_MORE, ADMIN_SECTIONS, adminPages, adminPlaceOf, legacyDevoirsAnchor, sectionCountKeys } from "../lib/admin-nav";
import { ADMIN_PRIVATE, evaluationInAdminClass } from "../lib/admin-class";

describe("admin navigation plan", () => {
  it("gives each page a single entry", () => {
    const paths = [...ADMIN_SECTIONS.flatMap((section) => section.tabs.map((tab) => tab.path)), ...ADMIN_MORE.map((tab) => tab.path)];
    expect(new Set(paths).size).toBe(paths.length);
    const labels = adminPages().map((page) => page.label);
    expect(new Set(labels).size).toBe(labels.length);
    expect(ADMIN_SECTIONS.map((section) => section.label)).toEqual(["Élèves", "En direct", "À corriger", "Préparer", "Messagerie"]);
  });

  it("finds the section and tab of an address", () => {
    expect(adminPlaceOf("/admin/classes")?.section?.id).toBe("eleves");
    expect(adminPlaceOf("/admin/eleves/abc")).toMatchObject({ section: { id: "eleves" }, tab: { path: "/eleves" }, detail: true });
    // « /evaluations/ds » est un onglet à part entière, pas une page de détail des évaluations.
    expect(adminPlaceOf("/admin/evaluations/ds")).toMatchObject({ tab: { label: "Interros et DS" }, detail: false });
    expect(adminPlaceOf("/admin/evaluations/123")).toMatchObject({ tab: { label: "Évaluations" }, detail: true });
    expect(adminPlaceOf("/admin/defis/9/")).toMatchObject({ section: { id: "preparer" }, tab: { path: "/defis" }, detail: true });
    expect(adminPlaceOf("/admin/bugs")).toMatchObject({ section: null, more: true, tab: { noClassFilter: true } });
    expect(adminPlaceOf("/admin/classe")?.section?.id).toBe("direct");
    // « /classe » ne doit pas capter « /classes ».
    expect(adminPlaceOf("/admin/classes")?.tab.path).toBe("/classes");
    expect(adminPlaceOf("/admin")).toBeNull();
    expect(adminPlaceOf("/espace")).toBeNull();
    expect(adminPlaceOf("/demo/messages", "/demo")?.section?.id).toBe("messagerie");
  });

  it("adds up the counters of a section", () => {
    const corriger = ADMIN_SECTIONS.find((section) => section.id === "corriger")!;
    expect(sectionCountKeys(corriger)).toEqual(["grades", "corrections"]);
    expect(sectionCountKeys(ADMIN_SECTIONS[0])).toEqual([]);
  });

  it("only creates things on pages of the plan", () => {
    for (const group of ADMIN_CREATE) {
      for (const item of group.items) expect(adminPlaceOf(`/admin${item.path.split(/[?#]/)[0]}`), item.label).not.toBeNull();
    }
  });

  it("sends the old anchors of the homework page to their new place", () => {
    expect(legacyDevoirsAnchor("#interros")).toBe("/admin/evaluations/ds#dates");
    expect(legacyDevoirsAnchor("#visio")).toBe("/admin/visio");
    expect(legacyDevoirsAnchor("#devoirs-classe")).toBeNull();
    expect(legacyDevoirsAnchor("")).toBeNull();
  });
});

describe("evaluations and the class filter", () => {
  const people = new Map([
    ["a", { classe: "1NSI1", privateLesson: false }],
    ["b", { classe: null, privateLesson: true }],
  ]);
  it("uses classes, origin classes or targeted students", () => {
    expect(evaluationInAdminClass("", { kind: "travail", classes: [] })).toBe(true);
    expect(evaluationInAdminClass("1NSI1", { kind: "evaluation", classes: ["1NSI1"] })).toBe(true);
    expect(evaluationInAdminClass("1NSI2", { kind: "evaluation", classes: ["1NSI1"] })).toBe(false);
    expect(evaluationInAdminClass("1NSI1", { kind: "rattrapage", classes: [], sourceClasses: ["1NSI1"] }, people)).toBe(true);
    expect(evaluationInAdminClass("1NSI1", { kind: "travail", classes: [], studentIds: ["a"] }, people)).toBe(true);
    expect(evaluationInAdminClass("1NSI1", { kind: "travail", classes: [], studentIds: ["b"] }, people)).toBe(false);
    expect(evaluationInAdminClass(ADMIN_PRIVATE, { kind: "travail", classes: [], studentIds: ["b"] }, people)).toBe(true);
    expect(evaluationInAdminClass(ADMIN_PRIVATE, { kind: "travail", classes: [], studentIds: ["inconnu"] }, people)).toBe(false);
  });
});
