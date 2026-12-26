import { listMyAnnouncements } from "@/app/actions/announcements";
import { getExtensionTokenDate, getMyClassInfo } from "@/app/actions/classInfo";
import { getStudentEspaceData } from "@/app/actions/espace";
import { listMyEvaluations } from "@/app/actions/evaluations";
import { MyClassView } from "@/components/class-info/MyClassView";
import { buildTasks } from "@/lib/espace";
import { saisonDe } from "@/lib/seasons";

export const dynamic = "force-dynamic";
export const metadata = { title: "Ma classe", robots: { index: false } };

export default async function MyClassPage({ searchParams }: { searchParams: Promise<{ saison?: string }> }) {
  const [{ saison }, info, announcements, tokenDate, data, evaluations] = await Promise.all([
    searchParams,
    getMyClassInfo(),
    listMyAnnouncements(),
    getExtensionTokenDate(),
    getStudentEspaceData(),
    listMyEvaluations().catch(() => []),
  ]);
  const now = new Date();
  // Évaluation, rattrapage ou fiche particulière à faire : encore ouverte, copie pas encore rendue.
  const given = evaluations
    .filter((item) => item.evaluationStatus === "ouverte" && item.attemptStatus !== "rendue")
    .map((item) => ({ id: item.id, title: item.title, kind: item.kind, started: item.attemptStatus === "en_cours" }));
  const work = data
    ? {
        tasks: buildTasks(data.homework, given, now),
        finished: data.homework.filter((item) => item.status === "done").map(({ id, title }) => ({ id, title })),
        next: data.nextLesson,
        past: data.pastLessons,
        messages: data.messages,
        studentId: data.profile.id,
        teacher: data.teacher,
      }
    : null;
  return <MyClassView info={info} announcements={announcements} tokenDate={tokenDate} work={work} now={now.toISOString()} saison={saisonDe(saison, now)} />;
}
