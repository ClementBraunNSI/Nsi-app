import type { Metadata } from "next";
import Link from "@/components/Lien";
import { ArrowLeft, ChevronRight, GraduationCap } from "lucide-react";
import LevelChapters from "./LevelChapters";
import { buildChapters, sheetToResume } from "@/lib/chapter-rows";
import { readLevelResources, type LevelResource } from "@/lib/level-chapters";
import { HIDDEN_LEVELS, contentFolderFromParam, getNsiLevel, seoLevelName } from "@/lib/nsi-levels";
import Lisiere from "@/components/cours/Lisiere";
import SceneNiveau from "@/components/cours/SceneNiveau";
import PreviewUnlock from "@/components/preview/PreviewUnlock";
import { getAuthContext, viewerFromAuth } from "@/lib/auth";
import { createClient } from "@/utils/supabase/server";
import { EmptyState } from "@/components/ui";
import ResourceNotFound from "@/components/ResourceNotFound";
import { decorDe, seasonAt, seasonOverride } from "@/lib/seasons";
import "../paysage.css";

const LEVEL_DESCRIPTIONS: Record<string, string> = {
  snt: "Cours de SNT seconde en NSI : photo, web, données, réseaux et premiers pas en Python.",
  "1nsi": "Cours de Première NSI : algorithmique, Python et structures de données.",
  tnsi: "Cours de Terminale NSI : récursivité, bases de données, réseaux et préparation au bac.",
};

export async function generateMetadata({
  params,
}: {
  params: Promise<{ niveaux: string }>;
}): Promise<Metadata> {
  const { niveaux } = await params;
  const folder = contentFolderFromParam(niveaux);
  if (!folder) return { title: "Parcours introuvable" };
  if (HIDDEN_LEVELS.has(folder)) {
    const auth = await getAuthContext();
    return {
      title: auth.previewUnlocked ? getNsiLevel(folder).label : "Espace réservé",
      robots: { index: false, follow: false },
    };
  }

  const level = getNsiLevel(folder);
  return {
    title: LEVEL_DESCRIPTIONS[level.urlSlug] ? seoLevelName(folder) : level.label,
    description: LEVEL_DESCRIPTIONS[level.urlSlug] ?? level.description,
    alternates: { canonical: `/cours/${level.urlSlug}` },
  };
}

export default async function PageNiveau({ params, searchParams }: { params: Promise<{ niveaux: string }>; searchParams: Promise<{ saison?: string }> }) {
  const { niveaux } = await params;
  const { saison } = await searchParams;
  const folder = contentFolderFromParam(niveaux);
  if (!folder) {
    return (
      <ResourceNotFound
        title="Parcours introuvable"
        description="Ce niveau n'existe pas."
        actionHref="/"
        actionLabel="Tous les cours"
      />
    );
  }

  const level = getNsiLevel(folder);
  const auth = await getAuthContext();
  const viewer = viewerFromAuth(auth);

  // Parcours caché : sans compte admin ou enseignant ni code d'aperçu, seul le formulaire du code s'affiche.
  if (HIDDEN_LEVELS.has(folder) && !auth.previewUnlocked) return <PreviewUnlock />;

  const supabase = auth.user && !auth.isElevated ? await createClient() : null;
  const { data: progress } = supabase && auth.user
    ? await supabase.from("user_progress").select("exercise_id").eq("user_id", auth.user.id).limit(3000)
    : { data: [] };
  const validated = new Set((progress ?? []).map((row) => String(row.exercise_id)));

  // Fiches sous content/particuliers/<élève>/ qui nomment le compte : les afficher aussi sur le niveau du profil
  // (TNSI, etc.), pas seulement sur la page du dossier particuliers. Un élève de classe peut aussi y être nommé
  // (remise à niveau, etc.).
  let privateSheets: LevelResource[] = [];
  if (supabase && auth.user && folder !== "particuliers") {
    const named = readLevelResources("particuliers", viewer, validated)
      .filter((sheet) => sheet.access === "accounts")
      .map((sheet) => ({
        ...sheet,
        description: auth.hasPrivateLessons ? "Cours particulier réservé" : sheet.description || "Fiche réservée",
        chapter: auth.hasPrivateLessons ? "Cours particuliers" : "Fiches particulières",
      }));

    if (named.length > 0) {
      const { data: profile } = await supabase.from("profiles").select("level").eq("id", auth.user.id).single();
      if (profile?.level === level.profileCode) privateSheets = named;
    }
  }

  const chapters = buildChapters([...readLevelResources(folder, viewer, validated), ...privateSheets]);

  if (chapters.length === 0) {
    return (
      <div className="mx-auto min-h-screen max-w-7xl px-6 py-10 sm:px-8">
        <EmptyState
          icon={<GraduationCap size={28} />}
          title={`Aucun contenu pour ${level.label}`}
          description="Ce parcours n'a pas encore de leçon publiée."
          action={
            <Link
              href="/"
              className="rounded-xl bg-[var(--fg)] px-4 py-2.5 text-sm font-semibold text-[var(--bg)]"
            >
              Tous les cours
            </Link>
          }
        />
      </div>
    );
  }

  const resume = sheetToResume(chapters);

  const decor = decorDe(seasonOverride(saison ? `?saison=${saison}` : "") ?? seasonAt(new Date()).id);

  // Comme sur l'accueil : le nom du niveau dans le ciel, son renard sur le sentier avec l'objet du chapitre choisi, puis le sol jusqu'en bas de la page.
  return (
    <div className="course-shell lvl-page" data-level={folder} data-decor={decor}>
      <header className="cours-entete">
        <div className="cours-paysage" aria-hidden="true" />
        <svg className="lvl-sentier" viewBox="0 0 1600 60" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0 14 160 4 380 16 610 6 850 18 1090 5 1330 15 1600 3V60H0Z" />
          <path d="M0 40 210 32 440 44 700 33 960 45 1220 34 1430 43 1600 35V60H0Z" />
        </svg>
        <div className="cours-entete-dedans course-wrap mx-auto max-w-7xl px-4 sm:px-8">
          <div className="cours-entete-texte">
            <nav aria-label="Fil d'Ariane">
              <Link href="/">
                <ArrowLeft size={15} aria-hidden /> Tous les cours
              </Link>
            </nav>
            <h1>{level.label}</h1>
            <p>{level.description}</p>
            {resume ? (
              <Link href={resume.item.href} className="lvl-resume">
                <span>
                  <b>{resume.row.name}</b>
                  <small>
                    À reprendre, {resume.item.done} exercice{resume.item.done > 1 ? "s" : ""} sur {resume.item.exercises}
                  </small>
                </span>
                <ChevronRight size={18} aria-hidden />
              </Link>
            ) : null}
          </div>
        </div>
        <SceneNiveau niveau={folder} chapitres={chapters.map(({ id, name }) => ({ id, name }))} />
      </header>

      <div className="relative mx-auto w-full max-w-7xl px-3 sm:px-8">
        <LevelChapters chapters={chapters} folder={folder} />
      </div>
      <Lisiere />
    </div>
  );
}
