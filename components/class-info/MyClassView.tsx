import Link from "@/components/Lien";
import type { ComponentProps } from "react";
import { Lessons } from "@/components/espace/Lessons";
import { Messages } from "@/components/espace/Messages";
import { TaskList } from "@/components/espace/TaskList";
import eleve from "@/components/espace/Eleve.module.css";
import { PageEleve } from "@/components/espace/PageEleve";
import type { MyAnnouncements } from "@/app/actions/announcements";
import { AnnouncementFeed } from "@/components/announcements/AnnouncementFeed";
import { ExtensionTokenCard } from "@/components/class-info/ExtensionTokenCard";
import { VisioBlock } from "@/components/class-info/VisioBlock";
import { ASSESSMENT_LABELS, formatAssessmentDate, type ClassInfo } from "@/lib/class-info";
import type { SeasonId } from "@/lib/seasons";
import { formatTimeRange } from "@/lib/visio";

/** Page « Ma classe » : visio, annonces, devoirs, dates, séances, messagerie et jeton de l'extension. Sans classe : le travail et les messages. */
export function MyClassView({
  info,
  announcements,
  tokenDate,
  work,
  now,
  saison,
}: {
  info: ClassInfo | null;
  announcements: MyAnnouncements;
  tokenDate: string | null;
  /** Devoirs, séances et messagerie ; ils existent aussi sans classe (cours particuliers). */
  work: (Omit<ComponentProps<typeof TaskList>, "now"> & ComponentProps<typeof Lessons> & { messages: ComponentProps<typeof Messages>["initial"] } & Omit<ComponentProps<typeof Messages>, "initial">) | null;
  now: string;
  saison: SeasonId | "aucune";
}) {
  const classe = info?.classe ?? null;
  // Interros, DS et séances de visio, dans l'ordre chronologique.
  const dates = [
    ...(info?.assessments ?? []).map((item) => ({
      id: item.id,
      sort: `${item.day} ${item.time ?? ""}`,
      kind: item.kind as "interro" | "ds" | "visio",
      label: ASSESSMENT_LABELS[item.kind],
      title: item.title,
      when: formatAssessmentDate(item.day, item.time),
      detail: item.chapters,
    })),
    ...(info?.visioSessions ?? []).map((item) => ({
      id: item.id,
      sort: `${item.day} ${item.start}`,
      kind: "visio" as const,
      label: "Visio",
      title: item.title,
      when: `${formatAssessmentDate(item.day, null)}, ${formatTimeRange(item.start, item.end)}`,
      detail: "",
    })),
  ].sort((a, b) => a.sort.localeCompare(b.sort));

  const dated = (
    <section aria-labelledby="classe-dates">
      <h2 id="classe-dates">Dates</h2>
      {dates.length === 0 ? <p className={eleve.aide}>Aucune date annoncée.</p> : null}
      <ul className={eleve.rangs}>
        {dates.map((item) => (
          <li key={item.id}>
            <div>
              <b>
                {item.label}
                {item.title ? ` : ${item.title}` : ""}
              </b>
              <small className="first-letter:uppercase">{item.when}</small>
              {item.detail ? <small>{item.detail}</small> : null}
            </div>
            {item.kind === "visio" ? null : (
              <Link href={`/evaluations#evaluation-${item.id}`} className={eleve.discret}>
                Réviser
              </Link>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
  const tasks = work ? <TaskList tasks={work.tasks} finished={work.finished} now={now} /> : null;
  const lessons = work && (work.next || work.past.length > 0) ? <Lessons next={work.next} past={work.past} /> : null;
  const messages = work ? (
    <div id="messages" className={eleve.ancre}>
      <Messages initial={work.messages} studentId={work.studentId} teacher={work.teacher} />
    </div>
  ) : null;

  if (!classe) {
    return (
      <PageEleve titre="Travail et messages" texte="Devoirs, séances et messagerie avec l'enseignant." scene="classe" saison={saison}>
        <div className={eleve.deux}>
          <div className={eleve.pile}>
            {tasks}
            {lessons}
          </div>
          {messages}
        </div>
      </PageEleve>
    );
  }
  return (
    <PageEleve titre="Ma classe" texte={`${classe}${work?.teacher ? `, avec ${work.teacher.full_name}` : ""}.`} scene="classe" saison={saison}>
      <VisioBlock initial={info?.visios ?? []} />
      <section id="annonces" className={eleve.ancre} aria-labelledby="classe-annonces">
        <h2 id="classe-annonces">Annonces</h2>
        <AnnouncementFeed initial={announcements} />
      </section>
      <div className={eleve.deux}>
        <div className={eleve.pile}>
          {tasks}
          {dated}
          {lessons}
        </div>
        {messages}
      </div>
      <section aria-labelledby="classe-extension">
        <h2 id="classe-extension">Extension de navigateur</h2>
        <ExtensionTokenCard createdAt={tokenDate} />
      </section>
    </PageEleve>
  );
}
