"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";
import { FoxHead } from "@/components/ui/FoxHead";
import { AppWindow, BookOpen, CalendarDays, ClipboardCheck, Eye, House, Info, LayoutDashboard, LogIn, LogOut, Megaphone, Menu, X } from "lucide-react";
import AccessibilityMenu from "./AccessibilityMenu";
import MobileMenu, { type MenuLink } from "./MobileMenu";
import { useFoxEasterEgg } from "./FoxEasterEggProvider";
import { firstNameOf } from "@/lib/first-name";
import { usePendingChallenge, usePendingEvaluations, useUnreadAnnouncements } from "./usePendingEvaluations";

type Props = {
  pathname: string;
  user: any;
  role: string | null;
  fullName: string | null;
  classe: string | null;
  signOut: () => Promise<void>;
  dyslexicMode: boolean;
  darkMode: boolean;
  highContrastMode: boolean;
  toggleClass: (className: string, key: string, value: boolean, setter: (value: boolean) => void) => void;
  setDyslexicMode: (value: boolean) => void;
  setDarkMode: (value: boolean) => void;
  setHighContrastMode: (value: boolean) => void;
};

const NAV: MenuLink[] = [
  { href: "/", label: "Accueil", icon: House, match: (path: string) => path === "/" },
  { href: "/applications", label: "Applications", icon: AppWindow, match: (path: string) => path === "/applications" },
  { href: "/a-propos", label: "À propos", icon: Info, match: (path: string) => path === "/a-propos" },
];

/** Pages qui commencent par un paysage : la barre se pose dessus, sans voile. */
const LANDSCAPES = new Set(["/", "/applications", "/a-propos", "/connexion", "/espace"]);
/** Parmi elles, celles où la barre est posée sur un décor sombre : le nom du site et les outils y passent en clair. */
const DARK_LANDSCAPES = new Set(["/connexion"]);

export default function SiteHeader({
  pathname,
  user,
  role,
  fullName,
  classe,
  signOut,
  dyslexicMode,
  darkMode,
  highContrastMode,
  toggleClass,
  setDyslexicMode,
  setDarkMode,
  setHighContrastMode,
}: Props) {
  const [showA11yMenu, setShowA11yMenu] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const clickResetRef = useRef<number | null>(null);
  const logoClickCountRef = useRef(0);
  const { unlockFox } = useFoxEasterEgg();
  const firstName = firstNameOf(fullName);
  const elevated = role === "admin" || role === "enseignant";
  const spaceHref = elevated ? "/admin" : "/espace";
  const spaceLabel = elevated ? "Administration" : "Mon espace";
  // Élève de classe : évaluations à faire ; enseignant : copies verrouillées qui attendent un déblocage.
  const showEvaluations = Boolean(user) && (elevated || Boolean(classe));
  const pendingEvaluations = usePendingEvaluations(showEvaluations, pathname);
  // Défi du lundi : élève de classe, pastille tant que le défi ouvert n'est pas réussi.
  const showChallenge = Boolean(user) && !elevated && Boolean(classe);
  const pendingChallenge = usePendingChallenge(showChallenge, pathname);
  // Ma classe : même public que le défi, pastille tant qu'une annonce de la classe n'a pas été lue.
  const unreadAnnouncements = useUnreadAnnouncements(showChallenge, pathname);
  const links: MenuLink[] = showEvaluations
    ? [
        ...NAV,
        {
          href: elevated ? "/admin/evaluations" : "/evaluations",
          label: "Évaluations",
          icon: ClipboardCheck,
          match: (path: string) => path.startsWith("/evaluations") || path.startsWith("/admin/evaluations"),
          badge: pendingEvaluations,
          badgeLabel: elevated
            ? `${pendingEvaluations} copie${pendingEvaluations > 1 ? "s" : ""} verrouillée${pendingEvaluations > 1 ? "s" : ""}`
            : `${pendingEvaluations} évaluation${pendingEvaluations > 1 ? "s" : ""} à faire`,
        },
        ...(showChallenge
          ? [{
              href: "/defi",
              label: "Défi",
              icon: CalendarDays,
              match: (path: string) => path.startsWith("/defi"),
              badge: pendingChallenge,
              badgeLabel: "Défi de la semaine à réussir",
            },
            {
              href: "/espace/classe",
              label: "Ma classe",
              icon: Megaphone,
              match: (path: string) => path.startsWith("/espace/classe"),
              badge: unreadAnnouncements,
              badgeLabel: `${unreadAnnouncements} annonce${unreadAnnouncements > 1 ? "s" : ""} non lue${unreadAnnouncements > 1 ? "s" : ""}`,
            }]
          : []),
      ]
    : NAV;
  const accessibility = {
    dyslexicMode,
    darkMode,
    highContrastMode,
    onToggle: toggleClass,
    setDyslexicMode,
    setDarkMode,
    setHighContrastMode,
  };

  // Pages à paysage : rien derrière la barre tant qu'elle est sur le paysage, un fond plein dès que la page défile.
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [pathname]);

  const closeMenu = useCallback(() => {
    setMenuOpen(false);
    menuButtonRef.current?.focus();
  }, []);

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  // L'îlot : une pastille orange glisse sous la page active, une plus discrète suit le survol.
  const islandRef = useRef<HTMLDivElement>(null);
  const [activePill, setActivePill] = useState<Pill | null>(null);
  const [hoverPill, setHoverPill] = useState<Pill | null>(null);
  const linkKey = links.map((item) => `${item.href}:${item.badge ?? ""}`).join("|");
  useLayoutEffect(() => {
    const island = islandRef.current;
    if (!island) return;
    const measure = () => setActivePill(pillOf(island.querySelector<HTMLElement>('[aria-current="page"]')));
    measure();
    // Îlot trop étroit (tablette, élève avec tous ses liens) : il défile jusqu'à la page active.
    const active = island.querySelector<HTMLElement>('[aria-current="page"]');
    if (active && island.scrollWidth > island.clientWidth) {
      island.scrollLeft = active.offsetLeft - (island.clientWidth - active.offsetWidth) / 2;
    }
    const observer = new ResizeObserver(measure);
    observer.observe(island);
    return () => observer.disconnect();
  }, [pathname, linkKey]);

  // Le dock du téléphone : quatre raccourcis et, au centre, le renard qui reprend là où on s'était arrêté.
  const dockCenter: MenuLink = !user
    ? { href: "/academie", label: "Commencer", icon: House, match: (path: string) => path.startsWith("/academie") }
    : { href: spaceHref, label: elevated ? "Admin" : "Mes notes", icon: House, match: (path: string) => path.startsWith(spaceHref) };
  const linkTo = (href: string) => links.find((item) => item.href === href);
  const apps = { ...NAV[1], label: "Applis" };
  const dockSide: MenuLink[] = !user
    ? [apps, { href: "/connexion", label: "Connexion", icon: LogIn, match: (path: string) => path === "/connexion" }]
    : showChallenge
      ? [linkTo("/defi")!, { ...linkTo("/evaluations")!, label: "Évals" }]
      : elevated
        ? [{ ...linkTo("/admin/evaluations")!, label: "Évals" }, apps]
        : [apps, NAV[2]];
  const dockLinks: MenuLink[] = [
    NAV[0],
    // Le catalogue des cours est l'accueil : le lien descend directement au choix du niveau.
    { href: "/#niveaux", label: "Cours", icon: BookOpen, match: (path: string) => path.startsWith("/cours/") || path.startsWith("/niveaux") },
    ...dockSide,
  ];

  const avatar = (
    <Link
      href={spaceHref}
      title={spaceLabel}
      className={`flex items-center gap-2 rounded-xl border py-1.5 pl-1.5 pr-2 md:pr-3 transition-colors hover:bg-[var(--surface-2)] ${pathname.startsWith("/espace") || pathname.startsWith("/admin") ? "border-[var(--accent)] text-[var(--fg)]" : "border-[var(--border)] text-[var(--fg)]"}`}
    >
      {firstName ? (
        <span aria-hidden="true" className="grid h-7 w-7 place-items-center rounded-full bg-[var(--accent)] text-xs font-bold text-[var(--accent-fg)]">
          {firstName.charAt(0).toUpperCase()}
        </span>
      ) : (
        <LayoutDashboard size={18} className="m-1" />
      )}
      <span className="hidden md:inline text-sm font-semibold">{firstName ?? "Espace"}</span>
      <span className="sr-only md:hidden">{spaceLabel}</span>
    </Link>
  );

  return (
    <>
    <header className="site-header print:hidden" data-paysage={LANDSCAPES.has(pathname) ? (scrolled ? "passe" : "dessous") : undefined} data-sombre={DARK_LANDSCAPES.has(pathname) || undefined}>
      <nav className="site-header-inner" aria-label="Navigation principale">
        <Link
          href="/"
          className="site-brand"
          onClick={() => {
            logoClickCountRef.current += 1;
            if (clickResetRef.current) window.clearTimeout(clickResetRef.current);
            clickResetRef.current = window.setTimeout(() => {
              logoClickCountRef.current = 0;
            }, 1600);
            if (logoClickCountRef.current >= 5) {
              logoClickCountRef.current = 0;
              unlockFox("logo");
            }
          }}
        >
          <span className="site-head" aria-hidden="true">
            <FoxHead size="100%" />
          </span>
          <span className="site-brand-name">
            La tanière <span className="text-[var(--accent)]">du Code</span>
            <small>par Clément BRAUN</small>
          </span>
        </Link>

        <div className="site-island-wrap">
          <div ref={islandRef} className="site-island hide-scrollbar" onMouseLeave={() => setHoverPill(null)}>
            <span className="site-island-hover" style={pillStyle(hoverPill)} aria-hidden="true" />
            <span className="site-island-active" style={pillStyle(activePill)} aria-hidden="true" />
            {links.map(({ href, label, icon: Icon, match, badge, badgeLabel }) => (
              <Link
                key={href}
                href={href}
                aria-current={match(pathname) ? "page" : undefined}
                className="site-nav-link"
                onMouseEnter={(event) => setHoverPill(pillOf(event.currentTarget))}
              >
                <Icon size={16} aria-hidden className="site-nav-icon" />
                {label}
                {badge ? <span className="nav-badge" aria-label={badgeLabel}>{badge}</span> : null}
              </Link>
            ))}
          </div>
        </div>

        <div className="site-tools">
          <button
            onClick={() => setShowA11yMenu(!showA11yMenu)}
            className={`p-2.5 rounded-xl transition-colors ${showA11yMenu ? "bg-[var(--accent-soft)] text-[var(--accent)]" : "text-[var(--muted)] hover:bg-[var(--surface-2)]"}`}
            title="Accessibilité"
          >
            <Eye size={20} />
          </button>

          {showA11yMenu && <AccessibilityMenu onClose={() => setShowA11yMenu(false)} {...accessibility} />}

          {user ? (
            <>
              {avatar}
              <button onClick={signOut} title="Déconnexion" className="flex items-center p-2.5 text-[var(--muted)] hover:text-red-600 hover:bg-[var(--surface-2)] rounded-xl transition-colors cursor-pointer relative z-[110]">
                <LogOut size={18} aria-hidden />
                <span className="sr-only">Déconnexion</span>
              </button>
            </>
          ) : (
            <Link href="/connexion" className="px-5 py-2.5 bg-[var(--accent)] text-[var(--accent-fg)] rounded-[14px] font-semibold text-sm hover:brightness-105 transition-[filter]">
              Connexion
            </Link>
          )}
        </div>

        <div className="site-header-mobile">
          {user ? avatar : null}
          <button
            ref={menuButtonRef}
            type="button"
            className="site-menu-button"
            aria-expanded={menuOpen}
            aria-controls="menu-mobile"
            aria-label={menuOpen ? "Fermer le menu" : "Ouvrir le menu"}
            onClick={() => setMenuOpen((open) => !open)}
          >
            {menuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </nav>

      <MobileMenu
        open={menuOpen}
        onClose={closeMenu}
        pathname={pathname}
        links={links}
        signedIn={Boolean(user)}
        spaceHref={spaceHref}
        spaceLabel={spaceLabel}
        signOut={signOut}
        {...accessibility}
      />
    </header>

    <nav className="site-dock print:hidden" aria-label="Raccourcis">
      {dockLinks.slice(0, 2).map((item) => (
        <DockLink key={item.href} item={item} pathname={pathname} />
      ))}
      <Link
        href={dockCenter.href}
        className="site-dock-fox"
        aria-current={dockCenter.match(pathname) ? "page" : undefined}
      >
        <span className="site-dock-bubble" aria-hidden="true">
          <FoxHead size="100%" />
        </span>
        {dockCenter.label}
      </Link>
      {dockLinks.slice(2).map((item) => (
        <DockLink key={item.href} item={item} pathname={pathname} />
      ))}
    </nav>
    </>
  );
}

type Pill = { left: number; width: number };

const pillOf = (element: HTMLElement | null): Pill | null =>
  element ? { left: element.offsetLeft, width: element.offsetWidth } : null;

const pillStyle = (pill: Pill | null) =>
  pill ? { transform: `translateX(${pill.left}px)`, width: pill.width, opacity: 1 } : { opacity: 0 };

function DockLink({ item, pathname }: { item: MenuLink; pathname: string }) {
  const { href, label, icon: Icon, match, badge, badgeLabel } = item;
  return (
    <Link href={href} aria-current={match(pathname) ? "page" : undefined}>
      <Icon size={22} aria-hidden />
      {label}
      {badge ? <span className="nav-badge" aria-label={badgeLabel}>{badge}</span> : null}
    </Link>
  );
}
