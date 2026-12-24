import { Trophy, Star, Target, Zap, Crown, Medal, Flame, BookOpen, Shield, GraduationCap, Code, Box, Hammer, Brain, RefreshCw, Feather } from 'lucide-react';

export interface Achievement {
  id: string;
  title: string;
  description: string;
  icon: any;
  color: string;
  condition: (stats: AchievementStats) => boolean;
}

export interface AchievementStats {
  badgesCount: number;
  exercisesCount: number;
  badges: any[];
  level?: string;
  completedChapters: string[];
}

export type SheetChapterRef = {
  courseId: string;
  chapter: string;
};

/** Chapitres dont chaque fiche validable dans l’éditeur a déjà son badge. */
export function completedChapterNames(sheets: SheetChapterRef[], badgeCourseIds: Iterable<string>): string[] {
  const owned = new Set(badgeCourseIds);
  const byChapter = new Map<string, Set<string>>();
  for (const sheet of sheets) {
    const chapter = sheet.chapter?.trim();
    const courseId = sheet.courseId?.trim();
    if (!chapter || !courseId) continue;
    const ids = byChapter.get(chapter) ?? new Set<string>();
    ids.add(courseId);
    byChapter.set(chapter, ids);
  }
  return [...byChapter.entries()]
    .filter(([, ids]) => [...ids].every((id) => owned.has(id)))
    .map(([chapter]) => chapter);
}

export function globalAchievementsUnlockedBetween(before: AchievementStats, after: AchievementStats): Achievement[] {
  const previous = new Set(ACHIEVEMENTS.filter((item) => item.condition(before)).map((item) => item.id));
  return ACHIEVEMENTS.filter((item) => item.condition(after) && !previous.has(item.id));
}

/** Illustration d'un succès du site (générée par scripts/badge-illustrations.mjs), ou null. */
export function achievementImage(id: string): string | null {
  return ACHIEVEMENTS.some((achievement) => achievement.id === id) ? `/images/succes/${id}.png` : null;
}

export function achievementForSheet(courseId: string, courseTitle: string): Achievement {
  return {
    id: `fiche:${courseId}`,
    title: courseTitle,
    description: `Tous les exercices de la fiche « ${courseTitle} » sont validés.`,
    icon: BookOpen,
    color: 'text-orange-500 bg-orange-100',
    condition: (stats) => stats.badges.some((badge) => badge.course_id === courseId),
  };
}

/** Succès envoyé par une action serveur : l'icône et la condition sont du code, le navigateur ne peut pas les recevoir. */
export type SentAchievement = Omit<Achievement, 'icon' | 'condition'>;

export function sendAchievement({ id, title, description, color }: Achievement): SentAchievement {
  return { id, title, description, color };
}

/** Le même succès dans le navigateur, avec son icône. Un succès de défi arrive déjà complet : il garde la sienne. */
export function receiveAchievement(sent: SentAchievement): Achievement {
  const known = ACHIEVEMENTS.find((item) => item.id === sent.id) ?? achievementForSheet(sent.id.replace(/^fiche:/, ''), sent.title);
  return { ...known, ...sent };
}

export const ACHIEVEMENTS: Achievement[] = [
  {
    id: 'first_badge',
    title: 'Premier Triomphe',
    description: 'Obtenir votre tout premier badge.',
    icon: Star,
    color: 'text-yellow-500 bg-yellow-100',
    condition: (stats) => stats.badgesCount >= 1
  },
  {
    id: 'chapter_intro_python',
    title: 'Premiers pas en Python',
    description: 'Terminer tous les exercices du chapitre Introduction à Python.',
    icon: BookOpen,
    color: 'text-cyan-500 bg-cyan-100',
    condition: (stats) => stats.completedChapters.includes('Introduction à Python')
  },
  {
    id: 'chapter_bts_cyber',
    title: 'Expert CyberSécurité',
    description: 'Terminer tous les exercices du chapitre BTS SIO 1 : B3 - CyberSécurité.',
    icon: Shield,
    color: 'text-slate-500 bg-slate-100',
    condition: (stats) => stats.completedChapters.includes('BTS SIO 1 : B3 - CyberSécurité')
  },
  {
    id: 'chapter_bts_dev',
    title: 'Développeur C#',
    description: 'Terminer tous les exercices du chapitre BTS SIO 1 : B2 - Développement (SLAM).',
    icon: Code,
    color: 'text-violet-500 bg-violet-100',
    condition: (stats) => stats.completedChapters.includes('BTS SIO 1 : B2 - Développement (SLAM)')
  },
  {
    id: 'bts_start',
    title: 'Étudiant SIO',
    description: 'Obtenir un premier badge de niveau BTS.',
    icon: GraduationCap,
    color: 'text-pink-500 bg-pink-100',
    condition: (stats) => stats.badges.some(b => b.course_id && b.course_id.startsWith('bts_'))
  },
  {
    id: 'badge_collector_1',
    title: 'Collectionneur Amateur',
    description: 'Obtenir 3 badges différents.',
    icon: Medal,
    color: 'text-orange-500 bg-orange-100',
    condition: (stats) => stats.badgesCount >= 3
  },
  {
    id: 'badge_collector_2',
    title: 'Collectionneur Averti',
    description: 'Obtenir 5 badges différents.',
    icon: Trophy,
    color: 'text-emerald-500 bg-emerald-100',
    condition: (stats) => stats.badgesCount >= 5
  },
  {
    id: 'badge_collector_3',
    title: 'Légende des Badges',
    description: 'Obtenir 10 badges différents.',
    icon: Crown,
    color: 'text-purple-500 bg-purple-100',
    condition: (stats) => stats.badgesCount >= 10
  },
  {
    id: 'exercise_warrior_1',
    title: 'Échauffement',
    description: 'Terminer 5 exercices.',
    icon: Zap,
    color: 'text-blue-500 bg-blue-100',
    condition: (stats) => stats.exercisesCount >= 5
  },
  {
    id: 'exercise_warrior_2',
    title: 'Athlète du Code',
    description: 'Terminer 20 exercices.',
    icon: Flame,
    color: 'text-red-500 bg-red-100',
    condition: (stats) => stats.exercisesCount >= 20
  },
  {
    id: 'exercise_warrior_3',
    title: 'Grand Maître',
    description: 'Terminer 50 exercices.',
    icon: Target,
    color: 'text-indigo-500 bg-indigo-100',
    condition: (stats) => stats.exercisesCount >= 50
  },
  {
    id: 'badge_poo_master',
    title: 'Architecte Objet',
    description: 'Obtenir le badge POO C#.',
    icon: Box,
    color: 'text-fuchsia-500 bg-fuchsia-100',
    condition: (stats) => stats.badges.some(b => b.course_id === 'bts_csharp_poo')
  },
  {
    id: 'badge_poo_practice',
    title: 'Constructeur Pro',
    description: 'Valider la fiche d\'exercices pratiques de POO.',
    icon: Hammer,
    color: 'text-lime-500 bg-lime-100',
    condition: (stats) => stats.badges.some(b => b.course_id === 'bts_poo_basics')
  },
  {
    id: 'maitre_comprehension',
    title: 'Maître de la Compréhension',
    description: 'Valider la fiche d\'exercices sur les listes par compréhension.',
    icon: Brain,
    color: 'text-purple-500 bg-purple-100',
    condition: (stats) => stats.badges.some(b => b.course_id === 'listes-comprehension-exos')
  },
  {
    id: 'maitre_recursivite',
    title: 'Maître de la Récursivité',
    description: 'Valider toute la fiche d\'exercices sur la récursivité, du cas de base aux mini-projets.',
    icon: RefreshCw,
    color: 'text-amber-500 bg-amber-100',
    condition: (stats) => stats.badges.some(b => b.course_id === 'terminale-recursivite')
  },
  {
    id: 'scribe_markdown',
    title: 'Scribe du Markdown',
    description: 'Faire valider sa fiche sur un thème de l\'IA, rédigée en Markdown avec Plume.',
    icon: Feather,
    color: 'text-sky-500 bg-sky-100',
    condition: (stats) => stats.badges.some(b => b.course_id === 'snt_tp_ia_markdown')
  },
  {
    id: 'premiere_explorer',
    title: 'Explorateur de Première',
    description: 'Obtenir 3 badges du niveau Première.',
    icon: Medal,
    color: 'text-orange-500 bg-orange-100',
    condition: (stats) => stats.badges.filter(b => b.course_id && b.course_id.startsWith('premiere_')).length >= 3
  },
  {
    id: 'premiere_expert',
    title: 'Expert de Première',
    description: 'Obtenir 10 badges du niveau Première.',
    icon: GraduationCap,
    color: 'text-yellow-500 bg-yellow-100',
    condition: (stats) => stats.badges.filter(b => b.course_id && b.course_id.startsWith('premiere_')).length >= 10
  }
];
