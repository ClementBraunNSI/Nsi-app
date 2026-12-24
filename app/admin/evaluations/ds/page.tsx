import { listClasses } from "@/app/actions/evaluations";
import { getDsCorrection, listDsCorrections } from "@/app/actions/dsCorrections";
import { listAssessments } from "@/app/actions/classInfo";
import { listExerciseSheets } from "@/app/actions/getExercises";
import { listMockSubjects } from "@/app/actions/mockSubjects";
import DsCorrectionsAdmin from "@/components/admin/evaluations/DsCorrectionsAdmin";
import { AssessmentsPanel } from "@/components/admin/AssessmentsPanel";
import { AdminHiddenNote, AdminPageHead } from "@/components/admin/AdminPageHead";
import { ADMIN_PRIVATE, touchesAdminClass } from "@/lib/admin-class";
import { readAdminClass } from "@/lib/admin-class-server";

export const dynamic = "force-dynamic";
export const metadata = { title: "Interros et DS", robots: { index: false } };

/**
 * Préparer › Interros et DS : les dates annoncées aux élèves (avec les exercices de révision des 14 jours qui précèdent),
 * puis le sujet et la correction publiés après le DS. Les deux listes suivent la classe de la barre du haut.
 */
export default async function AdminDsCorrectionsPage({ searchParams }: { searchParams: Promise<{ nouveau?: string; modifier?: string }> }) {
  const { nouveau, modifier } = await searchParams;
  const [items, classes, { selection }, editing, assessments, sheets, mock] = await Promise.all([
    listDsCorrections(),
    listClasses(),
    readAdminClass(),
    modifier ? getDsCorrection(modifier) : Promise.resolve(null),
    listAssessments(),
    listExerciseSheets(),
    listMockSubjects(),
  ]);
  const shown = items.filter((item) => touchesAdminClass(selection, item.classes));
  const dates = assessments.filter((item) => touchesAdminClass(selection, item.classes ?? []));
  const defaultClass = selection && selection !== ADMIN_PRIVATE ? selection : "";
  return (
    <div className="admin-page">
      <AdminPageHead
        title="Interros et DS"
        description="Les dates annoncées aux élèves, puis le sujet et la correction publiés après le DS."
      />
      <section id="dates" className="admin-section admin-anchor">
        <h2>Dates annoncées</h2>
        <p>
          Les élèves des classes choisies voient la date sur la page Ma classe et dans l&apos;extension. Dans les 14 jours qui précèdent, leur espace
          propose des exercices à refaire, pris dans les fiches des chapitres annoncés. Les sujets blancs associés à une date sont lisibles tout de suite ;
          leur correction s&apos;ouvre séparément.
        </p>
        <AssessmentsPanel assessments={dates} classes={classes} sheets={sheets} defaultClass={defaultClass} mock={mock} allAssessments={assessments} />
        <AdminHiddenNote count={assessments.length - dates.length} what="autre date" />
      </section>
      <section id="corrections" className="admin-section admin-anchor">
        <h2>Sujets et corrections</h2>
        <p>
          Sujet et correction d&apos;un DS, en Markdown, rendus visibles aux élèves des classes choisies à partir de la date indiquée. Avant cette date,
          rien n&apos;est lisible côté élève, pas même le titre.
        </p>
        <DsCorrectionsAdmin
          key={editing?.id ?? (nouveau === "1" ? "nouveau" : "liste")}
          items={shown}
          hiddenCount={items.length - shown.length}
          classes={classes}
          editing={editing}
          startCreating={nouveau === "1"}
          defaultClass={defaultClass}
        />
      </section>
    </div>
  );
}
