import type { AuthContext } from '@/lib/auth';
import { buildExerciseCatalog, toPublicExercise, type CatalogExercise, type LabExercise } from '@/lib/exercise-catalog';
import { buildLibraryModule } from '@/lib/project-library.mjs';
import type { ExerciseFile } from '@/lib/python-check';
import { createAdminClient } from '@/utils/supabase/admin';

/*
 * Bibliothèque d'un projet (voir lib/project-library.mjs) : le fichier `<module>.py` d'un exercice, fait pour l'élève
 * connecté de son dernier essai réussi (ou validé par l'enseignant) de chaque exercice précédent du projet.
 * L'enseignant et l'admin reçoivent la version de référence (code de départ et correction), pour prévisualiser.
 * La correction n'est jamais envoyée à un élève : un exercice pas encore réussi laisse un message à sa place.
 */

type Catalog = ReturnType<typeof buildExerciseCatalog>;

function referenceSource(exercise: CatalogExercise) {
  return [exercise.starterCode ?? '', exercise.correctionCode ?? ''].join('\n\n');
}

/** Dernier code réussi (ou validé par l'enseignant) de l'élève pour chacun de ces exercices. */
async function validatedSources(userId: string, exerciseIds: string[]): Promise<Map<string, string>> {
  const sources = new Map<string, string>();
  const admin = createAdminClient();
  if (!admin || exerciseIds.length === 0) return sources;
  const { data } = await admin
    .from('exercise_submissions')
    .select('exercise_id, content, created_at')
    .eq('user_id', userId)
    .eq('kind', 'code')
    .in('exercise_id', exerciseIds)
    .or('passed.eq.true,status.eq.validee')
    .order('created_at', { ascending: false });
  for (const row of data ?? []) {
    const id = String(row.exercise_id);
    if (!sources.has(id)) sources.set(id, String(row.content ?? ''));
  }
  return sources;
}

function usesReference(auth: AuthContext) {
  return auth.isElevated || !auth.user;
}

function projectNames(catalog: Catalog, module: string) {
  return new Set(catalog.exercises.filter((item) => item.library?.module === module).flatMap((item) => item.library?.provides ?? []));
}

function buildFile(
  catalog: Catalog,
  library: NonNullable<CatalogExercise['library']>,
  providerIds: string[],
  sources: Map<string, string>,
  reference: boolean,
  editable = false,
): ExerciseFile {
  const byId = new Map(catalog.exercises.map((item) => [item.id, item]));
  const entries = providerIds.flatMap((id) => {
    const provider = byId.get(id);
    if (!provider?.library) return [];
    return [{
      label: provider.label,
      names: provider.library.provides,
      source: reference ? referenceSource(provider) : sources.get(id) ?? null,
    }];
  });
  return {
    name: `${library.module}.py`,
    content: buildLibraryModule({
      moduleName: library.module,
      title: library.title,
      entries,
      projectNames: projectNames(catalog, library.module),
      reference,
      editable,
    }),
  };
}

/** Fichiers de ces exercices pour cet utilisateur : ceux de la fiche, plus la bibliothèque du projet s'il y en a une. */
async function filesFor(exercises: CatalogExercise[], auth: AuthContext): Promise<Map<string, ExerciseFile[] | undefined>> {
  const result = new Map<string, ExerciseFile[] | undefined>();
  const withLibrary = exercises.filter((item) => item.library && item.library.providers.length > 0);
  for (const item of exercises) result.set(item.id, item.files);
  if (withLibrary.length === 0) return result;

  const catalog = buildExerciseCatalog();
  const reference = usesReference(auth);
  const needed = [...new Set(withLibrary.flatMap((item) => item.library!.providers))];
  const sources = reference || !auth.user ? new Map<string, string>() : await validatedSources(auth.user.id, needed);
  for (const item of withLibrary) {
    const file = buildFile(catalog, item.library!, item.library!.providers, sources, reference);
    result.set(item.id, [...(item.files ?? []).filter((f) => f.name !== file.name), file]);
  }
  return result;
}

/** Les fichiers d'un exercice pour la vérification (serveur). */
export async function exerciseFilesFor(exercise: CatalogExercise, auth: AuthContext): Promise<ExerciseFile[] | undefined> {
  return (await filesFor([exercise], auth)).get(exercise.id);
}

/** Exercices envoyés à l'éditeur, avec la bibliothèque de l'utilisateur dans leurs fichiers. */
export async function toPublicExercisesFor(exercises: CatalogExercise[], auth: AuthContext): Promise<LabExercise[]> {
  const files = await filesFor(exercises, auth);
  return exercises.map((item) => {
    const publicExercise = toPublicExercise(item);
    const own = files.get(item.id);
    return own ? { ...publicExercise, files: own } : publicExercise;
  });
}

/**
 * Toute la bibliothèque d'un projet pour cet utilisateur (tous les exercices qui fournissent une fonction) :
 * pour la reprendre ailleurs, par exemple dans le lecteur pygame. Null si le module n'existe pas.
 */
export async function projectLibraryFor(module: string, auth: AuthContext): Promise<string | null> {
  const catalog = buildExerciseCatalog();
  const members = catalog.exercises.filter((item) => item.library?.module === module);
  if (members.length === 0) return null;
  const providers = members.filter((item) => (item.library?.provides.length ?? 0) > 0).map((item) => item.id);
  const reference = usesReference(auth);
  const sources = reference || !auth.user ? new Map<string, string>() : await validatedSources(auth.user.id, providers);
  return buildFile(catalog, members[0].library!, providers, sources, reference, true).content;
}
