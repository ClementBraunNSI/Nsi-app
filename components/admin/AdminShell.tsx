import type { ReactNode } from "react";
import { AdminCountsProvider, AdminNav, AdminSectionTabs, type AdminNavCounts } from "@/components/admin/AdminNav";
import { AdminClassProvider } from "@/components/admin/AdminClassContext";
import { AdminTopbar } from "@/components/admin/AdminTopbar";

/**
 * Coque de l'admin : barre du haut (classe affichée, recherche, « Créer »), menu à cinq rubriques,
 * onglets de la rubrique en cours, puis la page. Aux couleurs du thème (clair et sombre).
 */
export function AdminShell({
  children,
  base,
  counts,
  classSelection = "",
  classes = [],
  hasPrivate = false,
}: {
  children: ReactNode;
  base?: string;
  counts?: AdminNavCounts;
  classSelection?: string;
  classes?: string[];
  hasPrivate?: boolean;
}) {
  return (
    <AdminClassProvider initial={classSelection} classes={classes} hasPrivate={hasPrivate}>
      <AdminCountsProvider fixed={counts}>
        <div className="admin-shell">
          <AdminTopbar base={base} />
          <div className="admin-shell-inner">
            <aside className="admin-side">
              <AdminNav base={base} />
            </aside>
            <div className="admin-main">
              <AdminSectionTabs base={base} />
              {children}
            </div>
          </div>
        </div>
      </AdminCountsProvider>
    </AdminClassProvider>
  );
}
