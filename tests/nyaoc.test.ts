import { describe, expect, it } from "vitest";
import { existsSync } from "node:fs";
import {
  closedDayTitle,
  currentYear,
  dayOpensAt,
  defaultNiveau,
  NYAOC_EDITIONS,
  nyaocArchive,
  nyaocArchiveAllowed,
  nyaocArchivesFor,
  nyaocBannerVisible,
  nyaocCard,
  nyaocDayArt,
  nyaocHref,
  nyaocLabId,
  NYAOC_PERSONAL_LABEL,
  nyaocShortTitle,
  nyaocStarted,
  nyaocWeeks,
  parseDay,
  parseNiveau,
  parseNyaocImport,
  parseNyaocYear,
  personalCheckSource,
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

  it("garde l'édition de l'année jusqu'à la mi-janvier", () => {
    expect(currentYear(Date.UTC(2026, 11, 23))).toBe(2026);
    expect(currentYear(Date.UTC(2027, 0, 20, 12))).toBe(2026);
    expect(currentYear(Date.UTC(2027, 0, 22))).toBe(2027);
  });

  it("annonce le premier jour jusqu'à son ouverture, le 1er décembre à 7 h", () => {
    expect(nyaocStarted(2026, Date.UTC(2026, 11, 1, 5, 59))).toBe(false);
    expect(nyaocStarted(2026, Date.UTC(2026, 11, 1, 6))).toBe(true);
  });

  it("range les jours par sept", () => {
    const days = (count: number) => Array.from({ length: count }, (_, index) => ({ day: index + 1 }));
    expect(nyaocWeeks(days(31)).map(({ name }) => name)).toEqual(["Jours 1 à 7", "Jours 8 à 14", "Jours 15 à 21", "Jours 22 à 28", "Jours 29 à 31"]);
    expect(nyaocWeeks(days(14)).map((week) => week.days.length)).toEqual([7, 7]);
    expect(nyaocWeeks(days(8))[1].name).toBe("Jour 8");
    expect(nyaocWeeks([])).toEqual([]);
  });

  it("annonce la date d'un jour fermé, sauf si elle est passée", () => {
    const morning = Date.UTC(2026, 11, 23, 9);
    expect(closedDayTitle(2026, 24, 7, morning)).toBe("Jeudi 24 décembre");
    expect(closedDayTitle(2026, 23, 7, morning)).toBe("Pas encore disponible");
    expect(closedDayTitle(2026, 1, 7, Date.UTC(2026, 10, 30))).toBe("Mardi 1er décembre");
  });
});

describe("New Year Advent of Code : choix de l'édition", () => {
  it("lit l'année de l'adresse : l'édition en cours ou une édition passée", () => {
    expect(parseNyaocYear("2024")).toBe(2024);
    expect(parseNyaocYear(String(currentYear()))).toBe(currentYear());
    for (const wrong of ["2023", "2024x", "", "constructor"]) expect(parseNyaocYear(wrong)).toBeNull();
    expect(nyaocHref(2026)).toBe("/nouvel-an/2026");
    expect(nyaocHref(2026, "terminale", 5)).toBe("/nouvel-an/2026?niveau=terminale&jour=5");
  });

  it("garde une édition pour ses classes quand son année est passée", () => {
    const december = Date.UTC(2026, 11, 23);
    const february = Date.UTC(2027, 1, 1);
    const student = (classe: string | null) => ({ signedIn: true, isElevated: false, classe });
    // L'édition de l'année n'est pas une édition passée : ouverte à tous, un jour à la fois.
    expect(nyaocArchive(2026, december)).toBeNull();
    expect(nyaocArchivesFor(student("1NSI1"), december)).toEqual([2024]);
    expect(nyaocArchivesFor(student("TNSI1"), december)).toEqual([]);

    expect(nyaocArchive(2026, february)?.niveaux).toEqual(["premiere", "terminale"]);
    expect(nyaocArchivesFor(student("1NSI2"), february)).toEqual([2026, 2024]);
    expect(nyaocArchivesFor(student("TNSI1"), february)).toEqual([2026]);
    expect(nyaocArchivesFor(student("SNT3"), february)).toEqual([]);
    expect(nyaocArchivesFor({ signedIn: true, isElevated: true, classe: null }, february)).toEqual([2026, 2024]);
    expect(nyaocArchiveAllowed(2026, { signedIn: false, isElevated: false, classe: null }, february)).toBe(false);
  });

  it("montre à chaque édition ses propres scènes", () => {
    expect(nyaocDayArt(3, 2026).src).toBe("/images/nyaoc/jour-03.webp");
    expect(nyaocDayArt(3, 2024).src).toBe("/images/nyaoc/2024/jour-03.webp");
    expect(nyaocDayArt(3, 2027)).toMatchObject({ scene: false });
    for (const year of [2024, 2026]) {
      for (let day = 1; day <= 31; day += 1) expect(existsSync(`public${nyaocDayArt(day, year).src}`)).toBe(true);
    }
  });

  it("propose la version de la classe quand l'édition la contient", () => {
    expect(defaultNiveau("TNSI2", ["premiere", "terminale"])).toBe("terminale");
    expect(defaultNiveau("1NSI1", ["premiere", "terminale"])).toBe("premiere");
    expect(defaultNiveau(null, ["premiere", "terminale"])).toBe("premiere");
    expect(defaultNiveau("TNSI2", ["premiere"])).toBe("premiere");
  });

  it("donne à chaque édition un titre court, une phrase et une scène", () => {
    expect(nyaocShortTitle("New Year Advent of Code : retour sur Terre")).toBe("Retour sur Terre");
    expect(nyaocShortTitle("New Year Advent of Code 2024 : le réveillon de Jean")).toBe("Le réveillon de Jean");
    expect(nyaocShortTitle("Une édition sans préfixe")).toBe("Une édition sans préfixe");
    for (const year of Object.keys(NYAOC_EDITIONS).map(Number)) {
      const card = nyaocCard(year);
      expect(card.pitch).toBeTruthy();
      expect(card.cover.scene).toBe(true);
      expect(existsSync(`public${card.cover.src}`)).toBe(true);
    }
    expect(nyaocCard(2031, "New Year Advent of Code : autre histoire")).toMatchObject({ title: "Autre histoire", pitch: null, cover: { scene: false } });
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
