// APERÇU TEMPORAIRE (refonte du panneau admin) : à supprimer après vérification. Données fictives, dev seulement.
import Link from "next/link";
import { notFound } from "next/navigation";
import { cookies } from "next/headers";
import { AdminHiddenNote, AdminPageHead } from "@/components/admin/AdminPageHead";
import { ClassesBoard } from "@/components/admin/classes/ClassesBoard";
import { ReviewQueue } from "@/components/admin/ReviewQueue";
import EvaluationsAdmin from "@/components/admin/evaluations/EvaluationsAdmin";
import ChallengesAdmin from "@/components/admin/challenges/ChallengesAdmin";
import { MondayGrid } from "@/components/admin/MondayGrid";
import { WeekGrid } from "@/components/admin/WeekGrid";
import { AssessmentsPanel } from "@/components/admin/AssessmentsPanel";
import DsCorrectionsAdmin from "@/components/admin/evaluations/DsCorrectionsAdmin";
import AnnouncementsAdmin from "@/components/admin/announcements/AnnouncementsAdmin";
import { VisioPanel } from "@/components/admin/VisioPanel";
import BugReportsAdmin from "@/components/admin/bugs/BugReportsAdmin";
import { buildClassesBoard } from "@/lib/admin-classes";
import { buildWeek, mondayOf, weekTitle } from "@/lib/admin-week";
import { ADMIN_CLASS_COOKIE, ADMIN_PRIVATE, cleanAdminClass, touchesAdminClass } from "@/lib/admin-class";
import type { EvaluationSummary } from "@/app/actions/evaluations";
import type { ChallengeSummary } from "@/app/actions/challenges";
import type { QueueItem } from "@/app/actions/reviewQueue";

const CLASSES = ["1NSI1", "1NSI2", "TNSI"];
const now = new Date();
const day = (offset: number, hour = 8) => new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + offset, hour)).toISOString();
const ymd = (offset: number) => day(offset).slice(0, 10);
const name = (index: number) => `Élève ${String(index).padStart(2, "0")}`;

const students = Array.from({ length: 18 }, (_, index) => ({ id: `s${index + 1}`, name: name(index + 1), classe: CLASSES[index % 3], level: index % 3 === 2 ? "TNSI" : "1NSI" }));
const boardEvaluations = [
  { id: "e1", title: "Types et variables", classes: ["1NSI1", "1NSI2"], at: day(-40) },
  { id: "e2", title: "Boucles", classes: ["1NSI1", "1NSI2"], at: day(-12) },
  { id: "e3", title: "Récursivité", classes: ["TNSI"], at: day(-20) },
];
const board = buildClassesBoard({
  now,
  students,
  evaluations: boardEvaluations,
  attempts: students.flatMap((student, index) =>
    boardEvaluations.filter((item) => item.classes.includes(student.classe)).map((item, k) => ({ userId: student.id, evaluationId: item.id, total: (index + k) % 5 === 0 ? null : 6 + ((index * 7 + k * 3) % 14) })),
  ),
  challenges: [],
  challengeResults: [],
});

const evaluation = (id: string, title: string, status: EvaluationSummary["status"], classes: string[], offset: number | null, kind: EvaluationSummary["kind"] = "evaluation"): EvaluationSummary => ({
  id, title, status, classes, kind, durationMinutes: 55, scheduledAt: offset === null ? null : day(offset), createdAt: day(-30), subjects: 3, attempts: 20, submitted: status === "fermee" ? 20 : 0, locked: 0,
  targeted: kind === "evaluation" ? 0 : 2, studentIds: [], sourceClasses: kind === "rattrapage" ? classes : [], challengeId: null,
});
const evaluations = [
  evaluation("v1", "Listes et boucles", "programmee", ["1NSI1"], 3),
  evaluation("v2", "Dictionnaires", "brouillon", ["1NSI2"], null),
  evaluation("v3", "Piles et files", "ouverte", ["TNSI"], 0),
  evaluation("v4", "Types et variables", "fermee", ["1NSI1", "1NSI2"], -40),
  evaluation("v5", "Révision : boucles", "fermee", ["1NSI1"], -5, "rattrapage"),
];
const challenge = (id: string, title: string, classes: string[], offset: number): ChallengeSummary => ({
  id, title, classes, opensAt: day(offset, 6), closesAt: day(offset + 7, 6), timeLimitMinutes: null, proctored: false, exerciseCount: 1, submitted: 9, passed: 6, locked: 0,
});
const monday = mondayOf(undefined, now);
const mondayOffset = Math.round((Date.parse(`${monday}T12:00:00Z`) - Date.parse(`${ymd(0)}T12:00:00Z`)) / 86_400_000);
const challenges = [challenge("c1", "Le compte est bon", ["1NSI1", "1NSI2"], mondayOffset), challenge("c2", "Tri par insertion", ["TNSI"], mondayOffset + 7)];
const notes: QueueItem[] = students.slice(0, 7).map((student, index) => ({ kind: "note", id: `n${index}`, evaluationId: "e2", title: "Boucles", who: student.name, classe: student.classe, privateLessons: false, at: day(-index) }));

export default async function ApercuAdminPage({ params, searchParams }: { params: Promise<{ page?: string[] }>; searchParams: Promise<{ statut?: string }> }) {
  if (process.env.NODE_ENV !== "development") notFound();
  const [{ page = ["classes"] }, { statut }, store] = await Promise.all([params, searchParams, cookies()]);
  const selection = cleanAdminClass(store.get(ADMIN_CLASS_COOKIE)?.value, CLASSES, true);
  const path = page.join("/");

  if (path === "classes") return <ClassesBoard board={board} />;
  if (path === "a-corriger") return <ReviewQueue initial={notes} only="note" />;
  if (path === "preparer") {
    const days = buildWeek(
      {
        evaluations: evaluations.filter((item) => item.kind === "evaluation"),
        challenges,
        assessments: [{ id: "a1", kind: "ds", title: "DS 2", day: ymd(2), time: "10:00", classes: ["TNSI"] }],
        homework: [{ id: "h1", title: "Fiche boucles", classe: "1NSI1", due_at: day(1) }],
        announcements: [{ id: "an1", body: "Salle 204 jeudi", classes: ["1NSI2"], createdAt: day(0) }],
        visios: [],
      },
      monday,
      selection,
      now,
    );
    return (
      <div className="admin-page">
        <AdminPageHead title={weekTitle(monday)} description="4 éléments : évaluations, interros, défis, devoirs, annonces et visios." />
        <WeekGrid days={days} showWho={!selection} />
      </div>
    );
  }
  if (path === "evaluations") {
    const inClass = evaluations.filter((item) => touchesAdminClass(selection, item.kind === "rattrapage" ? item.sourceClasses : item.classes));
    const shown = statut === "a-venir" ? inClass.filter((item) => item.status === "brouillon" || item.status === "programmee") : inClass;
    return (
      <div className="admin-page">
        <AdminPageHead title="Évaluations" description="Interrogations pratiques en ligne : chaque élève reçoit un sujet tiré au hasard." />
        <EvaluationsAdmin
          evaluations={shown}
          classes={CLASSES}
          filters={
            <nav className="admin-chips is-flush" aria-label="Statut des évaluations">
              <Link href="/apercu-admin/evaluations" className={statut ? "" : "is-on"}>Toutes · {inClass.length}</Link>
              <Link href="/apercu-admin/evaluations?statut=a-venir" className={statut === "a-venir" ? "is-on" : ""}>À venir · 2</Link>
              <Link href="/apercu-admin/evaluations?statut=ouvertes">Ouvertes · 1</Link>
              <Link href="/apercu-admin/evaluations?statut=fermees">Fermées · 2</Link>
            </nav>
          }
        />
        <AdminHiddenNote count={evaluations.length - inClass.length} what="autre évaluation" />
      </div>
    );
  }
  if (path === "defis") {
    const shown = challenges.filter((item) => touchesAdminClass(selection, item.classes));
    return (
      <div className="admin-page">
        <AdminPageHead title="Défis du lundi" description="Un exercice inédit, ouvert chaque lundi à 7 h 30 aux classes choisies." />
        <MondayGrid classes={selection === ADMIN_PRIVATE ? [] : selection ? [selection] : CLASSES} challenges={challenges} now={now} />
        <ChallengesAdmin challenges={shown} classes={CLASSES} />
        <AdminHiddenNote count={challenges.length - shown.length} what="défi" />
      </div>
    );
  }
  if (path === "evaluations/ds") {
    return (
      <div className="admin-page">
        <AdminPageHead title="Interros et DS" description="Les dates annoncées aux élèves, puis le sujet et la correction publiés après le DS." />
        <section id="dates" className="admin-section admin-anchor">
          <h2>Dates annoncées</h2>
          <p>Les élèves des classes choisies voient la date sur la page Ma classe et dans l&apos;extension.</p>
          <AssessmentsPanel assessments={[{ id: "a1", kind: "ds", title: "DS 2", day: ymd(2), time: "10:00", chapters: "Piles, files", classes: ["TNSI"], courseIds: [] }]} classes={CLASSES} defaultClass={selection} />
        </section>
        <section id="corrections" className="admin-section admin-anchor">
          <h2>Sujets et corrections</h2>
          <p>Sujet et correction d&apos;un DS, en Markdown, rendus visibles aux élèves à partir de la date indiquée.</p>
          <DsCorrectionsAdmin items={[{ id: "d1", title: "DS 1", classes: ["TNSI"], visibleAt: day(-3), updatedAt: day(-3), hasSubject: true, hasCorrection: true }]} hiddenCount={0} classes={CLASSES} editing={null} startCreating={false} defaultClass="" />
        </section>
      </div>
    );
  }
  if (path === "annonces") {
    return (
      <div className="admin-page">
        <AdminPageHead title="Annonces" description="Une annonce est lue par les seuls élèves des classes choisies, sur la page Ma classe de leur espace." />
        <AnnouncementsAdmin
          announcements={[
            { id: "an1", body: "Salle 204 jeudi.", pinned: true, classes: ["1NSI2"], createdAt: day(0), reads: [{ classe: "1NSI2", read: 12, size: 23 }] },
            { id: "an2", body: "Pensez à finir la fiche boucles.", pinned: false, classes: ["1NSI1"], createdAt: day(-2), reads: [{ classe: "1NSI1", read: 20, size: 22 }] },
          ]}
          classes={CLASSES}
        />
      </div>
    );
  }
  if (path === "visio") {
    return (
      <div className="admin-page">
        <AdminPageHead title="Visio" description="Lien invité vers une classe virtuelle de l'Éducation nationale." />
        <VisioPanel visios={[{ id: "vi1", classes: ["TNSI"], title: "Révisions", url: "https://example.education.fr/salle", code: "", note: "", isOpen: false, warning: null, sessions: [] }]} classes={CLASSES} defaultClass={selection} />
      </div>
    );
  }
  if (path === "bugs") {
    return (
      <div className="admin-page">
        <AdminPageHead title="Bugs signalés" description="Signalements envoyés par les élèves depuis l'accueil." />
        <BugReportsAdmin reports={[{ id: "b1", createdAt: day(-1), status: "nouveau", page: "/cours/2", message: "Le bouton Vérifier ne répond pas.", hasScreenshot: false, context: {}, note: null, student: { id: "s1", name: name(1), classe: "1NSI1" } }]} />
      </div>
    );
  }
  if (path.startsWith("eleves/")) {
    return (
      <div className="admin-page">
        <AdminPageHead title={name(3)} description="Page de détail fictive : l'onglet « Liste et comptes » reste allumé, et choisir une classe ramène à la liste." />
      </div>
    );
  }
  // Autres onglets : en-tête seul.
  const titles: Record<string, string> = {
    eleves: "Liste des élèves", activite: "Activité", code: "Codes réussis", parents: "Bilan de chaque élève", classe: "Aucune évaluation ouverte",
    corrections: "Réponses écrites", devoirs: "Devoirs", messages: "Messages", "nouvel-an": "New Year Advent of Code", renarts: "Chasse aux Ren'Arts",
  };
  if (!titles[path]) notFound();
  return (
    <div className="admin-page">
      <AdminPageHead title={titles[path]} description="Aperçu de la coque : le contenu réel de cette page demande une session enseignant." />
    </div>
  );
}
