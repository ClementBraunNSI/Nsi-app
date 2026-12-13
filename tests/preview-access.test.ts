import { describe, expect, it } from "vitest";
import { canAccessCourse, parseAudience } from "../lib/course-access";
import { isPreviewCode, isValidPreviewToken, signPreviewToken } from "../lib/preview-access";

const key = Buffer.alloc(32, 7);
const otherKey = Buffer.alloc(32, 8);
const apercu = { audience: "apercu" };
const visitor = { isElevated: false, isAuthenticated: false };

describe("parcours d'aperçu (audience apercu)", () => {
  it("lit l'audience", () => {
    expect(parseAudience(apercu)).toEqual({ kind: "apercu" });
  });

  it("refuse un visiteur, un élève et l'ouvre au code ou à un compte élevé", () => {
    expect(canAccessCourse(apercu, visitor)).toBe(false);
    expect(canAccessCourse(apercu, { isElevated: false, isAuthenticated: true, classe: "2NDE1" })).toBe(false);
    expect(canAccessCourse(apercu, { ...visitor, previewUnlocked: true })).toBe(true);
    expect(canAccessCourse(apercu, { isElevated: true, isAuthenticated: true })).toBe(true);
  });

  it("le code d'aperçu ne valide pas les codes voisins", () => {
    expect(isPreviewCode("")).toBe(false);
    expect(isPreviewCode("vulpes")).toBe(false);
    expect(isPreviewCode("renard")).toBe(false);
    expect(isPreviewCode(undefined)).toBe(false);
    expect(isPreviewCode("x".repeat(200))).toBe(false);
  });

  it("le jeton signé expire et ne passe pas avec une autre clé", () => {
    const now = 1_800_000_000_000;
    const token = signPreviewToken(now, key)!;
    expect(isValidPreviewToken(token, now + 1000, key)).toBe(true);
    expect(isValidPreviewToken(token, now + 61 * 24 * 3600 * 1000, key)).toBe(false);
    expect(isValidPreviewToken(token, now, otherKey)).toBe(false);
    const [payload, sig] = token.split(".");
    expect(isValidPreviewToken(`${Number(payload) + 1}.${sig}`, now, key)).toBe(false);
    expect(isValidPreviewToken("n'importe quoi", now, key)).toBe(false);
  });
});
