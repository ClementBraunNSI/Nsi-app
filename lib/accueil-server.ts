import fs from "fs";
import path from "path";
import matter from "gray-matter";
import { authContextOf, hasPreviewCookie, viewerFromAuth } from "@/lib/auth";
import { listMyEvaluations } from "@/app/actions/evaluations";
import { contentRoot } from "@/lib/content-path";
import { canAccessCourse, parseAudience, type CourseViewer } from "@/lib/course-access";
import { listMarkdownFilesForContentLevel } from "@/lib/course-utils";
import { buildExerciseCatalog } from "@/lib/exercise-catalog";
import { firstNameOf } from "@/lib/first-name";
import { coursePath, getNsiLevel, profileCodeToLevelId, sortLevelIds } from "@/lib/nsi-levels";
import { exerciseIdsForPage } from "@/lib/page-exercises";
import { sheetBadgeSrc } from "@/lib/sheet-badge-art";
import { createClient } from "@/utils/supabase/server";

/*
 * Ce que l'accueil montre à un compte connecté (app/api/accueil). La page attend cette réponse pour s'afficher d'un coup :
 * une seule demande au serveur, le compte lu une fois, et toutes les lectures de la base en même temps.
 */

export type HomeResume = {
  href: string;
  title: string;
  chapter: string;
  done: number;
  total: number;
  badgeSrc: string | null;
};

export type HomeDashboard = {
  firstName: string | null;
  level: { folder: string; label: string; href: string; percent: number } | null;
  resume: HomeResume | null;
  homework: { title: string; href: string | null; dueAt: string | null } | null;
  badges: { courseId: string; name: string; src: string }[];
  badgeCount: number;
  badgeTotal: number;
  exercisesCount: number;
  /** Évaluations et fiches ouvertes, pas encore rendues. */
  evaluations: { id: string; title: string }[];
  /** Un défi du lundi est ouvert et pas encore réussi. */
  challenge: boolean;
};

export type LandingPrivateCourse = {
  path: string;
  title: string;
  levelLabel: string;
};

export type LandingPrivateCard = {
  show: boolean;
  /** « Cours particuliers », ou « Fiches particulières » pour un élève de classe nommé dans une fiche. */
  title: string;
  courses: LandingPrivateCourse[];
};

export type Accueil = {
  /** Compte de cette réponse : elle est ignorée si un autre s'est connecté entre-temps. */
  userId: string;
  /** Avancement d'un élève ; `null` pour un enseignant ou un invité. */
  dashboard: HomeDashboard | null;
  privateCard: LandingPrivateCard;
  teacher: boolean;
};

type AccountCourse = LandingPrivateCourse & { audience: unknown };

function scanAccountCourses(): AccountCourse[] {
  const root = contentRoot();
  if (!fs.existsSync(root)) return [];
  const levels = sortLevelIds(fs.readdirSync(root).filter((dir) => fs.statSync(path.join(root, dir)).isDirectory()));
  return levels.flatMap((folder) =>
    listMarkdownFilesForContentLevel(folder).flatMap(({ filePath, slug }) => {
      const { data } = matter(fs.readFileSync(filePath, "utf8"));
      if (data.revisionSheet === true || parseAudience(data).kind !== "accounts") return [];
      return [{ path: coursePath(folder, slug), title: String(data.title || slug), levelLabel: getNsiLevel(folder).label, audience: data.audience }];
    }),
  );
}

/** En ligne, les fiches ne changent qu'à la publication : elles sont lues une fois, pas à chaque visite. */
let accountCourses: AccountCourse[] | null = null;
function listAccountCourses() {
  if (process.env.NODE_ENV !== "production") return scanAccountCourses();
  accountCourses ??= scanAccountCourses();
  return accountCourses;
}

/** Cours dont l'audience est une liste de comptes, sans nom d'élève. */
function privateCardOf(viewer: CourseViewer, privateLessons: boolean): LandingPrivateCard {
  const courses = listAccountCourses()
    .filter((hit) => canAccessCourse({ audience: hit.audience }, viewer))
    .map(({ path: href, title, levelLabel }) => ({ path: href, title, levelLabel }))
    .sort((a, b) => a.title.localeCompare(b.title, "fr"));
  const unique = courses.filter((course, index) => courses.findIndex((item) => item.path === course.path) === index);
  // Élève de classe : la carte n'apparaît que si une fiche le nomme (remise à niveau, etc.).
  return {
    show: privateLessons || unique.length > 0,
    title: privateLessons || unique.length === 0 ? "Cours particuliers" : "Fiches particulières",
    courses: unique,
  };
}

type PageStats = { href: string; title: string; chapter: string; courseId: string; total: number; done: number };
type HomeworkRow = { id: string; title: string; due_at: string | null; page_path: string | null; status: string };

const HOMEWORK = "id, title, due_at, page_path, status";

/** Lecture seule : rien n'est synchronisé ni marqué lu ici. `null` sans session. */
export async function loadAccueil(): Promise<Accueil | null> {
  const supabase = await createClient();
  // Le jeton est vérifié sur place avec les clés publiques du projet ; chaque lecture passe ensuite par les règles de la base.
  const { data: session } = await supabase.auth.getClaims();
  const claims = session?.claims;
  const userId = typeof claims?.sub === "string" ? claims.sub : null;
  if (!userId) return null;

  const profileRead = supabase
    .from("profiles")
    .select("role, full_name, has_private_lessons, classe, must_change_password, level")
    .eq("id", userId)
    .maybeSingle()
    .then(({ data }) => data);
  const classHomework = profileRead.then(async (profile): Promise<HomeworkRow[]> => {
    if (!profile?.classe) return [];
    const { data } = await supabase.from("homework").select(HOMEWORK).eq("classe", profile.classe).is("student_id", null);
    return data ?? [];
  });
  const [profile, previewCookie, progressRes, badgesRes, ownHomeworkRes, shared, completionRes, evaluations, challengeRes] = await Promise.all([
    profileRead,
    hasPreviewCookie(),
    supabase.from("user_progress").select("exercise_id, completed_at").eq("user_id", userId).order("completed_at", { ascending: false, nullsFirst: false }),
    supabase.from("badges").select("course_id, badge_name, unlocked_at").eq("user_id", userId).order("unlocked_at", { ascending: false }),
    supabase.from("homework").select(HOMEWORK).eq("student_id", userId),
    classHomework,
    supabase.from("homework_completions").select("homework_id").eq("user_id", userId),
    listMyEvaluations().catch(() => []),
    supabase.rpc("challenge_pending_count"),
  ]);

  const auth = authContextOf({ id: userId, email: typeof claims?.email === "string" ? claims.email : null }, profile, previewCookie);
  const viewer = viewerFromAuth(auth);
  const guest = auth.role === "invite";
  const answer = {
    userId,
    privateCard: guest ? { show: false, title: "Cours particuliers", courses: [] } : privateCardOf(viewer, auth.isElevated || auth.hasPrivateLessons),
    teacher: auth.isElevated,
  };
  if (auth.isElevated || guest) return { ...answer, dashboard: null };

  const completed = new Set((progressRes.data ?? []).map((row) => row.exercise_id));

  // Fiches avec exercices, dans l'ordre du catalogue.
  const { exercises } = buildExerciseCatalog();
  const pages = new Map<string, PageStats>();
  const levelCode = String(profile?.level || "");
  for (const exercise of exercises) {
    if (!exercise.pagePath || exercise.level !== levelCode || !canAccessCourse(exercise, viewer)) continue;
    const page = pages.get(exercise.pagePath) || {
      href: exercise.pagePath,
      title: exercise.courseTitle,
      chapter: exercise.chapter,
      courseId: exercise.courseId,
      total: 0,
      done: 0,
    };
    page.total += 1;
    if (completed.has(exercise.id)) page.done += 1;
    pages.set(exercise.pagePath, page);
  }
  const levelPages = [...pages.values()];
  const levelTotal = levelPages.reduce((sum, page) => sum + page.total, 0);
  const levelDone = levelPages.reduce((sum, page) => sum + page.done, 0);

  // À reprendre, comme dans l'espace élève : la dernière fiche travaillée si elle n'est pas finie, sinon la fiche
  // commencée la plus avancée, sinon la première pas encore commencée.
  const lastId = progressRes.data?.[0]?.exercise_id;
  const last = pages.get(exercises.find((exercise) => exercise.id === lastId)?.pagePath || "");
  const started = levelPages.filter((page) => page.done > 0 && page.done < page.total).sort((a, b) => b.done / b.total - a.done / a.total);
  const next = (last && last.done < last.total ? last : started[0]) || levelPages.find((page) => page.done === 0) || null;

  const folder = profileCodeToLevelId(levelCode);
  const levelMeta = folder ? getNsiLevel(folder) : null;

  const doneShared = new Set((completionRes.data ?? []).map((row) => row.homework_id));
  const homework = [
    ...((ownHomeworkRes.data ?? []) as HomeworkRow[]).filter((row) => row.status !== "done"),
    ...shared.filter((row) => !doneShared.has(row.id)),
  ]
    .filter((row) => {
      const ids = exerciseIdsForPage(row.page_path);
      return !(ids.length > 0 && ids.every((id) => completed.has(id)));
    })
    .sort((a, b) => (a.due_at || "9999").localeCompare(b.due_at || "9999"))[0];

  const badges = (badgesRes.data ?? []).flatMap((row) => {
    const src = sheetBadgeSrc(row.course_id);
    return src ? [{ courseId: row.course_id, name: row.badge_name, src }] : [];
  });

  return {
    ...answer,
    dashboard: {
      firstName: firstNameOf(profile?.full_name),
      level:
        folder && levelMeta
          ? { folder, label: levelMeta.label, href: coursePath(folder), percent: levelTotal ? Math.round((levelDone / levelTotal) * 100) : 0 }
          : null,
      resume: next
        ? { href: next.href, title: next.title, chapter: next.chapter, done: next.done, total: next.total, badgeSrc: sheetBadgeSrc(next.courseId) }
        : null,
      homework: homework ? { title: homework.title, href: homework.page_path, dueAt: homework.due_at } : null,
      badges: badges.slice(0, 3),
      badgeCount: badgesRes.data?.length || 0,
      badgeTotal: new Set(levelPages.map((page) => page.courseId)).size,
      exercisesCount: progressRes.data?.length || 0,
      evaluations: evaluations.filter((item) => item.evaluationStatus === "ouverte" && item.attemptStatus !== "rendue").map(({ id, title }) => ({ id, title })),
      challenge: Boolean(auth.classe) && Number(challengeRes.data) > 0,
    },
  };
}
