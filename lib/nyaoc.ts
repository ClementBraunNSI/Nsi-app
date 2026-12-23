/*
 * New Year Advent of Code : un problème par jour du 1er au 31 décembre, en version Première ou Terminale.
 * L'élève écrit ses fonctions dans l'éditeur ; la vérification lance les exemples de l'énoncé, puis ses fonctions
 * sur des données personnelles tirées avec sa graine. Fonctions pures partagées par les pages et les actions serveur.
 */

export type NyaocNiveau = "premiere" | "terminale";
export const NYAOC_NIVEAUX: NyaocNiveau[] = ["premiere", "terminale"];
export const NYAOC_LABELS: Record<NyaocNiveau, string> = { premiere: "Première", terminale: "Terminale" };
export const NYAOC_DAYS = 31;

/**
 * Éditions passées encore jouables, à côté de l'édition de l'année : tous leurs jours sont ouverts (leur décembre
 * est passé), mais elles sont réservées aux comptes connectés des classes indiquées (début de profiles.classe,
 * par exemple « 1NSI » pour 1NSI1 et 1NSI2) et à l'enseignant. Chacune a sa page /nouvel-an/<année>.
 */
export type NyaocArchive = { title: string; label: string; niveaux: NyaocNiveau[]; classes: string[]; pitch: string };
export const NYAOC_ARCHIVES: Record<number, NyaocArchive> = {
  2024: {
    title: "New Year Advent of Code 2024 : le réveillon de Jean",
    label: "Édition 2024 : le réveillon de Jean",
    niveaux: ["premiere"],
    classes: ["1NSI"],
    pitch:
      "Jean prépare le réveillon du Nouvel An pour ses amis : courses, chips, playlist, quiz, comptes… L'édition de décembre 2024, réservée aux élèves de Première. Les 14 jours sont ouverts, à faire à son rythme.",
  },
};

export function nyaocArchive(year: unknown): NyaocArchive | null {
  return typeof year === "number" && Object.prototype.hasOwnProperty.call(NYAOC_ARCHIVES, year) ? NYAOC_ARCHIVES[year] : null;
}

/** Accès à une édition passée : l'enseignant, ou un élève connecté d'une des classes de l'édition. */
export function nyaocArchiveAllowed(year: number, who: { signedIn: boolean; isElevated: boolean; classe: string | null }) {
  const archive = nyaocArchive(year);
  if (!archive || !who.signedIn) return false;
  if (who.isElevated) return true;
  const classe = (who.classe ?? "").trim().toUpperCase();
  return archive.classes.some((prefix) => classe.startsWith(prefix.toUpperCase()));
}

/** Éditions passées qu'un compte peut ouvrir, de la plus récente à la plus ancienne. */
export function nyaocArchivesFor(who: { signedIn: boolean; isElevated: boolean; classe: string | null }) {
  return Object.keys(NYAOC_ARCHIVES)
    .map(Number)
    .filter((year) => nyaocArchiveAllowed(year, who))
    .sort((a, b) => b - a);
}

export type NyaocDay = {
  day: number;
  title: string;
  statement: string;
  mine: { attempts: number; solvedAt: string | null; lastWrongAt: string | null } | null;
  classSolved: number;
};

export type NyaocEditionView = {
  year: number;
  title: string;
  intro: string | null;
  opensHour: number;
  classe: string | null;
  days: NyaocDay[];
};

export function parseNiveau(value: unknown): NyaocNiveau | null {
  return value === "premiere" || value === "terminale" ? value : null;
}

/** Numéro de jour valide (1 à 31), ou null. */
export function parseDay(value: unknown): number | null {
  const day = Number(value);
  return Number.isInteger(day) && day >= 1 && day <= NYAOC_DAYS ? day : null;
}

/** Instant d'ouverture du jour N : le N décembre de l'année à `hour` heures, heure de Paris (UTC+1 en décembre). */
export function dayOpensAt(year: number, day: number, hour: number) {
  return new Date(Date.UTC(year, 11, day, hour - 1, 0, 0));
}

/** Le bandeau de l'accueil est montré de fin novembre à mi-janvier. */
export function nyaocBannerVisible(now = new Date()) {
  const month = now.getMonth();
  const date = now.getDate();
  return (month === 10 && date >= 25) || month === 11 || (month === 0 && date <= 15);
}

/** Série de jours résolus d'affilée en remontant depuis le dernier jour ouvert. */
export function solvedStreak(days: NyaocDay[]) {
  const sorted = [...days].sort((a, b) => b.day - a.day);
  let streak = 0;
  for (const day of sorted) {
    if (!day.mine?.solvedAt) break;
    streak += 1;
  }
  return streak;
}

/**
 * Illustrations des jours, dans public/images/nyaoc/jour-NN.webp (scènes sur fond bleu nuit, renard astronaute).
 * À compléter quand un jour reçoit la sienne ; sans illustration, l'en-tête montre le renard astronaute.
 */
const DAY_ART: Record<number, string> = {
  1: "Le renard astronaute vérifie les voyants des modules de la station",
  2: "Le renard astronaute se réveille dans sa cabine, l'horloge sur 7 h 30",
  3: "Le renard astronaute remplace une cellule abîmée du panneau solaire",
  4: "Le renard astronaute règle la vanne du régulateur d'oxygène",
  5: "Le renard astronaute écoute la cloison derrière laquelle une conduite d'air fuit",
  6: "Le renard astronaute répartit l'énergie au tableau électrique de la station",
  7: "Le renard astronaute coche le rapport d'état des modules devant les voyants de la console",
  8: "Le renard, sans casque, admire le nouvel écran de jauges qu'il vient de fixer",
  9: "Le renard, sans casque, déroule le ruban de l'imprimante d'étiquettes entre deux caisses de la soute",
  10: "Le renard, sans casque, pousse un chariot de caisses vers la soute du vaisseau",
  11: "Le renard, sans casque, resserre la sangle de son poignet devant le portant des tenues de prêt",
  12: "Le renard, sans casque, vérifie la jauge des réservoirs de carburant, tablette en main",
  13: "Le renard, sans casque, trace un trajet en escalier sur la carte quadrillée de la table de navigation",
  14: "Le renard, casqué et attaché à sa longe, appuie sur le bouton du sas entre les deux écoutilles",
  15: "Le renard, sans casque, pilote depuis le cockpit en visant les étoiles, la boule d'attitude devant lui",
  16: "Le renard, casque audio sur les oreilles, tourne le bouton de la radio jusqu'à la bande calme",
  17: "Le renard, sans casque, tourne la roue de chiffrement devant un écran de signes brouillés",
  18: "Le renard, sans casque, tape la réponse chiffrée : les ondes partent de l'émetteur",
  19: "Le renard, sans casque, montre un amas de débris sur l'écran rond du radar",
  20: "Le renard, sans casque, lance la simulation : l'hologramme du vaisseau se sépare module par module",
  21: "Le renard, sans casque, coche sa liste de vérification devant la capsule de retour",
  22: "Le renard, sans casque, se pèse entre les deux rangées de sièges de la capsule",
  23: "Le renard, sans casque, hésite entre une caisse de vivres et des barils de carburant devant la capsule ouverte",
  24: "La capsule entre dans l'atmosphère, entourée de flammes, le renard casqué derrière la vitre",
  25: "Le renard, casqué et sanglé dans son siège, tient la poignée du parachute, les yeux sur l'altimètre",
  26: "Le renard, sans casque, lance la simulation du retour : la trajectoire de la capsule s'affiche sur le grand écran",
  27: "Le renard, sans casque, plante un drapeau au centre de la zone d'atterrissage sur une carte, près d'un anémomètre",
  28: "La capsule descend sous son parachute ; à la trappe ouverte, le renard casqué lit un chronomètre",
  29: "Le renard, sans casque, grimace en soulevant un haltère dans une salle de sport",
  30: "Le renard, sans casque, se gratte la tête entre deux horloges : minuit sur Terre, minuit moins cinq à la station",
  31: "Le renard, sans casque, danse au micro sur une petite scène, sous les feux d'artifice",
};

/**
 * Scènes des éditions passées, dans public/images/nyaoc/<année>/jour-NN.webp : même cadrage que DAY_ART (1280 × 720,
 * tiers gauche bleu nuit), avec le renard de l'illustrateur à quatre pattes.
 */
const ARCHIVE_ART: Record<number, Record<number, string>> = {
  2024: {
    1: "Le renard assis à côté d'un chariot plein de courses pour le réveillon, le ticket de caisse déroulé par terre",
    2: "Le renard passe devant les rayons du supermarché : boulangerie, poissonnerie, boissons",
    3: "Le renard bondit vers un rayon de paquets de chips",
    4: "Le renard assis à côté d'une balance, un petit et un grand paquet de chips sur les plateaux",
    5: "Le renard renifle un ticket froissé tombé à côté d'un sac de courses",
    6: "Le renard regarde un grand afficheur à segments orange, sous les serpentins",
    7: "Le renard assis sur la terrasse givrée, près d'un thermomètre et de feux de Bengale",
    8: "Le renard assis à côté d'une enceinte et d'une pile de disques, des notes de musique dans l'air",
    9: "Le renard assis sur une petite scène, devant un micro, sous le projecteur",
    10: "Le renard assis devant une table avec des cartes de quiz et un buzzer rouge",
    11: "Le renard assis parmi des photos instantanées, un appareil photo sur un trépied",
    12: "Le renard assis à côté d'une table avec une tirelire, des pièces et des enveloppes",
    13: "Le renard devant un bocal de petits papiers pliés, des feux d'artifice à la fenêtre",
    14: "Le renard assis près d'une roue de chiffrement et d'enveloppes cachetées, sous les feux d'artifice",
  },
};

export function nyaocDayArt(day: number | null, archiveYear: number | null = null) {
  if (archiveYear !== null) {
    const alt = day ? ARCHIVE_ART[archiveYear]?.[day] : undefined;
    if (day && alt) {
      return { src: `/images/nyaoc/${archiveYear}/jour-${String(day).padStart(2, "0")}.webp`, alt, width: 1280, height: 720, scene: true };
    }
    // Sans scène : le renard de la Première, sans fond.
    return { src: "/images/fox_2.png", alt: "", width: 4167, height: 4167, scene: false };
  }
  if (day && DAY_ART[day]) {
    return { src: `/images/nyaoc/jour-${String(day).padStart(2, "0")}.webp`, alt: DAY_ART[day], width: 1280, height: 720, scene: true };
  }
  return { src: "/images/fox_astronaute.png", alt: "", width: 623, height: 587, scene: false };
}

/** Identifiant de l'éditeur d'un jour (sert aussi de clé au brouillon gardé dans le navigateur). */
export function nyaocLabId(year: number, niveau: NyaocNiveau, day: number) {
  return `nyaoc-${year}-${niveau}-${String(day).padStart(2, "0")}`;
}

export const NYAOC_PERSONAL_LABEL = "Données personnelles de l'élève : les fonctions ne donnent pas le bon résultat.";

/**
 * Test sur les données personnelles, ajouté après les exemples de l'énoncé. L'expression de contrôle du générateur
 * appelle les fonctions de `M` sur les données `d` : ici `M` est le code de l'élève. La comparaison passe par une
 * fonction, pour que le rapport n'affiche ni la valeur attendue ni la valeur obtenue.
 */
export function personalCheckSource(dataLiteral: string, expected: string, expression: string) {
  const call = expression.replace(/(?<![\w.])M\./g, "_nyaoc_M.").replace(/(?<![\w.])d\[/g, "_nyaoc_d[");
  return [
    "# Données personnelles de l'élève, tirées avec sa graine",
    "import types as _nyaoc_types",
    "",
    "def _nyaoc_meme(obtenu, attendu):",
    "    def forme(valeur):",
    "        return ' '.join(str(valeur).split()).upper()",
    "    return forme(obtenu) == forme(attendu)",
    "",
    "_nyaoc_M = _nyaoc_types.SimpleNamespace(**dict(globals()))",
    `_nyaoc_d = ${dataLiteral}`,
    `assert _nyaoc_meme(${call}, ${JSON.stringify(expected)}), ${JSON.stringify(NYAOC_PERSONAL_LABEL)}`,
    "",
  ].join("\n");
}

/* ---------- Import d'une édition (fichier préparé hors du dépôt) ---------- */

export type NyaocImport = {
  year: number;
  title: string;
  intro: Record<NyaocNiveau, string>;
  starter: Record<NyaocNiveau, string>;
  engine: { corrections_premiere: string; corrections_terminale: string; generer_donnees: string };
  days: { day: number; niveau: NyaocNiveau; title: string; statement: string; tests: string }[];
};

const ENGINE_KEYS = ["corrections_premiere", "corrections_terminale", "generer_donnees"] as const;

/** Vérifie le fichier d'édition envoyé par l'enseignant ; renvoie l'édition ou la liste des problèmes. */
export function parseNyaocImport(raw: unknown): { ok: true; edition: NyaocImport } | { ok: false; errors: string[] } {
  const errors: string[] = [];
  if (!raw || typeof raw !== "object") return { ok: false, errors: ["Le fichier ne contient pas d'objet JSON."] };
  const data = raw as Record<string, unknown>;
  const year = Number(data.year);
  if (!Number.isInteger(year) || year < 2024 || year > 2100) errors.push("Année absente ou invalide.");
  const title = typeof data.title === "string" ? data.title.trim() : "";
  if (!title || title.length > 200) errors.push("Titre absent ou trop long.");

  const introRaw = (data.intro ?? {}) as Record<string, unknown>;
  const intro = { premiere: String(introRaw.premiere ?? ""), terminale: String(introRaw.terminale ?? "") };
  const starterRaw = (data.starter ?? {}) as Record<string, unknown>;
  const starter = { premiere: String(starterRaw.premiere ?? ""), terminale: String(starterRaw.terminale ?? "") };

  const engineRaw = (data.engine ?? {}) as Record<string, unknown>;
  for (const key of ENGINE_KEYS) {
    if (typeof engineRaw[key] !== "string" || !(engineRaw[key] as string).trim()) errors.push(`Source Python manquante : ${key}.`);
  }
  if (typeof engineRaw.generer_donnees === "string" && !/def controle\(niveau, jour, graine\)/.test(engineRaw.generer_donnees)) {
    errors.push("generer_donnees ne définit pas controle(niveau, jour, graine) : fichier d'une version précédente ?");
  }

  const days: NyaocImport["days"] = [];
  const seen = new Set<string>();
  for (const item of Array.isArray(data.days) ? data.days : []) {
    const entry = (item ?? {}) as Record<string, unknown>;
    const day = parseDay(entry.day);
    const niveau = parseNiveau(entry.niveau);
    const dayTitle = typeof entry.title === "string" ? entry.title.trim() : "";
    const statement = typeof entry.statement === "string" ? entry.statement : "";
    const tests = typeof entry.tests === "string" ? entry.tests : "";
    if (!day || !niveau || !dayTitle || !statement.trim() || statement.length > 60000 || dayTitle.length > 200 || tests.length > 60000) {
      errors.push(`Jour mal formé : ${JSON.stringify({ day: entry.day, niveau: entry.niveau })}.`);
      continue;
    }
    const key = `${niveau}-${day}`;
    if (seen.has(key)) errors.push(`Jour en double : ${day} (${niveau}).`);
    seen.add(key);
    days.push({ day, niveau, title: dayTitle, statement, tests });
  }
  if (days.length === 0) errors.push("Aucun jour dans le fichier.");

  if (errors.length > 0) return { ok: false, errors };
  return {
    ok: true,
    edition: {
      year,
      title,
      intro,
      starter,
      engine: {
        corrections_premiere: String(engineRaw.corrections_premiere),
        corrections_terminale: String(engineRaw.corrections_terminale),
        generer_donnees: String(engineRaw.generer_donnees),
      },
      days,
    },
  };
}
