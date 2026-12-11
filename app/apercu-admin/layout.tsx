// APERÇU TEMPORAIRE (refonte du panneau admin) : à supprimer après vérification. Données fictives, dev seulement.
import { notFound } from "next/navigation";
import { cookies } from "next/headers";
import { AdminShell } from "@/components/admin/AdminShell";
import { ADMIN_CLASS_COOKIE, cleanAdminClass } from "@/lib/admin-class";

export default async function ApercuAdminLayout({ children }: { children: React.ReactNode }) {
  if (process.env.NODE_ENV !== "development") notFound();
  const store = await cookies();
  const classes = ["1NSI1", "1NSI2", "TNSI"];
  return (
    <AdminShell
      base="/apercu-admin"
      counts={{ grades: 53, corrections: 8, messages: 2, bugs: 3, live: true }}
      classSelection={cleanAdminClass(store.get(ADMIN_CLASS_COOKIE)?.value, classes, true)}
      classes={classes}
      hasPrivate
    >
      {children}
    </AdminShell>
  );
}
