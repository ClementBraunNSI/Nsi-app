/**
 * Niveau ou thème d'un exercice de fiche, lu dans son libellé (« 0.3 [Pas à pas] - Dépiler »).
 * Partagé par les onglets de fiche du site (components/ExerciseTabs.tsx) et par l'application de bureau,
 * pour que le verrouillage par niveau (`unlockAfter`) suive la même règle partout.
 */
export const DIFFICULTY_LEVELS = ['Pas à pas', 'Premiers pas', 'Introduction', 'Facile', 'Moyen', 'Avancé', 'Difficile', 'Expert', 'Mini-projet'] as const;

export type ExerciseDifficulty = (typeof DIFFICULTY_LEVELS)[number];

function normalizeDifficultyText(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

function extractSectionNumber(label: string, id?: string): number | null {
  const fromLabel = label.match(/^(\d+)\./);
  if (fromLabel) return Number(fromLabel[1]);

  const fromId = id?.match(/-(\d+)-\d+$/);
  if (fromId) return Number(fromId[1]);

  return null;
}

function difficultyFromSection(section: number): ExerciseDifficulty {
  if (section <= 1) return 'Introduction';
  if (section === 2) return 'Facile';
  if (section === 3) return 'Moyen';
  if (section === 4) return 'Avancé';
  if (section === 5) return 'Difficile';
  return 'Expert';
}

function getExerciseDifficulty(label: string, id?: string): ExerciseDifficulty {
  // « 2.4 [Facile] - Moyenne de trois notes » : le niveau entre crochets prime sur les mots du titre.
  const bracket = label.match(/\[([^\]]+)\]/)?.[1];
  const tagged = bracket ? DIFFICULTY_LEVELS.find((level) => normalizeDifficultyText(level) === normalizeDifficultyText(bracket.trim())) : undefined;
  if (tagged) return tagged;

  const raw = normalizeDifficultyText(label);

  // Mini-projet : des objectifs à atteindre plutôt que des consignes pas à pas.
  if (/mini[\s-]?projet/.test(raw)) return 'Mini-projet';
  if (raw.includes('introduction') || /\bintro\b/.test(raw)) return 'Introduction';
  if (raw.includes('expert')) return 'Expert';
  if (raw.includes('difficile') || raw.includes('hard')) return 'Difficile';
  if (raw.includes('avance') || raw.includes('advanced')) return 'Avancé';
  if (
    raw.includes('moyen') ||
    raw.includes('intermediaire') ||
    raw.includes('medium') ||
    /\bmed\b/.test(raw)
  ) {
    return 'Moyen';
  }
  if (raw.includes('facile') || raw.includes('easy')) return 'Facile';

  const section = extractSectionNumber(label, id);
  if (section !== null) return difficultyFromSection(section);

  return 'Introduction';
}

/** Fiche de révision par thème : « 1.2 [Variables] - … » range l'exercice dans le groupe « Variables ». */
export function getExerciseGroup(label: string, id?: string): string {
  const bracket = label.match(/^\s*\d+(?:\.\d+)*\s*\[([^\]]+)\]/)?.[1]?.trim();
  const known = bracket && DIFFICULTY_LEVELS.some((level) => normalizeDifficultyText(level) === normalizeDifficultyText(bracket));
  return bracket && !known ? bracket : getExerciseDifficulty(label, id);
}
