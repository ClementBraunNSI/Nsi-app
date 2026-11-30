import { describe, expect, it } from "vitest";
import {
  answersMatch,
  dataFileName,
  dayOpensAt,
  normalizeAnswer,
  nyaocBannerVisible,
  parseDay,
  parseNiveau,
  parseNyaocImport,
  secondsBeforeRetry,
  solvedStreak,
  type NyaocDay,
} from "../lib/nyaoc";
import { generateNyaocInput } from "../lib/nyaoc-engine";

describe("New Year Advent of Code : réponses", () => {
  it("compare les réponses sans tenir compte de la casse, des espaces ni de la virgule décimale", () => {
    expect(answersMatch("  never gonna   give you up ", "NEVER GONNA GIVE YOU UP")).toBe(true);
    expect(answersMatch("77,2", "77.2")).toBe(true);
    expect(answersMatch("77.20", "77.2")).toBe(true);
    expect(answersMatch("'G173'", "G173")).toBe(true);
    expect(answersMatch("module_10", "module_10")).toBe(true);
    expect(answersMatch("23:56:01", "23:56:01")).toBe(true);
    expect(answersMatch("77", "77.2")).toBe(false);
    expect(answersMatch("", "0")).toBe(false);
    expect(normalizeAnswer("  Bilan : 79 OK,  37 BAS ")).toBe("BILAN : 79 OK, 37 BAS");
  });

  it("impose une minute d'attente après une réponse fausse", () => {
    const now = Date.parse("2026-12-05T08:00:30Z");
    expect(secondsBeforeRetry("2026-12-05T08:00:00Z", now)).toBe(30);
    expect(secondsBeforeRetry("2026-12-05T07:58:00Z", now)).toBe(0);
    expect(secondsBeforeRetry(null, now)).toBe(0);
  });
});

describe("New Year Advent of Code : calendrier", () => {
  it("ouvre le jour N le N décembre à l'heure de Paris", () => {
    expect(dayOpensAt(2026, 1, 7).toISOString()).toBe("2026-12-01T06:00:00.000Z");
    expect(dayOpensAt(2026, 31, 7).toISOString()).toBe("2026-12-31T06:00:00.000Z");
  });

  it("montre le bandeau de fin novembre à mi-janvier", () => {
    expect(nyaocBannerVisible(new Date(2026, 10, 30))).toBe(true);
    expect(nyaocBannerVisible(new Date(2026, 11, 31))).toBe(true);
    expect(nyaocBannerVisible(new Date(2027, 0, 15))).toBe(true);
    expect(nyaocBannerVisible(new Date(2027, 0, 16))).toBe(false);
    expect(nyaocBannerVisible(new Date(2026, 9, 1))).toBe(false);
  });

  it("lit les paramètres d'adresse", () => {
    expect(parseNiveau("terminale")).toBe("terminale");
    expect(parseNiveau("seconde")).toBeNull();
    expect(parseDay("12")).toBe(12);
    expect(parseDay("32")).toBeNull();
    expect(dataFileName(5, "premiere")).toBe("jour_05_premiere.py");
  });

  it("compte la série de jours résolus depuis le dernier jour ouvert", () => {
    const day = (n: number, solved: boolean): NyaocDay => ({
      day: n,
      title: "",
      statement: "",
      mine: solved ? { attempts: 1, solvedAt: "2026-12-01T08:00:00Z", lastWrongAt: null } : null,
      classSolved: 0,
    });
    expect(solvedStreak([day(1, true), day(2, false), day(3, true), day(4, true)])).toBe(2);
    expect(solvedStreak([day(1, true), day(2, false)])).toBe(0);
  });
});

describe("New Year Advent of Code : import d'une édition", () => {
  const valid = {
    year: 2026,
    title: "Retour sur Terre",
    intro: { premiere: "Intro", terminale: "Intro T" },
    engine: { corrections_premiere: "x = 1", corrections_terminale: "y = 2", generer_donnees: "def premiere(jour, graine):\n    pass" },
    days: [{ day: 1, niveau: "premiere", title: "Diagnostic", statement: "Énoncé" }],
  };

  it("accepte un fichier complet", () => {
    const result = parseNyaocImport(valid);
    expect(result.ok).toBe(true);
  });

  it("refuse un fichier incomplet en listant les problèmes", () => {
    const result = parseNyaocImport({ ...valid, year: 1999, engine: {}, days: [{ day: 40, niveau: "seconde" }] });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.join(" ")).toContain("Année");
      expect(result.errors.join(" ")).toContain("corrections_premiere");
      expect(result.errors.join(" ")).toContain("Jour mal formé");
    }
  });

  it("refuse un jour en double", () => {
    const result = parseNyaocImport({ ...valid, days: [...valid.days, ...valid.days] });
    expect(result.ok).toBe(false);
  });
});

describe("New Year Advent of Code : générateur côté serveur", () => {
  const engine = {
    corrections_premiere: "def double(x):\n    return 2 * x\n",
    corrections_terminale: "def triple(x):\n    return 3 * x\n",
    generer_donnees: [
      "import random",
      "import sys",
      "P = sys.modules['corrections_premiere']",
      "T = sys.modules['corrections_terminale']",
      "def premiere(jour, graine):",
      "    rng = random.Random(f'{graine}-premiere-{jour}')",
      "    n = rng.randint(1, 100)",
      "    return {'N': n}, P.double(n)",
      "def terminale(jour, graine):",
      "    return {'N': jour}, T.triple(jour)",
      "GENERATEURS = {'Première': premiere, 'Terminale': terminale}",
      "def fichier_donnees(niveau, jour, graine, donnees):",
      "    return '\\n'.join(f'{k} = {v!r}' for k, v in donnees.items()) + '\\n'",
    ].join("\n"),
  };

  it("produit les données et la réponse attendue, toujours les mêmes pour une graine", async () => {
    const first = await generateNyaocInput(engine, "premiere", 3, 123456);
    const again = await generateNyaocInput(engine, "premiere", 3, 123456);
    expect(first).not.toBeNull();
    expect(first).toEqual(again);
    const n = Number(first!.data.match(/N = (\d+)/)?.[1]);
    expect(first!.answer).toBe(String(2 * n));
    expect(await generateNyaocInput(engine, "terminale", 7, 123456)).toEqual({ data: "N = 7\n", answer: "21" });
  }, 60_000);

  it("renvoie null quand le générateur plante", async () => {
    const broken = { ...engine, generer_donnees: "raise ValueError('cassé')" };
    expect(await generateNyaocInput(broken, "premiere", 1, 123456)).toBeNull();
  }, 60_000);
});
