/*
 * New Year Advent of Code : un problème par jour du 1er au 31 décembre, en version Première ou Terminale.
 * Fonctions pures partagées par la page élève, la page enseignant et les actions serveur.
 */

export type NyaocNiveau = "premiere" | "terminale";
export const NYAOC_NIVEAUX: NyaocNiveau[] = ["premiere", "terminale"];
export const NYAOC_LABELS: Record<NyaocNiveau, string> = { premiere: "Première", terminale: "Terminale" };
export const NYAOC_DAYS = 31;
/** Délai imposé après une réponse fausse, comme dans l'Advent of Code : pas de réponses au hasard en rafale. */
export const NYAOC_WRONG_DELAY_MS = 60_000;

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

/**
 * Forme comparable d'une réponse : espaces de bord retirés, espaces multiples réduits, majuscules,
 * virgule décimale acceptée, guillemets autour ignorés.
 */
export function normalizeAnswer(value: string) {
  let text = String(value ?? "").trim().replace(/\s+/g, " ");
  if (text.length >= 2 && /^["'«]/.test(text) && /["'»]$/.test(text)) text = text.slice(1, -1).trim();
  if (/^-?\d+,\d+$/.test(text)) text = text.replace(",", ".");
  return text.toUpperCase();
}

/** Réponse juste : même texte une fois normalisé, ou mêmes nombres (« 77.20 » vaut « 77.2 »). */
export function answersMatch(given: string, expected: string) {
  const a = normalizeAnswer(given);
  const b = normalizeAnswer(expected);
  if (!a) return false;
  if (a === b) return true;
  const number = /^-?\d+(\.\d+)?$/;
  return number.test(a) && number.test(b) && Number(a) === Number(b);
}

/** Secondes à attendre avant de pouvoir répondre de nouveau (0 : réponse possible). */
export function secondsBeforeRetry(lastWrongAt: string | null | undefined, now = Date.now()) {
  if (!lastWrongAt) return 0;
  const left = Date.parse(lastWrongAt) + NYAOC_WRONG_DELAY_MS - now;
  return left > 0 ? Math.ceil(left / 1000) : 0;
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

/* ---------- Import d'une édition (fichier préparé hors du dépôt) ---------- */

export type NyaocImport = {
  year: number;
  title: string;
  intro: Record<NyaocNiveau, string>;
  engine: { corrections_premiere: string; corrections_terminale: string; generer_donnees: string };
  days: { day: number; niveau: NyaocNiveau; title: string; statement: string }[];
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

  const engineRaw = (data.engine ?? {}) as Record<string, unknown>;
  for (const key of ENGINE_KEYS) {
    if (typeof engineRaw[key] !== "string" || !(engineRaw[key] as string).trim()) errors.push(`Source Python manquante : ${key}.`);
  }
  if (typeof engineRaw.generer_donnees === "string" && !/def premiere\(jour, graine\)/.test(engineRaw.generer_donnees)) {
    errors.push("generer_donnees ne définit pas premiere(jour, graine).");
  }

  const days: NyaocImport["days"] = [];
  const seen = new Set<string>();
  for (const item of Array.isArray(data.days) ? data.days : []) {
    const entry = (item ?? {}) as Record<string, unknown>;
    const day = parseDay(entry.day);
    const niveau = parseNiveau(entry.niveau);
    const dayTitle = typeof entry.title === "string" ? entry.title.trim() : "";
    const statement = typeof entry.statement === "string" ? entry.statement : "";
    if (!day || !niveau || !dayTitle || !statement.trim() || statement.length > 60000 || dayTitle.length > 200) {
      errors.push(`Jour mal formé : ${JSON.stringify({ day: entry.day, niveau: entry.niveau })}.`);
      continue;
    }
    const key = `${niveau}-${day}`;
    if (seen.has(key)) errors.push(`Jour en double : ${day} (${niveau}).`);
    seen.add(key);
    days.push({ day, niveau, title: dayTitle, statement });
  }
  if (days.length === 0) errors.push("Aucun jour dans le fichier.");

  if (errors.length > 0) return { ok: false, errors };
  return {
    ok: true,
    edition: {
      year,
      title,
      intro,
      engine: {
        corrections_premiere: String(engineRaw.corrections_premiere),
        corrections_terminale: String(engineRaw.corrections_terminale),
        generer_donnees: String(engineRaw.generer_donnees),
      },
      days,
    },
  };
}

/** Nom du fichier de données proposé au téléchargement. */
export function dataFileName(day: number, niveau: NyaocNiveau) {
  return `jour_${String(day).padStart(2, "0")}_${niveau}.py`;
}
