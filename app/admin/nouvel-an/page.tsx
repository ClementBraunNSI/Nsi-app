import Link from "next/link";
import { AdminHiddenNote, AdminPageHead } from "@/components/admin/AdminPageHead";
import { inAdminClass } from "@/lib/admin-class";
import { readAdminClass } from "@/lib/admin-class-server";
import { getNyaocEditorDays, getNyaocProgress } from "@/app/actions/nyaoc";
import NyaocDayEditor from "@/components/nyaoc/NyaocDayEditor";
import NyaocImport from "@/components/nyaoc/NyaocImport";
import { NYAOC_DAYS, NYAOC_LABELS, NYAOC_NIVEAUX } from "@/lib/nyaoc";

export const dynamic = "force-dynamic";
export const maxDuration = 60;
export const metadata = { title: "New Year Advent of Code" };

export default async function AdminNyaocPage() {
  const [{ edition, students: everyone }, editorDays, { selection }] = await Promise.all([getNyaocProgress(), getNyaocEditorDays(), readAdminClass()]);
  // Le tableau d'avancement suit la classe de la barre du haut.
  const students = everyone.filter((student) => inAdminClass(selection, student));
  const days = Array.from({ length: NYAOC_DAYS }, (_, index) => index + 1);

  return (
    <div className="admin-page">
      <AdminPageHead
        title="New Year Advent of Code"
        description="Un problème par jour du 1er au 31 décembre, ouvert à 7 h, en version Première ou Terminale au choix de l'élève. Énoncés, tests, générateur et corrections restent en base ; à chaque vérification, les fonctions de l'élève sont testées sur les exemples puis sur ses données personnelles."
      />

      <section className="mt-6 grid gap-4 rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)] p-6">
        <h2 className="text-lg font-semibold text-[var(--fg)]">Édition</h2>
        {edition ? (
          <p className="text-sm text-[var(--muted)]">
            {edition.title} ({edition.year}) : {edition.days.premiere} énoncés en Première, {edition.days.terminale} en Terminale. Mise à jour
            le {new Date(edition.updatedAt).toLocaleString("fr-FR", { timeZone: "Europe/Paris" })}.{" "}
            <Link href="/nouvel-an" className="font-semibold text-[var(--accent)]">
              Voir la page élève
            </Link>{" "}
            (tous les jours visibles, données de la graine 2027, rien n&apos;est enregistré).
          </p>
        ) : (
          <p className="text-sm text-[var(--muted)]">Aucune édition pour cette année.</p>
        )}
        <NyaocImport />
        <p className="text-xs text-[var(--subtle)]">
          Un nouvel import remplace les énoncés et le générateur. Les données déjà distribuées aux élèves, leurs réponses attendues
          et les jours validés restent ceux de l&apos;import précédent. Les jours arrivent par vagues : chaque fichier doit reprendre
          tous les jours déjà publiés, sinon l&apos;import est refusé dès qu&apos;un élève a commencé l&apos;un des jours manquants.
        </p>
      </section>

      {edition ? (
        <section className="mt-6 grid gap-4 rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)] p-6">
          <h2 className="text-lg font-semibold text-[var(--fg)]">Ajouter un jour</h2>
          <NyaocDayEditor days={editorDays} />
        </section>
      ) : null}

      <section className="mt-6 rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)] p-6">
        <h2 className="mb-4 text-lg font-semibold text-[var(--fg)]">Avancement des élèves</h2>
        {students.length === 0 ? (
          <p className="text-sm text-[var(--muted)]">
            {everyone.length ? "Aucun élève de cette classe n'a encore demandé ses données." : "Aucun élève n'a encore demandé ses données."}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-xs">
              <thead>
                <tr className="text-left text-[var(--muted)]">
                  <th className="py-2 pr-3">Élève</th>
                  <th className="py-2 pr-3">Classe</th>
                  <th className="py-2 pr-3">Version</th>
                  {days.map((day) => (
                    <th key={day} className="px-0.5 py-2 text-center font-medium">
                      {day}
                    </th>
                  ))}
                  <th className="py-2 pl-3">Étoiles</th>
                </tr>
              </thead>
              <tbody>
                {students.flatMap((student) =>
                  NYAOC_NIVEAUX.filter((niveau) => student.solved[niveau].length > 0 || niveau === "premiere").map((niveau) => (
                    <tr key={`${student.id}-${niveau}`} className="border-t border-[var(--border)]">
                      <td className="py-1.5 pr-3 font-medium text-[var(--fg)]">{student.name}</td>
                      <td className="py-1.5 pr-3 text-[var(--muted)]">{student.classe ?? "-"}</td>
                      <td className="py-1.5 pr-3 text-[var(--muted)]">{NYAOC_LABELS[niveau]}</td>
                      {days.map((day) => (
                        <td key={day} className="px-0.5 py-1.5 text-center text-[var(--accent)]">
                          {student.solved[niveau].includes(day) ? "★" : ""}
                        </td>
                      ))}
                      <td className="py-1.5 pl-3 font-semibold text-[var(--fg)]">{student.solved[niveau].length}</td>
                    </tr>
                  )),
                )}
              </tbody>
            </table>
          </div>
        )}
        <AdminHiddenNote count={everyone.length - students.length} what="autre élève" />
      </section>
    </div>
  );
}
