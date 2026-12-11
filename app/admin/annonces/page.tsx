import { listAnnouncements } from "@/app/actions/announcements";
import { listClasses } from "@/app/actions/evaluations";
import AnnouncementsAdmin from "@/components/admin/announcements/AnnouncementsAdmin";
import { AdminPageHead } from "@/components/admin/AdminPageHead";

export const dynamic = "force-dynamic";

/** Messagerie › Annonces. */
export default async function AdminAnnouncementsPage() {
  const [announcements, classes] = await Promise.all([listAnnouncements(), listClasses()]);
  return (
    <div className="admin-page">
      <AdminPageHead
        title="Annonces"
        description="Une annonce est lue par les seuls élèves des classes choisies, sur la page Ma classe de leur espace. Les élèves ne peuvent pas y répondre."
      />
      <div id="nouvelle" className="admin-anchor">
        <AnnouncementsAdmin announcements={announcements} classes={classes} />
      </div>
    </div>
  );
}
