/**
 * Catalogue des exercices des fiches et notation côté serveur.
 *
 * Module serveur ordinaire, sans 'use server' : ses fonctions reçoivent une identité déjà vérifiée et ne doivent
 * jamais devenir des actions appelables depuis le navigateur. Les actions de app/actions/getExercises.ts et les
 * routes de l'application de bureau (app/api/desktop) s'en servent.
 */
import fs from 'fs';
import path from 'path';
import matter from 'gray-matter';
import type { AuthContext } from '@/lib/auth';
import { contentRoot } from '@/lib/content-path';
import { acceptsWrittenAnswer, isEditorExercise, readExerciseType } from '@/lib/exercise-type';
import { stripHiddenExerciseBlocks } from '@/lib/exercise-statement';
import { readExerciseFiles } from '@/lib/exercise-files';
import { providedNames } from '@/lib/project-library.mjs';
import { coursePath } from '@/lib/nsi-levels';
import { CHECK_UNAVAILABLE, SAVE_WARNING, everyTestPassed, testsUnavailableReport, unexpectedRunReport, type ExerciseFile, type RunReport } from '@/lib/python-check';
import { runPythonCheck, runSqlCheck } from '@/lib/run-exercise-check';
import { recordSubmission } from '@/lib/submissions';
import { sanitizeTrace, summarizeTrace } from '@/lib/typing-trace';
import { summarizeReport } from '@/lib/error-notebook';
import type { Achievement } from '@/lib/achievements';

export interface LabExercise {
  id: string;
  label: string;
  courseId: string; // The Badge ID associated with the sheet
  courseTitle: string;
  content: string; // The markdown content of the exercise
  /** <CodeDepart> : code déjà présent dans l'éditeur (données de l'énoncé, en-tête à compléter). */
  starterCode?: string;
  /** <BaseSQL> : tables et lignes chargées avant chaque requête, dans le navigateur comme pour la vérification. */
  sqlSetup?: string;
  pythonPackages?: string[]; // Pyodide packages to load before execution
  /** <Fichier nom="…"> : fichiers créés à côté du programme avant chaque exécution et chaque vérification. */
  files?: ExerciseFile[];
  chapter: string;
  level: string;
  fileName: string;
  type: 'python' | 'sql';
  hasVerification: boolean;
  pagePath?: string;
}

export type CatalogExercise = LabExercise & {
  verificationCode?: string;
  /** <Correction> : sert de référence pour repérer un code au-dessus du niveau de l'élève (jamais envoyé au navigateur). */
  correctionCode?: string;
  audience?: unknown;
  /** `<ExerciseTabs unlockAfter="…">` de la fiche : niveau à réussir dans l'ordre avant le reste (voir lib/exercise-gate.ts). */
  unlockAfter?: string;
  /** Rang dans le parcours du contenu, partagé avec les réponses écrites : garde l'ordre de la fiche quand on les mêle. */
  position: number;
  /**
   * `bibliotheque: foxmon_regles` dans l'en-tête du cours : les fonctions des exercices précédents arrivent dans
   * le fichier foxmon_regles.py (lib/project-library-server.ts). `provides` : ce que la correction de cet exercice définit ;
   * `providers` : les exercices précédents de la page qui fournissent quelque chose, dans l'ordre.
   */
  library?: { module: string; title: string; providers: string[]; provides: string[] };
};

export type ExternalExercise = {
  id: string;
  label: string;
  courseTitle: string;
  pagePath?: string;
  runtime: 'autre';
  audience?: unknown;
};

/** Exercice sans éditeur (lecture, autre) : l'élève rend une réponse écrite, corrigée par l'enseignant. */
export type WrittenExercise = {
  id: string;
  label: string;
  courseId: string;
  courseTitle: string;
  pagePath?: string;
  audience?: unknown;
  /** Énoncé sans correction ni blocs cachés (application de bureau). */
  content: string;
  chapter: string;
  level: string;
  position: number;
};

export type ExerciseSheet = {
  courseId: string;
  courseTitle: string;
  chapter: string;
  level: string;
  exerciseCount: number;
};

export function toPublicExercise(ex: CatalogExercise): LabExercise {
  return {
    id: ex.id,
    label: ex.label,
    courseId: ex.courseId,
    courseTitle: ex.courseTitle,
    content: ex.content,
    starterCode: ex.starterCode,
    sqlSetup: ex.sqlSetup,
    pythonPackages: ex.pythonPackages,
    files: ex.files,
    chapter: ex.chapter,
    level: ex.level,
    fileName: ex.fileName,
    type: ex.type,
    hasVerification: Boolean(ex.verificationCode),
    pagePath: ex.pagePath,
  };
}

// Helper to recursively get files
function getFilesRecursively(dir: string): string[] {
  let results: string[] = [];
  const list = fs.readdirSync(dir);
  
  list.forEach(file => {
    if (file.startsWith('.') || file === 'build' || file === 'node_modules') return;
    const filePath = path.join(dir, file);
    const stat = fs.statSync(filePath);
    
    if (stat && stat.isDirectory()) {
      results = results.concat(getFilesRecursively(filePath));
    } else {
      results.push(filePath);
    }
  });
  
  return results;
}

export type ExerciseCatalog = { exercises: CatalogExercise[]; external: ExternalExercise[]; written: WrittenExercise[] };

let catalogCache: ExerciseCatalog | null = null;

/**
 * Catalogue des exercices de toutes les fiches. En production, les fichiers de cours ne changent qu'au déploiement :
 * il est construit une fois par serveur. En développement, il est relu à chaque appel pour suivre les modifications.
 */
export function buildExerciseCatalog(): ExerciseCatalog {
  if (process.env.NODE_ENV !== 'production') return scanExerciseCatalog();
  catalogCache ??= scanExerciseCatalog();
  return catalogCache;
}

function scanExerciseCatalog(): ExerciseCatalog {
  const contentDir = contentRoot();
  if (!fs.existsSync(contentDir)) return { exercises: [], external: [], written: [] };

  const exercises: CatalogExercise[] = [];
  const external: ExternalExercise[] = [];
  const written: WrittenExercise[] = [];
  let position = 0;
  const levels = fs.readdirSync(contentDir).filter(f => !f.startsWith('.'));

  const LEVEL_MAPPING: Record<string, string> = {
    '0': 'SNI',
    '1': 'SNT',
    '2': '1NSI',
    '3': 'TNSI',
    '4': 'SIO',
    'premiere': '1NSI',
    'terminale': 'TNSI',
    'sni': 'SNI',
    'snt': 'SNT',
    'sio': 'SIO'
  };

  // Helper to dedent content
  const dedent = (str: string) => {
    const lines = str.split('\n');
    // Remove first line if empty (often happens after opening tag)
    if (lines.length > 0 && lines[0].trim() === '') lines.shift();
    // Remove last line if empty
    if (lines.length > 0 && lines[lines.length - 1].trim() === '') lines.pop();

    let minIndent = Infinity;
    for (const line of lines) {
      if (line.trim().length > 0) {
        const indent = line.search(/\S/);
        if (indent !== -1 && indent < minIndent) {
          minIndent = indent;
        }
      }
    }
    if (minIndent === Infinity) return str.trim();
    return lines.map(line => (line.length >= minIndent ? line.slice(minIndent) : line)).join('\n').trim();
  };

  for (const level of levels) {
    const levelPath = path.join(contentDir, level);
    if (!fs.statSync(levelPath).isDirectory()) continue;

    // Get all files recursively for this level (needed for particuliers/romeo/...)
    const allFiles = getFilesRecursively(levelPath);
    const files = allFiles.filter(f => f.endsWith('.md') || f.endsWith('.mdx'));

    for (const filePath of files) {
      // Use relative path for fileName or just the basename
      const fileName = path.basename(filePath);
      const fileContent = fs.readFileSync(filePath, 'utf-8');
      const { data, content } = matter(fileContent);

      // We look for <ExerciseTabs ...> to get courseId and Title
      const tabsRegex = /<ExerciseTabs[^>]*courseId="([^"]*)"[^>]*courseTitle="([^"]*)"[^>]*>/;
      const tabsMatch = content.match(tabsRegex);

      if (tabsMatch) {
        const libraryModule = typeof data.bibliotheque === 'string' && /^[A-Za-z_]\w*$/.test(data.bibliotheque)
          ? data.bibliotheque
          : undefined;
        const libraryProviders: string[] = [];
        const courseId = tabsMatch[1];
        const courseTitle = tabsMatch[2];
        const coursePackagesMatch = content.match(/<ExerciseTabs[^>]*packages="([^"]*)"[^>]*>/);
        const coursePackages = coursePackagesMatch
          ? coursePackagesMatch[1].split(',').map((pkg) => pkg.trim()).filter(Boolean)
          : [];

        // Now we look for <ExerciseSection ...> blocks
        // This regex tries to capture id, label and the content inside
        // It's a simple regex and might fail on nested components, but sufficient for this structure
        const sectionRegex = /<ExerciseSection\b([^>]*)>([\s\S]*?)<\/ExerciseSection>/g;
        
        let match;
        while ((match = sectionRegex.exec(content)) !== null) {
          const sectionAttrs = match[1];
          const sectionId = sectionAttrs.match(/\bid="([^"]*)"/)?.[1];
          const sectionLabel = sectionAttrs.match(/\blabel="([^"]*)"/)?.[1];
          const sectionPackagesMatch = sectionAttrs.match(/\bpackages="([^"]*)"/)?.[1];
          if (!sectionId || !sectionLabel) continue;

          const sectionPackages = sectionPackagesMatch
            ? sectionPackagesMatch.split(',').map((pkg) => pkg.trim()).filter(Boolean)
            : [];
          const pythonPackages = [...new Set([...coursePackages, ...sectionPackages])];
          const rawContent = match[2]; // Don't trim yet to preserve relative indentation for dedent
          const beforeSection = content.slice(0, match.index);
          const tabOpenings = [...beforeSection.matchAll(/<ExerciseTabs\b([^>]*)>/g)];
          const nearestTabs = tabOpenings.at(-1)?.[1] ?? '';
          const nearestCourseId = nearestTabs.match(/\bcourseId="([^"]*)"/)?.[1] || courseId;
          const nearestCourseTitle = nearestTabs.match(/\bcourseTitle="([^"]*)"/)?.[1] || courseTitle;
          const unlockAfter = nearestTabs.match(/\bunlockAfter="([^"]*)"/)?.[1]?.trim() || undefined;
          const writtenType = readExerciseType(sectionAttrs);
          
          // Try to find <Enonce> content
          const enonceRegex = /<Enonce>([\s\S]*?)<\/Enonce>/;
          const enonceMatch = rawContent.match(enonceRegex);
          
          let exerciseContent = enonceMatch ? enonceMatch[1] : rawContent;

          exerciseContent = dedent(exerciseContent);

          // Try to find <Verification> content
          const verificationRegex = /<Verification>([\s\S]*?)<\/Verification>/;
          const verificationMatch = rawContent.match(verificationRegex);
          let verificationCode = verificationMatch ? dedent(verificationMatch[1]) : undefined;

          const correctionMatch = rawContent.match(/<Correction>([\s\S]*?)<\/Correction>/);
          const correctionCode = correctionMatch
            ? dedent(correctionMatch[1]).replace(/^```(python|sql)?\s*\n?/, '').replace(/\n?```\s*$/, '').trim()
            : '';

          if (verificationCode) {
            // Remove markdown code fences if present (start and end)
            verificationCode = verificationCode
              .replace(/^```(python|sql)?\s*\n?/, '') // Remove ```python or ```sql at start
              .replace(/^```\s*\n?/, '')       // Remove ``` at start
              .replace(/\n?```\s*$/, '')       // Remove ``` at end
              .trim();
          }

          const starterMatch = rawContent.match(/<CodeDepart>([\s\S]*?)<\/CodeDepart>/);
          const starterCode = starterMatch
            ? dedent(starterMatch[1]).replace(/^```(python|sql)?\s*\n?/, '').replace(/\n?```\s*$/, '').trim()
            : '';

          // La base de la section, sinon la dernière base écrite plus haut dans la fiche.
          const setupMatch = rawContent.match(/<BaseSQL>([\s\S]*?)<\/BaseSQL>/)
            ?? [...beforeSection.matchAll(/<BaseSQL>([\s\S]*?)<\/BaseSQL>/g)].at(-1);
          const sqlSetup = setupMatch
            ? dedent(setupMatch[1]).replace(/^```(sql)?\s*\n?/, '').replace(/\n?```\s*$/, '').trim()
            : '';

          const files = writtenType === 'python' ? readExerciseFiles(rawContent) : [];

          exerciseContent = stripHiddenExerciseBlocks(exerciseContent);
          
          // One final trim
          exerciseContent = exerciseContent.trim();

          // Normalize level.
          // For numeric content folders (0..4), the folder is the source of truth.
          // This avoids inconsistencies when frontmatter `level` drifts from the directory.
          const rawLevel = /^[0-4]$/.test(level) ? level : (data.level || level);
          const normalizedLevel = LEVEL_MAPPING[String(rawLevel).toLowerCase()] || rawLevel;

          const relParts = path.relative(contentDir, filePath).split(path.sep);
          const pagePath = coursePath(relParts[0], relParts.slice(1).join('/').replace(/\.mdx?$/, ''));

          if (!isEditorExercise(writtenType)) {
            if (acceptsWrittenAnswer(writtenType, sectionLabel)) {
              written.push({
                id: sectionId,
                label: sectionLabel,
                courseId: nearestCourseId,
                courseTitle: nearestCourseTitle,
                pagePath,
                audience: data.audience,
                content: exerciseContent,
                chapter: data.chapter || 'Divers',
                level: normalizedLevel,
                position: position++,
              });
            }
            if (writtenType === 'autre') {
              external.push({
                id: sectionId,
                label: sectionLabel,
                courseTitle: nearestCourseTitle,
                pagePath,
                runtime: 'autre',
                audience: data.audience,
              });
            }
            continue;
          }

          exercises.push({
            id: sectionId,
            label: sectionLabel,
            courseId: nearestCourseId,
            courseTitle: nearestCourseTitle,
            content: exerciseContent, // The markdown content inside <Enonce> or the section
            starterCode: starterCode || undefined,
            sqlSetup: writtenType === 'sql' && sqlSetup ? sqlSetup : undefined,
            verificationCode: verificationCode,
            correctionCode: correctionCode || undefined,
            pythonPackages: pythonPackages.length > 0 ? pythonPackages : undefined,
            files: files.length > 0 ? files : undefined,
            chapter: data.chapter || 'Divers',
            level: normalizedLevel,
            fileName: fileName.replace(/\.mdx?$/, ''),
            audience: data.audience,
            type: writtenType,
            hasVerification: Boolean(verificationCode),
            pagePath,
            unlockAfter,
            position: position++,
            library: libraryModule ? {
              module: libraryModule,
              title: String(data.title || libraryModule),
              providers: [...libraryProviders],
              provides: providedNames(correctionCode),
            } : undefined,
          });
          if (libraryModule && providedNames(correctionCode).length > 0) libraryProviders.push(sectionId);
        }
      }
    }
  }

  // Ensure unique IDs
  const uniqueExercises: CatalogExercise[] = [];
  const seenIds = new Set<string>();
  
  for (const ex of exercises) {
    let finalId = ex.id;
    
    if (!finalId) {
      finalId = `ex-${ex.fileName}`;
    }

    // While ID exists, generate a new one to resolve collision
    let counter = 1;
    const originalId = finalId;
    while (seenIds.has(finalId)) {
      finalId = `${originalId}-${ex.fileName}-${counter}`;
      counter++;
    }

    seenIds.add(finalId);
    uniqueExercises.push({ ...ex, id: finalId });
  }

  return { exercises: uniqueExercises, external, written };
}

export type ExerciseCheckResult = {
  report: RunReport;
  newBadge: boolean;
  newAchievements: Achievement[];
  /** False for an admin or enseignant: the check is shown, nothing is stored. */
  recorded: boolean;
};

export const CHECK_CODE_LIMIT = 60_000;

export function unavailableCheck(): ExerciseCheckResult {
  return { report: testsUnavailableReport(), newBadge: false, newAchievements: [], recorded: false };
}

function previewNote(report: RunReport) {
  return everyTestPassed(report)
    ? 'Cette solution serait validée.'
    : 'Cette solution ne serait pas validée.';
}

/** `files` : les fichiers de l'exercice pour cet élève (bibliothèque du projet comprise), sinon ceux de la fiche. */
export async function runCatalogCheck(exercise: CatalogExercise, source: string, files?: ExerciseFile[]): Promise<RunReport> {
  const verification = exercise.verificationCode?.trim() || '';
  try {
    return exercise.type === 'sql'
      ? await runSqlCheck(source, verification, exercise.sqlSetup ?? '')
      : await runPythonCheck(source, verification, exercise.pythonPackages ?? [], { files: files ?? exercise.files });
  } catch {
    return unexpectedRunReport(CHECK_UNAVAILABLE);
  }
}

type Auth = AuthContext;

export async function gradeExercise(
  exercise: CatalogExercise,
  auth: Auth,
  source: string,
  typingTrace: unknown,
  options: { quiet?: boolean } = {},
): Promise<ExerciseCheckResult> {
  // Projet avec bibliothèque : le code tourne avec les fonctions que l'élève a déjà réussies, comme dans l'éditeur.
  const { exerciseFilesFor } = await import('@/lib/project-library-server');
  const report = await runCatalogCheck(exercise, source, await exerciseFilesFor(exercise, auth));

  if (auth.isElevated || !auth.user) {
    return {
      report: { ...report, validationNote: previewNote(report) },
      newBadge: false,
      newAchievements: [],
      recorded: false,
    };
  }

  const passed = everyTestPassed(report);
  // Suivi de frappe : indicateurs recalculés ici sur l'historique reçu, comparé au code réellement envoyé.
  // L'historique complet n'est gardé qu'avec un essai réussi (celui que l'enseignant relit), le résumé avec chaque essai.
  const trace = sanitizeTrace(typingTrace);
  const typing = trace
    ? { summary: summarizeTrace(trace, source, exercise.starterCode ?? ''), ...(passed ? { trace } : {}) }
    : null;
  // Chaque essai vérifié est gardé : l'enseignant relit le code, et peut valider un essai que les tests refusent.
  // Un essai Python refusé garde aussi le résumé de son erreur, pour le carnet d'erreurs de l'élève.
  await recordSubmission({
    typing,
    error: !passed && exercise.type === 'python' ? summarizeReport(report) : null,
    userId: auth.user.id,
    exerciseId: exercise.id,
    courseId: exercise.courseId,
    kind: 'code',
    content: source,
    passed,
    status: passed ? 'auto' : 'en_attente',
  });

  if (!passed) {
    return { report, newBadge: false, newAchievements: [], recorded: false };
  }

  // Même règle que saveValidatedExercise, avec l'identité déjà vérifiée par l'appelant (session ou jeton de l'application).
  const { awardExercise } = await import('@/app/actions/progress');
  const saved = auth.role === 'student' || auth.role === 'invite'
    ? await awardExercise(auth.user.id, {
      exerciseId: exercise.id,
      courseId: exercise.courseId,
      courseTitle: exercise.courseTitle,
    })
    : { error: 'forbidden' as const, newBadge: false, newAchievements: [] };
  if (saved.error) {
    return {
      report: { ...report, saveWarning: SAVE_WARNING },
      newBadge: false,
      newAchievements: [],
      recorded: false,
    };
  }

  // Entraînement chronométré : pas de fenêtre de badge ou de succès au milieu du sujet (ils restent gagnés).
  if (options.quiet) return { report, newBadge: false, newAchievements: [], recorded: true };
  return {
    report,
    newBadge: saved.newBadge,
    newAchievements: saved.newAchievements ?? [],
    recorded: true,
  };
}

