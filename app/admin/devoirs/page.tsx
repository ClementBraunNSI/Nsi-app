import { ClassHomeworkPanel } from "@/components/admin/ClassHomeworkPanel";
import { PrivateHomeworkPanel } from "@/components/admin/PrivateHomeworkPanel";
import { AdminPageHead } from "@/components/admin/AdminPageHead";
import { LegacyDevoirsAnchor } from "@/components/admin/LegacyAnchor";
import { ADMIN_PRIVATE } from "@/lib/admin-class";
import { readAdminClass } from "@/lib/admin-class-server";

export const dynamic = "force-dynamic";

/**
 * Préparer › Devoirs : devoirs de classe et devoirs particuliers. Les dates d'interros et de DS sont dans
 * « Interros et DS », la visio dans la messagerie. Une classe choisie en haut ne montre que ses devoirs de classe,
 * « Particuliers » que les devoirs particuliers.
 */
export default async function AdminClassHomeworkPage() {
  const { selection, hasPrivate } = await readAdminClass();
  const showClass = selection !== ADMIN_PRIVATE;
  const showPrivate = (!selection && hasPrivate) || selection === ADMIN_PRIVATE;
  return (
    <div className="admin-page">
      <LegacyDevoirsAnchor />
      <AdminPageHead
        title="Devoirs"
        description="Un devoir de classe va à tous les élèves qui ont cette classe ; un devoir particulier va à un seul élève. Une semaine après sa date limite, un devoir est supprimé automatiquement ; sans date limite, il reste jusqu'à sa suppression."
      />
      {showClass && showPrivate ? (
        <nav className="admin-jump" aria-label="Sections de la page">
          <a href="#devoirs-classe">Devoirs de classe</a>
          <a href="#devoirs-particuliers">Devoirs particuliers</a>
        </nav>
      ) : null}
      {showClass ? (
        <section id="devoirs-classe" className="admin-section">
          <h2>Devoirs de classe</h2>
          <ClassHomeworkPanel />
        </section>
      ) : null}
      {showPrivate ? (
        <section id="devoirs-particuliers" className="admin-section">
          <h2>Devoirs particuliers</h2>
          <PrivateHomeworkPanel />
        </section>
      ) : null}
    </div>
  );
}
