import { listVisios } from "@/app/actions/visio";
import { listClasses } from "@/app/actions/evaluations";
import { VisioPanel } from "@/components/admin/VisioPanel";
import { AdminHiddenNote, AdminPageHead } from "@/components/admin/AdminPageHead";
import { ADMIN_PRIVATE, touchesAdminClass } from "@/lib/admin-class";
import { readAdminClass } from "@/lib/admin-class-server";

export const dynamic = "force-dynamic";

/** Messagerie › Visio : le lien de classe virtuelle de chaque classe, son ouverture et ses séances. */
export default async function AdminVisioPage() {
  const [visios, classes, { selection }] = await Promise.all([listVisios(), listClasses(), readAdminClass()]);
  const shown = visios.filter((item) => touchesAdminClass(selection, item.classes));
  return (
    <div className="admin-page">
      <AdminPageHead
        title="Visio"
        description="Lien invité vers une classe virtuelle de l'Éducation nationale. Seuls les élèves connectés de la classe voient le bouton, quand la visio est ouverte ou dans les 15 minutes qui précèdent une séance planifiée."
      />
      <VisioPanel visios={shown} classes={classes} defaultClass={selection && selection !== ADMIN_PRIVATE ? selection : ""} />
      <AdminHiddenNote count={visios.length - shown.length} what="autre visio" />
    </div>
  );
}
