import { Suspense } from "react";
import { AdminPageHead } from "@/components/admin/AdminPageHead";
import { TeacherInbox } from "@/components/admin/TeacherInbox";

/** Messagerie › Messages. */
export default function AdminMessagesPage() {
  return (
    <div className="admin-page">
      <AdminPageHead title="Messages" description="Une conversation par élève. Les messages reçus sont marqués lus à l'ouverture du fil." />
      <Suspense fallback={<p className="admin-muted">Chargement en cours</p>}>
        <TeacherInbox />
      </Suspense>
    </div>
  );
}
