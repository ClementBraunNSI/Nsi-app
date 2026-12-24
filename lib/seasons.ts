/**
 * Calendrier des moments de l'année pour le renard de l'accueil. Les dates sont des jours du calendrier de Paris,
 * bornes comprises ; une période peut chevaucher le 31 décembre (début après la fin).
 * Les périodes courtes passent avant les longues : la première qui contient le jour l'emporte.
 */

export type SeasonId =
  | "rentree"
  | "automne"
  | "halloween"
  | "anniversaire"
  | "noel"
  | "nouvel-an"
  | "hiver"
  | "poisson-avril"
  | "printemps"
  | "fin-annee"
  | "ete";

/** Jour de l'année au format [mois, jour], mois de 1 à 12. */
type MonthDay = readonly [number, number];

export type Season = { id: SeasonId; label: string; start: MonthDay; end: MonthDay };

export const SEASONS: readonly Season[] = [
  { id: "halloween", label: "Halloween", start: [10, 24], end: [11, 2] },
  { id: "anniversaire", label: "Anniversaire", start: [11, 22], end: [11, 22] },
  { id: "poisson-avril", label: "Poisson d'avril", start: [4, 1], end: [4, 1] },
  { id: "noel", label: "Noël", start: [12, 1], end: [12, 26] },
  { id: "nouvel-an", label: "Nouvel an", start: [12, 27], end: [1, 6] },
  { id: "hiver", label: "Hiver", start: [1, 7], end: [2, 29] },
  { id: "printemps", label: "Printemps", start: [3, 1], end: [5, 31] },
  { id: "fin-annee", label: "Fin d'année", start: [6, 1], end: [7, 5] },
  { id: "ete", label: "Été", start: [7, 6], end: [8, 24] },
  { id: "rentree", label: "Rentrée", start: [8, 25], end: [9, 30] },
  { id: "automne", label: "Automne", start: [10, 1], end: [11, 30] },
];

const SEASON_IDS = new Set<string>(SEASONS.map((season) => season.id));

const parisDay = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris", month: "numeric", day: "numeric" });

/** Mois et jour à Paris pour un instant donné. */
export function parisMonthDay(date: Date): MonthDay {
  const parts = parisDay.formatToParts(date);
  const value = (type: string) => Number(parts.find((part) => part.type === type)?.value);
  return [value("month"), value("day")];
}

const rank = ([month, day]: MonthDay) => month * 100 + day;

function contains(season: Season, day: MonthDay) {
  const at = rank(day);
  const start = rank(season.start);
  const end = rank(season.end);
  return start <= end ? at >= start && at <= end : at >= start || at <= end;
}

/** Période de l'année à Paris pour cet instant. */
export function seasonAt(date: Date): Season {
  const day = parisMonthDay(date);
  return SEASONS.find((season) => contains(season, day)) ?? SEASONS[SEASONS.length - 1];
}

/** Période forcée par `?saison=…` dans l'adresse ; `aucune` retire le décor, une valeur inconnue est ignorée. */
export function seasonOverride(search: string): SeasonId | "aucune" | null {
  const value = new URLSearchParams(search).get("saison");
  if (value === "aucune") return value;
  return value && SEASON_IDS.has(value) ? (value as SeasonId) : null;
}

/** Paysage de chaque période ; la lisière verte le reste de l'année. */
export type Decor = "noel" | "hiver" | "automne" | "lisiere";
const DECORS: Partial<Record<SeasonId, Decor>> = { noel: "noel", "nouvel-an": "noel", hiver: "hiver", automne: "automne", halloween: "automne", anniversaire: "automne" };
export const decorDe = (saison: SeasonId | "aucune" | null): Decor => (saison && saison !== "aucune" && DECORS[saison]) || "lisiere";

/** Période d'une page préparée par le serveur : celle de l'adresse (?saison=…), sinon celle du jour. */
export const saisonDe = (saison: string | undefined, date: Date): SeasonId | "aucune" => seasonOverride(saison ? `?saison=${saison}` : "") ?? seasonAt(date).id;

/** Le sous-bois suit l'année : vert, en automne ou sous la neige, et décoré pour chaque fête. */
const MONDES: Partial<Record<SeasonId, string>> = {
  automne: "automne",
  halloween: "halloween",
  anniversaire: "anniversaire",
  noel: "noel",
  "nouvel-an": "nouvel-an",
  hiver: "neige",
  "poisson-avril": "poisson-avril",
};
/** Ces fêtes se passent le soir : un seul décor, de jour comme de nuit. */
const LE_SOIR = new Set(["halloween", "nouvel-an"]);

/** Image d'un lieu du sous-bois (public/images/accueil/lieux). Le calendrier n'a pas de décor de fêtes : il est sous la neige. */
export function decorDuLieu(lieu: string, saison: SeasonId | "aucune", nuit: boolean): string {
  const voulu = (saison !== "aucune" && MONDES[saison]) || "lisiere";
  const monde = lieu === "calendrier" && (voulu === "noel" || voulu === "nouvel-an") ? "neige" : voulu;
  return `/images/accueil/lieux/${lieu}-${monde}-${nuit && !LE_SOIR.has(monde) ? "nuit" : "jour"}.webp`;
}
