import { describe, expect, it } from "vitest";
import {
  dayOpensAt,
  nyaocBannerVisible,
  nyaocLabId,
  NYAOC_PERSONAL_LABEL,
  parseDay,
  parseNiveau,
  parseNyaocImport,
  personalCheckSource,
  solvedStreak,
  type NyaocDay,
} from "../lib/nyaoc";
import { generateNyaocInput } from "../lib/nyaoc-engine";
import { readGuestRef, signGuestRef } from "../lib/nyaoc-guest";
import { everyTestPassed } from "../lib/python-check";
import { runPythonCheck } from "../lib/run-exercise-check";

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
    expect(nyaocLabId(2026, "premiere", 5)).toBe("nyaoc-2026-premiere-05");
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
    starter: { premiere: "# départ", terminale: "# départ T" },
    engine: {
      corrections_premiere: "x = 1",
      corrections_terminale: "y = 2",
      generer_donnees: "def controle(niveau, jour, graine):\n    pass",
    },
    days: [{ day: 1, niveau: "premiere", title: "Diagnostic", statement: "Énoncé", tests: "assert True" }],
  };

  it("accepte un fichier complet, tests et code de départ compris", () => {
    const result = parseNyaocImport(valid);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.edition.days[0].tests).toBe("assert True");
      expect(result.edition.starter.terminale).toBe("# départ T");
    }
  });

  it("refuse un fichier incomplet ou d'une version précédente", () => {
    const result = parseNyaocImport({ ...valid, year: 1999, engine: { generer_donnees: "def premiere(jour, graine): pass" }, days: [{ day: 40 }] });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      const text = result.errors.join(" ");
      expect(text).toContain("Année");
      expect(text).toContain("corrections_premiere");
      expect(text).toContain("controle");
      expect(text).toContain("Jour mal formé");
    }
  });

  it("refuse un jour en double", () => {
    expect(parseNyaocImport({ ...valid, days: [...valid.days, ...valid.days] }).ok).toBe(false);
  });
});

describe("New Year Advent of Code : vérification sur les données de l'élève", () => {
  const engine = {
    corrections_premiere: "def somme(valeurs):\n    total = 0\n    for v in valeurs:\n        total = total + v\n    return total\n",
    corrections_terminale: "def triple(x):\n    return 3 * x\n",
    generer_donnees: [
      "import random",
      "import sys",
      "P = sys.modules['corrections_premiere']",
      "T = sys.modules['corrections_terminale']",
      "def premiere(jour, graine):",
      "    rng = random.Random(f'{graine}-premiere-{jour}')",
      "    d = {'VALEURS': [rng.randint(1, 100) for _ in range(20)]}",
      "    return d, P.somme(d['VALEURS'])",
      "def terminale(jour, graine):",
      "    d = {'X': jour}",
      "    return d, T.triple(jour)",
      "GENERATEURS = {'Première': premiere, 'Terminale': terminale}",
      "CONTROLES = {('Première', 1): 'M.somme(d[\"VALEURS\"])', ('Terminale', 1): 'M.triple(d[\"X\"])'}",
      "def controle(niveau, jour, graine):",
      "    donnees, reponse = GENERATEURS[niveau](jour, graine)",
      "    return repr(donnees), str(reponse), CONTROLES[(niveau, 1)]",
    ].join("\n"),
  };
  const examples = "assert (somme([1, 2, 3])) == (6), \"Exemple de l'énoncé : somme([1, 2, 3])\"\n";

  it("tire toujours les mêmes données pour une graine", async () => {
    const first = await generateNyaocInput(engine, "premiere", 1, 123456);
    const again = await generateNyaocInput(engine, "premiere", 1, 123456);
    expect(first).not.toBeNull();
    expect(first).toEqual(again);
    expect(first!.expr).toBe('M.somme(d["VALEURS"])');
  }, 60_000);

  it("valide un code juste et refuse un code faux sans montrer la réponse attendue", async () => {
    const input = (await generateNyaocInput(engine, "premiere", 1, 654321))!;
    const verification = `${examples}\n${personalCheckSource(input.data, input.answer, input.expr)}`;

    const good = await runPythonCheck("def somme(valeurs):\n    return sum(valeurs)\n", verification);
    expect(everyTestPassed(good)).toBe(true);
    expect(good.tests).toHaveLength(2);

    // Juste sur l'exemple de l'énoncé, faux sur les données personnelles (oublie la dernière valeur).
    const wrong = await runPythonCheck("def somme(valeurs):\n    if len(valeurs) <= 3:\n        return sum(valeurs)\n    return sum(valeurs[:-1])\n", verification);
    expect(everyTestPassed(wrong)).toBe(false);
    const failed = wrong.tests.find((test) => !test.ok)!;
    expect(failed.label).toBe(NYAOC_PERSONAL_LABEL);
    expect(JSON.stringify(wrong)).not.toContain(input.answer);

    // Fonction absente : l'erreur est rapportée, pas la réponse.
    const missing = await runPythonCheck("x = 1\n", verification);
    expect(everyTestPassed(missing)).toBe(false);
    expect(JSON.stringify(missing)).not.toContain(input.answer);
  }, 120_000);

  it("ne se laisse pas tromper par des noms M ou d définis par l'élève", async () => {
    const input = (await generateNyaocInput(engine, "terminale", 1, 111111))!;
    const report = await runPythonCheck("M = None\nd = 0\ndef triple(x):\n    return x * 3\n", personalCheckSource(input.data, input.answer, input.expr));
    expect(everyTestPassed(report)).toBe(true);
  }, 60_000);

  it("renvoie null quand le générateur plante", async () => {
    const broken = { ...engine, generer_donnees: "raise ValueError('cassé')" };
    expect(await generateNyaocInput(broken, "premiere", 1, 123456)).toBeNull();
  }, 60_000);
});

describe("New Year Advent of Code : visiteur sans compte", () => {
  const key = Buffer.from("cle-de-test-pour-la-signature-0123456789");
  const ref = { year: 2026, niveau: "terminale" as const, day: 2, seed: 482915 };

  it("retrouve le même jeu de données grâce à la référence gardée par le navigateur", () => {
    const token = signGuestRef(ref, key)!;
    expect(token).toMatch(/^[\w-]+\.[\w-]+$/);
    expect(readGuestRef(token, key)).toEqual(ref);
  });

  it("refuse une référence modifiée, signée avec une autre clé ou mal formée", () => {
    const token = signGuestRef(ref, key)!;
    const [payload, sig] = token.split(".");
    const other = Buffer.from(JSON.stringify([2026, "terminale", 2, 111111])).toString("base64url");
    expect(readGuestRef(`${other}.${sig}`, key)).toBeNull();
    expect(readGuestRef(token, Buffer.from("autre-cle"))).toBeNull();
    expect(readGuestRef(`${payload}.`, key)).toBeNull();
    expect(readGuestRef("n'importe quoi", key)).toBeNull();
    expect(readGuestRef(null, key)).toBeNull();
    const badDay = Buffer.from(JSON.stringify([2026, "terminale", 40, 1])).toString("base64url");
    expect(readGuestRef(signGuestRef({ ...ref, day: 2 }, key)!.replace(/^[^.]+/, badDay), key)).toBeNull();
  });

  it("ne signe rien sans clé", () => {
    expect(signGuestRef(ref, null)).toBeNull();
    expect(readGuestRef("a.b", null)).toBeNull();
  });
});
