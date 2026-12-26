"use client";

import { createContext, useContext, useEffect, useState, type ComponentType, type ReactNode } from "react";
import Link from "@/components/Lien";
import { usePathname } from "next/navigation";
import { CalendarDays, MessageSquare, PenLine, Radio, Users } from "lucide-react";
import { getAdminNavCounts } from "@/app/actions/adminToday";
import { ADMIN_MORE, ADMIN_SECTIONS, adminPlaceOf, sectionCountKeys, type AdminCountKey, type AdminSectionId } from "@/lib/admin-nav";
import { isAbortError } from "@/lib/is-abort-error";

export type AdminNavCounts = Record<AdminCountKey, number> & { live: boolean };

const NO_COUNTS: AdminNavCounts = { grades: 0, corrections: 0, messages: 0, bugs: 0, live: false };

type Icon = ComponentType<{ size?: number; "aria-hidden"?: boolean }>;
const ICONS: Record<AdminSectionId, Icon> = { eleves: Users, direct: Radio, corriger: PenLine, preparer: CalendarDays, messagerie: MessageSquare };

const CountsContext = createContext<AdminNavCounts>(NO_COUNTS);

/**
 * Pastilles du menu et des onglets, relues à chaque changement de page : une note validée ou un fil ouvert
 * fait baisser le compte. `fixed` évite l'appel serveur (aperçus).
 */
export function AdminCountsProvider({ fixed, children }: { fixed?: AdminNavCounts; children: ReactNode }) {
  const path = usePathname();
  const [counts, setCounts] = useState<AdminNavCounts>(fixed ?? NO_COUNTS);

  useEffect(() => {
    if (fixed) return;
    let alive = true;
    getAdminNavCounts()
      .then((next) => {
        if (alive) setCounts(next);
      })
      .catch((error) => {
        if (!isAbortError(error)) console.error(error);
      });
    return () => {
      alive = false;
    };
  }, [path, fixed]);

  return <CountsContext.Provider value={counts}>{children}</CountsContext.Provider>;
}

const shown = (count: number) => (count > 99 ? "99+" : count);

/**
 * Menu de l'admin : cinq rubriques, puis « Plus » replié pour les pages rares. Colonne à gauche sur grand écran,
 * ligne qui défile en haut sur tablette et téléphone. `base` permet de rejouer le menu ailleurs que sous /admin.
 */
export function AdminNav({ base = "/admin" }: { base?: string }) {
  const path = usePathname();
  const counts = useContext(CountsContext);
  const place = adminPlaceOf(path, base);
  const [moreOpen, setMoreOpen] = useState(Boolean(place?.more));

  // Arrivée sur une page de « Plus » (recherche, lien) : le groupe s'ouvre pour montrer où l'on est.
  useEffect(() => {
    if (place?.more) setMoreOpen(true);
  }, [place?.more]);

  const moreCount = ADMIN_MORE.reduce((sum, tab) => sum + (tab.count ? counts[tab.count] : 0), 0);

  return (
    <nav className="admin-nav" aria-label="Administration">
      {ADMIN_SECTIONS.map((section) => {
        const active = place?.section?.id === section.id;
        const Icon = ICONS[section.id];
        const count = sectionCountKeys(section).reduce((sum, key) => sum + counts[key], 0);
        return (
          <Link
            key={section.id}
            href={`${base}${section.tabs[0].path}`}
            className={`admin-nav-link${active ? " is-active" : ""}`}
            aria-current={active ? "page" : undefined}
          >
            <Icon size={18} aria-hidden />
            <span className="admin-nav-text">
              {section.label}
              <small>{section.hint}</small>
            </span>
            {section.live && counts.live ? <i className="admin-nav-live" title="Une évaluation est ouverte" aria-label="Une évaluation est ouverte" /> : null}
            {count > 0 ? (
              <i className="admin-nav-count" aria-label={`${count} en attente`}>
                {shown(count)}
              </i>
            ) : null}
          </Link>
        );
      })}

      <details className="admin-nav-more" open={moreOpen} onToggle={(event) => setMoreOpen(event.currentTarget.open)}>
        <summary>
          Plus
          {moreCount > 0 && !moreOpen ? <i className="admin-nav-mini">{shown(moreCount)}</i> : null}
        </summary>
        <ul>
          {ADMIN_MORE.map((tab) => {
            const active = place?.more === true && place.tab.path === tab.path;
            const value = tab.count ? counts[tab.count] : 0;
            return (
              <li key={tab.path}>
                <Link
                  href={`${base}${tab.path}`}
                  className={active ? "is-active" : ""}
                  aria-current={active ? "page" : undefined}
                  onClick={() => {
                    // Sur téléphone, « Plus » est un menu flottant : il se referme au choix d'une page.
                    if (window.matchMedia("(max-width: 1023px)").matches) setMoreOpen(false);
                  }}
                >
                  {tab.label}
                  {value > 0 ? <i className="admin-nav-mini">{shown(value)}</i> : null}
                </Link>
              </li>
            );
          })}
        </ul>
      </details>
    </nav>
  );
}

/** Onglets de la rubrique en cours, au-dessus de chaque page. Rien pour une rubrique d'une seule page ni pour « Plus ». */
export function AdminSectionTabs({ base = "/admin" }: { base?: string }) {
  const path = usePathname();
  const counts = useContext(CountsContext);
  const place = adminPlaceOf(path, base);
  const section = place?.section;
  if (!place || !section || section.tabs.length < 2) return null;

  return (
    <nav className="admin-tabs admin-section-tabs" aria-label={`Rubrique ${section.label}`}>
      {section.tabs.map((tab) => {
        const on = place.tab.path === tab.path;
        const value = tab.count ? counts[tab.count] : 0;
        return (
          <Link key={tab.path} href={`${base}${tab.path}`} className={on ? "is-on" : ""} aria-current={on && !place.detail ? "page" : undefined}>
            {tab.label}
            {value > 0 ? <i className="admin-tab-count">{shown(value)}</i> : null}
          </Link>
        );
      })}
    </nav>
  );
}
