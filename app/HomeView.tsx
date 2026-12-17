"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ChevronRight, Github, Medal, NotebookPen, Search } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { getLandingPrivateCard, type LandingPrivateCard } from "@/app/actions/coursePages";
import { getHomeDashboard, type HomeDashboard } from "@/app/actions/home";
import { isAbortError } from "@/lib/is-abort-error";
import SplashText from "@/components/SplashText";
import { HomePanorama } from "@/components/home/HomePanorama";
import { DesktopAppBanner } from "@/components/home/DesktopAppBanner";
import ColleagueTeaser from "@/components/ColleagueTeaser";
import { GAME_NAME } from "@/app/foxtest/academy/meta";
import HomeMobile from "./HomeMobile";
import { BugReportButton } from "@/components/bugs/BugReportButton";
import { RenartSubmitButton } from "@/components/chasse/RenartSubmitButton";
import { nyaocBannerVisible } from "@/lib/nyaoc";

export type HomeLevel = {
  folder: string;
  urlSlug: string;
  label: string;
  audience: string;
  description: string;
  image: string;
  chapters: number;
  resources: number;
};

type SearchResult = { title: string; slug: string; level: string; category: string };

const QUICK_SEARCHES = ["Boucles", "Listes", "Dictionnaires", "HTML", "SQL", "Récursivité"];

const emptyPrivateCard: LandingPrivateCard = { show: false, title: "Cours particuliers", courses: [] };

function Greeting({ dashboard }: { dashboard: HomeDashboard }) {
  const hour = new Date().getHours();
  const hello = hour < 5 || hour >= 18 ? "Bonsoir" : "Bonjour";
  const { firstName, level, resume } = dashboard;
  const left = resume ? resume.total - resume.done : 0;
  const next = !resume
    ? "Toutes les fiches de ton niveau sont terminées, bravo !"
    : resume.done > 0
      ? `Encore ${left} exercice${left > 1 ? "s" : ""} pour finir « ${resume.title} ».`
      : `Prochaine étape : « ${resume.title} ».`;
  return (
    <div className="home-greet">
      <span className="home-avatar" aria-hidden="true">
        {(firstName || "?").charAt(0).toUpperCase()}
      </span>
      <div>
        <b>
          {hello}
          {firstName ? ` ${firstName}` : ""}
          {level ? ` Tu en es à ${level.percent} % de ${level.label}.` : ""}
        </b>
        <span>{next}</span>
      </div>
    </div>
  );
}

/** Première visite : le Sentier du Renard, sans compte. */
function VisitorStart() {
  return (
    <div className="home-start">
      <div>
        <span className="home-eyebrow">Première visite ?</span>
        <h3>Commence par le Sentier du Renard</h3>
        <p>Fonctions, variables, conditions et boucles, en jouant : aucun compte n&apos;est nécessaire.</p>
      </div>
      <Link href="/academie" className="home-btn home-shine">
        Jouer maintenant <ArrowRight size={16} aria-hidden />
      </Link>
    </div>
  );
}

/** Élève connecté : la fiche à reprendre, le prochain devoir et les derniers badges. */
function StudentStart({ dashboard }: { dashboard: HomeDashboard }) {
  const { resume, homework, badges, badgeCount, badgeTotal } = dashboard;
  const percent = resume && resume.total ? Math.round((resume.done / resume.total) * 100) : 0;
  const due = homework?.dueAt
    ? new Date(homework.dueAt).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" })
    : null;
  return (
    <div className="home-start">
      {resume ? (
        <div>
          <span className="home-eyebrow">
            {resume.done > 0 ? "Reprendre" : "Prochaine étape"} : {resume.chapter}
          </span>
          <h3>{resume.title}</h3>
          <span className="home-progress">
            <i style={{ width: `${percent}%` }} />
          </span>
          <span className="home-meta-row">
            <span>
              {resume.done} / {resume.total} exercices
            </span>
            <span>{percent} %</span>
          </span>
        </div>
      ) : (
        <div>
          <span className="home-eyebrow">Bravo</span>
          <h3>Toutes les fiches de ton niveau sont terminées</h3>
        </div>
      )}
      <div className="home-start-side">
        <Link href={homework?.href || "/espace"}>
          <small>
            <NotebookPen size={12} aria-hidden /> Devoir
          </small>
          {homework ? `${homework.title}${due ? ` · ${due}` : ""}` : "Aucun devoir à rendre"}
        </Link>
        <Link href="/espace">
          <small>
            <Medal size={12} aria-hidden /> Badges {badgeCount}
            {badgeTotal ? ` / ${badgeTotal}` : ""}
          </small>
          {badges.length ? (
            <span className="home-start-badges">
              {badges.slice(0, 5).map((badge) => (
                <Image key={badge.courseId} src={badge.src} alt={badge.name} width={28} height={28} />
              ))}
            </span>
          ) : (
            "Valide une fiche pour gagner ton premier badge."
          )}
        </Link>
      </div>
      <Link href={resume?.href || dashboard.level?.href || "/espace"} className="home-btn home-shine">
        {resume ? (resume.done > 0 ? "Continuer" : "Commencer") : "Mon niveau"} <ArrowRight size={16} aria-hidden />
      </Link>
    </div>
  );
}

export default function HomeView({ levels }: { levels: HomeLevel[] }) {
  const [privateCard, setPrivateCard] = useState<LandingPrivateCard>(emptyPrivateCard);
  const [dashboard, setDashboard] = useState<HomeDashboard | null>(null);
  // Élève connecté : le bouton « Signaler un bug » s'affiche même si le tableau de bord ne se charge pas.
  const [signedIn, setSignedIn] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);

  useEffect(() => {
    const checkAccess = async (session: unknown) => {
      try {
        if (session) {
          setSignedIn(true);
          // Chargés à part : si l'un échoue, l'autre s'affiche quand même.
          const [card, home] = await Promise.allSettled([getLandingPrivateCard(), getHomeDashboard()]);
          setPrivateCard(card.status === "fulfilled" ? card.value : emptyPrivateCard);
          setDashboard(home.status === "fulfilled" ? home.value : null);
          for (const result of [card, home]) {
            if (result.status === "rejected" && !isAbortError(result.reason)) console.error(result.reason);
          }
        } else {
          setSignedIn(false);
          setPrivateCard(emptyPrivateCard);
          setDashboard(null);
        }
      } catch (error) {
        if (!isAbortError(error)) console.error(error);
      }
    };
    const refresh = () => {
      supabase.auth
        .getSession()
        .then(({ data: { session } }) => checkAccess(session))
        .catch((error) => {
          if (!isAbortError(error)) console.error(error);
        });
    };

    refresh();
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_OUT" || !session) {
        setSignedIn(false);
        setPrivateCard(emptyPrivateCard);
        setDashboard(null);
      }
      if (event === "SIGNED_IN" && session) checkAccess(session);
    });

    // Re-vérification lors du focus et de la visibilité de la page
    const handleVisibilityChange = () => {
      if (!document.hidden) refresh();
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("focus", refresh);

    return () => {
      subscription.unsubscribe();
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("focus", refresh);
    };
  }, []);

  useEffect(() => {
    const fetchResults = async () => {
      if (searchQuery.trim().length > 1) {
        setIsSearching(true);
        try {
          const res = await fetch(`/api/search?q=${encodeURIComponent(searchQuery)}`);
          setResults(await res.json());
        } catch (error) {
          console.error("Erreur de recherche:", error);
        } finally {
          setIsSearching(false);
        }
      } else {
        setResults([]);
      }
    };
    const timer = setTimeout(fetchResults, 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const nyaoc = nyaocBannerVisible();

  return (
    <div className="min-h-screen bg-[var(--bg)] font-sans selection:bg-[var(--accent-soft)] selection:text-[var(--accent)] relative">
      <button
        type="button"
        data-fox-easter-id="home"
        aria-label="Secret renard accueil"
        className="fox-secret-spot absolute top-24 right-8 z-20"
      />

      <HomeMobile
        levels={levels}
        dashboard={dashboard}
        signedIn={signedIn}
        privateCard={privateCard}
        search={{ query: searchQuery, setQuery: setSearchQuery, results, isSearching, quick: QUICK_SEARCHES }}
      />

      <div className="home-desktop">
        <section className="home-pano-hero">
          <div className="home-pano-frame">
            <HomePanorama />
          </div>
          <SplashText compact className="home-pano-splash" />
          {dashboard?.badges[0] ? (
            <div className="home-chip home-pano-chip">
              <Image src={dashboard.badges[0].src} alt="" width={30} height={30} />
              <span>
                Dernier badge<small>{dashboard.badges[0].name}</small>
              </span>
            </div>
          ) : null}
          <div className="home-pano-wrap mx-auto max-w-7xl px-4 sm:px-8">
            <div className="home-pano-copy">
              {dashboard ? <Greeting dashboard={dashboard} /> : null}
              <h1 className="home-title text-[var(--fg)] tracking-tight">
                <span className="home-line">
                  <span>
                    Maîtrise le <span className="text-[var(--accent)]">code.</span>
                  </span>
                </span>
                <span className="home-line">
                  <span>
                    Deviens un{" "}
                    <span className="home-underline">
                      renard.
                      <svg viewBox="0 0 300 24" preserveAspectRatio="none" aria-hidden="true">
                        <path d="M5 16 C 80 5, 210 5, 295 12" pathLength={1} fill="none" stroke="currentColor" strokeWidth="8" strokeLinecap="round" />
                      </svg>
                    </span>
                  </span>
                </span>
              </h1>
              {dashboard ? null : (
                <p className="home-lead home-fade" style={{ animationDelay: "350ms" }}>
                  Des cours clairs, des exercices corrigés automatiquement et un parcours de progression, de la seconde au BTS.
                </p>
              )}

              <div className="home-fade" style={{ animationDelay: "480ms" }}>
                <div className="relative max-w-xl">
                  <Search className="absolute left-5 top-1/2 -translate-y-1/2 text-[var(--subtle)] pointer-events-none" size={20} />
                  <input
                    type="text"
                    placeholder="Rechercher une notion (ex : boucles, listes)"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-14 pr-6 py-4 bg-[var(--surface)] border border-[var(--border)] rounded-[var(--radius)] focus:border-[var(--accent)] outline-none transition-colors text-base font-medium text-[var(--fg)]"
                    style={{ boxShadow: "var(--shadow)" }}
                  />
                  {searchQuery.length > 1 && (
                    <div className="absolute top-full left-0 right-0 mt-3 bg-[var(--surface)] rounded-[var(--radius)] border border-[var(--border)] overflow-hidden text-left" style={{ boxShadow: "var(--shadow)" }}>
                      {isSearching ? (
                        <div className="p-6 text-center text-[var(--muted)]">Recherche dans les cours</div>
                      ) : results.length > 0 ? (
                        results.map((course) => (
                          <Link key={`${course.level}/${course.slug}`} href={`/cours/${course.level}/${course.slug}`} className="flex items-center justify-between p-4 hover:bg-[var(--surface-2)] transition-colors border-b border-[var(--border)] last:border-0">
                            <div>
                              <div className="font-semibold text-[var(--fg)]">{course.title}</div>
                              <div className="text-xs text-[var(--accent)] font-semibold">{course.category}</div>
                            </div>
                            <ChevronRight className="text-[var(--subtle)]" size={18} />
                          </Link>
                        ))
                      ) : (
                        <div className="p-6 text-center text-[var(--muted)] italic">Aucun cours trouvé pour cette notion.</div>
                      )}
                    </div>
                  )}
                </div>
                <div className="home-quick">
                  {QUICK_SEARCHES.map((query) => (
                    <button key={query} type="button" onClick={() => setSearchQuery(query)}>
                      {query}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        <main className="relative mx-auto max-w-7xl px-4 sm:px-8 pb-24">
          {/* Niveaux : barre en verre dépoli posée sur le bas du paysage, renards qui débordent de leur pastille. */}
          <nav id="niveaux" className="home-levels scroll-mt-28" aria-label="Niveaux">
            {levels.map((level) => {
              const mine = dashboard?.level?.folder === level.folder;
              const percent = mine ? dashboard?.level?.percent ?? 0 : 0;
              return (
                <Link key={level.folder} href={`/cours/${level.urlSlug}`} data-level={level.folder} className={`home-lvl ${mine ? "is-mine" : ""}`}>
                  <span className="home-lvl-av">
                    <span className="home-lvl-pop">
                      <Image src={level.image} alt="" width={240} height={240} />
                    </span>
                  </span>
                  <small>
                    {mine ? "Mon niveau · " : ""}
                    {level.audience}
                  </small>
                  <b>{level.label}</b>
                  {mine ? (
                    <>
                      <em>{percent} % terminé</em>
                      <span className="home-lvl-bar">
                        <i style={{ width: `${percent}%` }} />
                      </span>
                    </>
                  ) : (
                    <em>
                      {level.resources} ressource{level.resources > 1 ? "s" : ""}
                    </em>
                  )}
                </Link>
              );
            })}
          </nav>

          <div className="home-row">
            {dashboard ? <StudentStart dashboard={dashboard} /> : <VisitorStart />}
            <section className="home-explore">
              <header>
                <h2>
                  Un peu plus de <span>renards</span>
                </h2>
                {nyaoc ? (
                  <Link href="/cours/ressources">
                    Ressources supplémentaires <ArrowRight size={14} aria-hidden />
                  </Link>
                ) : null}
              </header>
              <div className="home-acts">
                <Link href="/academie" className="home-act">
                  <Image src="/images/fox_act.png" alt="" width={440} height={200} />
                  <b>{GAME_NAME}</b>
                  <span>Python en jouant</span>
                </Link>
                <Link href="/enquetes" className="home-act">
                  <Image src="/images/fox_enquetes.svg" alt="" width={1450} height={1370} />
                  <b>Enquêtes de la forêt</b>
                  <span>Blocs, Python ou SQL</span>
                </Link>
                <Link href="/projets/chasse-aux-renards" className="home-act">
                  <Image src="/images/fox_chasse_renard.png" alt="" width={440} height={324} />
                  <b>Chasse aux Ren&apos;Arts</b>
                  <span>Les grands classiques revisités par les élèves</span>
                </Link>
                {/* New Year Advent of Code : de fin novembre à mi-janvier, énoncés lisibles sans compte. */}
                {nyaoc ? (
                  <Link href="/nouvel-an" className="home-act is-night">
                    <Image src="/images/fox_astronaute.png" alt="" width={623} height={587} />
                    <b>New Year Advent of Code</b>
                    <span>Un problème Python par jour</span>
                  </Link>
                ) : (
                  <Link href="/cours/ressources" className="home-act">
                    <Image src="/images/fox_c.svg" alt="" width={74} height={70} />
                    <b>Ressources supplémentaires</b>
                    <span>Cours et exercices en plus, triés par langage</span>
                  </Link>
                )}
              </div>
            </section>
          </div>

          <div className="home-extras">
            {/* Tous les élèves, connectés ou non : envoyer son tableau au professeur. */}
            <RenartSubmitButton variant="desktop" firstName={dashboard?.firstName} />
            {/* Élève connecté : signaler un bug, avec une capture d'écran. */}
            {signedIn ? <BugReportButton variant="desktop" /> : null}
            {privateCard.show ? (
              <div className="home-ex is-private">
                <span className="home-ex-pic">
                  <Image src="/images/fox_2.png" alt="" width={70} height={70} />
                </span>
                <span className="min-w-0">
                  <b>{privateCard.title}</b>
                  {privateCard.courses.length === 0 ? (
                    <span className="home-ex-p">Aucun cours particulier pour le moment.</span>
                  ) : (
                    <span className="home-ex-list">
                      {privateCard.courses.map((course) => (
                        <Link key={course.path} href={course.path}>
                          {course.title}
                        </Link>
                      ))}
                    </span>
                  )}
                </span>
              </div>
            ) : null}
          </div>
        </main>
      </div>

      <div className="home-mobile-only">
        <ColleagueTeaser />
      </div>

      <footer className="border-t border-[var(--border)] py-12">
        <div className="max-w-7xl mx-auto px-8 flex flex-col md:flex-row justify-between items-center gap-6">
          <div className="text-[var(--subtle)] text-sm">© 2026 Clément Braun, NSI</div>
          <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-3">
            {/* Sur téléphone, la carte des collègues est affichée au-dessus. */}
            <Link href="/autres-cours-nsi" className="hidden md:inline text-[var(--accent)] hover:underline transition-colors text-sm font-semibold">
              Sites de collègues
            </Link>
            <Link href="/cours/ressources" className="text-[var(--muted)] hover:text-[var(--fg)] transition-colors text-sm font-medium">
              Ressources supplémentaires
            </Link>
            <Link href="/outils-enseignants" className="text-[var(--muted)] hover:text-[var(--fg)] transition-colors text-sm font-medium">
              Outils enseignants
            </Link>
            <Link href="/mentions-legales" className="text-[var(--muted)] hover:text-[var(--fg)] transition-colors text-sm font-medium">
              Mentions légales
            </Link>
            <Github className="text-[var(--subtle)] hover:text-[var(--fg)] cursor-pointer transition-colors" />
          </div>
        </div>
      </footer>
    </div>
  );
}
