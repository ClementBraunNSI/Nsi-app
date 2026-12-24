import Link from "next/link";
import type { ComponentProps } from "react";
import { ArrowLeft, CalendarClock, Megaphone, Puzzle } from "lucide-react";
import { Lessons } from "@/components/espace/Lessons";
import { Messages } from "@/components/espace/Messages";
import { TaskList } from "@/components/espace/TaskList";
import espace from "@/components/espace/Espace.module.css";
import type { MyAnnouncements } from "@/app/actions/announcements";
import { PageHeader } from "@/components/ui";
import { AnnouncementFeed } from "@/components/announcements/AnnouncementFeed";
import { ExtensionTokenCard } from "@/components/class-info/ExtensionTokenCard";
import { VisioBlock } from "@/components/class-info/VisioBlock";
import { ASSESSMENT_LABELS, formatAssessmentDate, type ClassInfo } from "@/lib/class-info";
import { formatTimeRange } from "@/lib/visio";

/** Page « Ma classe » : visio, devoirs, interros et DS, annonces, jeton de l'extension. */
export function MyClassView({
  info,
  announcements,
  tokenDate,
  work,
  now,
}: {
  info: ClassInfo | null;
  announcements: MyAnnouncements;
  tokenDate: string | null;
  /** Devoirs, séances et messagerie ; ils existent aussi sans classe (cours particuliers). */
  work: (Omit<ComponentProps<typeof TaskList>, "now"> & ComponentProps<typeof Lessons> & { messages: ComponentProps<typeof Messages>["initial"] } & Omit<ComponentProps<typeof Messages>, "initial">) | null;
  now: string;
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

  return (
    <div className={`${espace.page} mx-auto max-w-4xl space-y-8 px-4 sm:px-6`}>
      <Link href="/espace" className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--muted)] hover:text-[var(--accent)]">
        <ArrowLeft size={16} aria-hidden /> Retour à l&apos;espace élève
      </Link>
      <PageHeader
        eyebrow="Espace élève"
        title={classe ? `Ma classe : ${classe}` : "Travail et messages"}
        description={classe ? "Annonces, devoirs, dates, visio et messagerie avec l'enseignant." : "Devoirs, séances et messagerie avec l'enseignant."}
      />

      {work ? (
        <div className="grid gap-4 md:grid-cols-2">
          <div className="classe-block">
            <TaskList tasks={work.tasks} finished={work.finished} now={now} />
          </div>
          {work.next || work.past.length > 0 ? (
            <div className="classe-block">
              <Lessons next={work.next} past={work.past} />
            </div>
          ) : null}
        </div>
      ) : null}

      {classe ? (
        <>
          <VisioBlock initial={info?.visios ?? []} />

            <section className="classe-block" aria-labelledby="classe-dates">
              <h2 id="classe-dates">
                <CalendarClock size={18} aria-hidden /> Prochaines dates
              </h2>
              {dates.length === 0 ? (
                <p className="classe-empty">Aucune date annoncée.</p>
              ) : (
                <ul>
                  {dates.map((item) => (
                    <li key={item.id}>
                      <b>
                        <span className={`classe-kind is-${item.kind}`}>{item.label}</span>
                        {item.title}
                      </b>
                      <small>{item.when}</small>
                      {item.detail ? <p>{item.detail}</p> : null}
                    </li>
                  ))}
                </ul>
              )}
            </section>

          <section className="space-y-3" id="annonces" aria-labelledby="classe-annonces">
            <h2 id="classe-annonces" className="classe-heading">
              <Megaphone size={18} aria-hidden /> Annonces
            </h2>
            <AnnouncementFeed initial={announcements} />
          </section>

          <section className="space-y-3" aria-labelledby="classe-extension">
            <h2 id="classe-extension" className="classe-heading">
              <Puzzle size={18} aria-hidden /> Extension de navigateur
            </h2>
            <ExtensionTokenCard createdAt={tokenDate} />
          </section>
        </>
      ) : null}

      {work ? (
        <div id="messages">
          <Messages initial={work.messages} studentId={work.studentId} teacher={work.teacher} />
        </div>
      ) : null}
    </div>
  );
}
