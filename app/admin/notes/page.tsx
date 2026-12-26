import Link from "@/components/Lien";
import { listCopies, listCopyDates } from "@/app/actions/copies";
import { listDsCorrections } from "@/app/actions/dsCorrections";
import { AdminHiddenNote, AdminPageHead } from "@/components/admin/AdminPageHead";
import CopiesBoard from "@/components/admin/copies/CopiesBoard";
import styles from "@/components/admin/copies/Copies.module.css";
import { touchesAdminClass } from "@/lib/admin-class";
import { readAdminClass } from "@/lib/admin-class-server";
import { ASSESSMENT_LABELS } from "@/lib/class-info";

export const dynamic = "force-dynamic";
export const metadata = { title: "Notes et copies papier", robots: { index: false } };

const dayLabel = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", timeZone: "UTC" });
const plural = (count: number, one: string) => `${count} ${one}${count > 1 ? "s" : ""}`;

/** À corriger › Notes et copies papier : une date à gauche, les élèves de ses classes à droite. */
export default async function AdminNotesPage({ searchParams }: { searchParams: Promise<{ date?: string }> }) {
  const [{ date }, all, { selection }, corrections] = await Promise.all([searchParams, listCopyDates(), readAdminClass(), listDsCorrections()]);
  const head = (
    <AdminPageHead
      title="Notes et copies papier"
      description="Interros et DS rendus sur papier : la note, un commentaire et la copie scannée. Chaque élève ne voit que les siens, une fois les notes publiées."
    />
  );
  if (all === null) {
    return (
      <div className="admin-page">
        {head}
        <p className="admin-muted">Les tables des notes ne sont pas encore créées dans la base (migration 20261224_notes_copies.sql).</p>
      </div>
    );
  }
  const dates = all.filter((item) => touchesAdminClass(selection, item.classes));
  const chosen = dates.find((item) => item.id === date) ?? dates[0] ?? null;
  const rows = chosen ? await listCopies(chosen.id, chosen.classes) : [];

  return (
    <div className="admin-page">
      {head}
      {dates.length === 0 ? (
        <p className="admin-muted">
          Aucune interro ni DS passé pour cette classe. Une date s&apos;ajoute dans <Link href="/admin/evaluations/ds#dates">Interros et DS</Link>.
        </p>
      ) : (
        <div className={styles.page}>
          <nav className={styles.dates} aria-label="Interros et DS passés">
            {dates.map((item) => (
              <Link key={item.id} href={`/admin/notes?date=${item.id}`} aria-current={item.id === chosen?.id ? "true" : undefined}>
                <b>
                  {ASSESSMENT_LABELS[item.kind]}
                  {item.title ? ` : ${item.title}` : ""}
                </b>
                <small>
                  {dayLabel.format(new Date(`${item.day}T00:00:00Z`))}, {item.classes.join(", ")}
                </small>
                <small>
                  {plural(item.graded, "note")}, {plural(item.files, "copie")}
                  {item.published ? <em>Publié</em> : null}
                </small>
              </Link>
            ))}
            <AdminHiddenNote count={all.length - dates.length} what="autre date" />
          </nav>
          {chosen ? (
            <CopiesBoard
              key={chosen.id}
              date={chosen}
              rows={rows}
              corrections={corrections.filter((item) => item.classes.some((classe) => chosen.classes.includes(classe))).map(({ id, title }) => ({ id, title }))}
            />
          ) : null}
        </div>
      )}
    </div>
  );
}
