"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import Link from "@/components/Lien";
import { ArrowRight, ChevronRight, Search } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { estEnseignant } from "@/lib/connexion";
import { getLandingPrivateCard, type LandingPrivateCard } from "@/app/actions/coursePages";
import { getHomeDashboard, type HomeDashboard } from "@/app/actions/home";
import { isAbortError } from "@/lib/is-abort-error";
import SplashText from "@/components/SplashText";
import { useArrivee, useOuverture, usePaysage } from "@/components/home/ouverture";
import { SceneAccueil } from "@/components/home/renard/SceneAccueil";
import { AFaire, CarteCompte, Reprendre } from "@/components/home/CarteAccueil";
import { dansLePaysage } from "@/lib/chapter-utils";
import { Lieux } from "@/components/home/Lieux";
import { BugReportButton } from "@/components/bugs/BugReportButton";
import { RenartSubmitButton } from "@/components/chasse/RenartSubmitButton";
import { nyaocBannerVisible } from "@/lib/nyaoc";
import { decorDe, seasonOverride } from "@/lib/seasons";
import styles from "./accueil.module.css";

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

/** Les renards des niveaux, détourés au plus près des originaux : largeur, hauteur et place qu'ils prennent sur la ligne de sol. */
const LEVEL_FOXES: Record<string, { size: [number, number]; share: string }> = {
  "/images/fox_0.png": { size: [1400, 493], share: "52%" },
  "/images/fox_1.png": { size: [1100, 893], share: "88%" },
  "/images/fox_2.png": { size: [900, 1103], share: "100%" },
  "/images/fox_3.png": { size: [1300, 674], share: "70%" },
  "/images/fox_4.png": { size: [1300, 826], share: "84%" },
};

type Compte = { dashboard: HomeDashboard | null; privateCard: LandingPrivateCard; teacher: boolean };

/** Accueil de l'élève, gardé tant que l'onglet reste ouvert : en revenant sur la page, sa progression est là tout de suite. */
let remembered: Compte | null = null;
/** Visiteur ou élève : la réponse est déjà arrivée une fois. */
let checked = false;

/** Ce que l'accueil montre à un compte connecté. Chargés à part : si l'un échoue, l'autre s'affiche quand même. */
async function readAccount(): Promise<Compte> {
  const [card, home] = await Promise.allSettled([getLandingPrivateCard(), getHomeDashboard()]);
  for (const result of [card, home]) {
    if (result.status === "rejected" && !isAbortError(result.reason)) console.error(result.reason);
  }
  const mine = home.status === "fulfilled" ? home.value : null;
  return { dashboard: mine, privateCard: card.status === "fulfilled" ? card.value : emptyPrivateCard, teacher: !mine && (await estEnseignant()) };
}

/** Avant d'arriver sur l'accueil depuis une autre page : le compte est lu, la page se dessine complète du premier coup. */
async function prepareAccount() {
  if (remembered) return;
  const { data: { session } } = await supabase.auth.getSession();
  if (session) remembered = await readAccount();
  checked = true;
}

export default function HomeView({ levels }: { levels: HomeLevel[] }) {
  useArrivee("accueil", prepareAccount);
  const [privateCard, setPrivateCard] = useState<LandingPrivateCard>(remembered?.privateCard ?? emptyPrivateCard);
  const [dashboard, setDashboard] = useState<HomeDashboard | null>(remembered?.dashboard ?? null);
  const [teacher, setTeacher] = useState(remembered?.teacher ?? false);
  // Élève connecté : le bouton « Signaler un bug » s'affiche même si le tableau de bord ne se charge pas.
  const [signedIn, setSignedIn] = useState(remembered !== null);
  const [loaded, setLoaded] = useState(remembered !== null);
  // Visiteur ou élève ? Vrai dès que la réponse est là, progression comprise.
  const [known, setKnown] = useState(remembered !== null || checked);
  const [searchQuery, setSearchQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [foxTurn, setFoxTurn] = useState(0);

  const { saison: season, nuit: night, calme: calm } = usePaysage();
  const [sceneReady, setSceneReady] = useState(false);
  const onSceneReady = useCallback(() => setSceneReady(true), []);
  // Le paysage, le renard et le compte : tout apparaît ensemble.
  const { page: pageRef, arrivee: arrived } = useOuverture(sceneReady && known);

  useEffect(() => {
    const checkAccess = async (session: unknown) => {
      try {
        if (session) {
          setSignedIn(true);
          const account = await readAccount();
          remembered = account;
          checked = true;
          setPrivateCard(account.privateCard);
          setDashboard(account.dashboard);
          setTeacher(account.teacher);
          setLoaded(true);
          setKnown(true);
        } else {
          setSignedIn(false);
          setPrivateCard(emptyPrivateCard);
          setDashboard(null);
          setLoaded(false);
          setKnown(true);
          remembered = null;
          checked = true;
        }
      } catch (error) {
        if (!isAbortError(error)) console.error(error);
        setLoaded(true);
        setKnown(true);
      }
    };
    const refresh = () => {
      supabase.auth
        .getSession()
        .then(({ data: { session } }) => checkAccess(session))
        .catch((error) => {
          if (!isAbortError(error)) console.error(error);
          setKnown(true);
        });
    };

    refresh();
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_OUT" || !session) {
        setSignedIn(false);
        setPrivateCard(emptyPrivateCard);
        setDashboard(null);
        setLoaded(false);
        remembered = null;
        checked = false;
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

  // Période forcée dans l'adresse : l'activité du nouvel an suit la période montrée, pas la date du jour.
  const forced = season !== null && seasonOverride(window.location.search) !== null;
  const nyaoc = forced ? season === "noel" || season === "nouvel-an" : nyaocBannerVisible();

  return (
    <div ref={pageRef} className={styles.page} data-decor={season ? decorDe(season) : undefined} data-arrivee={arrived || undefined}>
      <button
        type="button"
        data-fox-easter-id="home"
        aria-label="Secret renard accueil"
        className="fox-secret-spot absolute top-24 right-8 z-20"
      />

      <section className={styles.hero}>
        <SceneAccueil saison={season} nuit={night} calme={calm} onClic={() => setFoxTurn((turn) => turn + 1)} onPret={onSceneReady} arrivee={arrived} />
        {/* La blague du moment ; un clic sur le renard en donne une autre. */}
        <div className={styles.blague}>
          <SplashText key={foxTurn} compact className="" />
        </div>
        <div className={styles.bande}>
          <div className={styles.mots}>
            <h1>
              <span className="home-line">
                <span>
                  Maîtrise le <em>code.</em>
                </span>
              </span>{" "}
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
            {signedIn ? null : (
              <p className={styles.accroche}>
                Des cours clairs et des exercices corrigés, de la seconde au BTS.
                <span>
                  <br />
                  Choisir un niveau ou rechercher une notion.
                </span>
              </p>
            )}
            {signedIn && dashboard ? <Reprendre dashboard={dashboard} /> : null}
            <div className={styles.recherche} role="search">
              <div className={styles.champRecherche}>
                <Search size={20} aria-hidden />
                <input
                  type="search"
                  enterKeyHint="search"
                  placeholder="Rechercher une notion"
                  aria-label="Rechercher une notion (ex : boucles, listes)"
                  value={searchQuery}
                  onChange={(event) => setSearchQuery(event.target.value)}
                />
              </div>
              {searchQuery.trim().length > 1 ? (
                <div className={styles.resultats} aria-live="polite">
                  {isSearching ? (
                    <p>Recherche dans les cours</p>
                  ) : results.length > 0 ? (
                    results.map((course) => (
                      <Link key={`${course.level}/${course.slug}`} href={`/cours/${course.level}/${course.slug}`}>
                        <span>
                          <b>{course.title}</b>
                          {course.category}
                        </span>
                        <ChevronRight size={20} aria-hidden />
                      </Link>
                    ))
                  ) : (
                    <p>Aucun cours trouvé pour cette notion.</p>
                  )}
                </div>
              ) : null}
              <div className={styles.raccourcis} hidden={signedIn}>
                {QUICK_SEARCHES.map((query) => (
                  <button key={query} type="button" onClick={() => setSearchQuery(query)} aria-pressed={searchQuery === query}>
                    {query}
                  </button>
                ))}
              </div>
            </div>
            {signedIn ? (
              <div className={styles.compte}>{dashboard ? <AFaire dashboard={dashboard} /> : loaded ? <CarteCompte enseignant={teacher} /> : null}</div>
            ) : null}
          </div>
        </div>
      </section>

      {/* Les cinq renards au premier plan du paysage, sur le sentier qui va de la découverte au BTS. */}
      <section id="niveaux" className={styles.niveaux} aria-labelledby="niveaux-titre">
        <svg className={styles.sentier} viewBox="0 0 1440 60" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0 16 150 8 330 14 560 5 800 13 1010 6 1230 14 1440 7V46L1260 54 1050 45 820 56 590 46 370 55 160 45 0 52Z" />
        </svg>
        <div className={styles.bande}>
          <h2 id="niveaux-titre" className="sr-only">
            Choisir son niveau
          </h2>
          <nav className={styles.liste} aria-label="Niveaux">
            {levels.map((level) => {
              const mine = dashboard?.level?.folder === level.folder;
              const percent = mine ? dashboard?.level?.percent ?? 0 : 0;
              const fox = LEVEL_FOXES[level.image];
              return (
                <Link key={level.folder} href={`/cours/${level.urlSlug}`} className={styles.niveau} data-mien={mine || undefined}>
                  <span className={styles.dessin}>
                    <span>
                      <Image
                        src={fox ? dansLePaysage(level.image) : level.image}
                        alt=""
                        width={fox?.size[0] ?? 400}
                        height={fox?.size[1] ?? 400}
                        sizes="(max-width: 767px) 110px, 260px"
                        loading="eager"
                        style={{ height: fox?.share ?? "100%" }}
                      />
                    </span>
                  </span>
                  <span className={styles.nom}>
                    <b>{level.label}</b>
                    {mine ? (
                      <>
                        <small>Mon niveau</small>
                        <span className={styles.jauge} aria-hidden="true">
                          <i style={{ width: `${percent}%` }} />
                        </span>
                        <span>{percent} % terminé</span>
                      </>
                    ) : null}
                  </span>
                  <ChevronRight size={24} className={styles.chevron} aria-hidden />
                </Link>
              );
            })}
          </nav>
        </div>
      </section>

      {/* Le sentier continue dans le sous-bois : un lieu par activité. */}
      <section className={styles.suite} aria-labelledby="activites-titre">
        <div className={`${styles.bande} ${styles.tete}`}>
          <h2 id="activites-titre">Un peu plus de renards</h2>
          <Link href="/cours/ressources">
            Ressources supplémentaires <ArrowRight size={18} aria-hidden />
          </Link>
        </div>
        <Lieux nouvelAn={nyaoc} calme={calm} saison={season} nuit={night} />
        <div className={`${styles.bande} ${styles.plus}`}>
          {/* Tous les élèves, connectés ou non : envoyer son tableau au professeur. */}
          <RenartSubmitButton variant="desktop" firstName={dashboard?.firstName} />
          {/* Élève connecté : signaler un bug, avec une capture d'écran. */}
          {signedIn ? <BugReportButton variant="desktop" /> : null}
          {privateCard.show ? (
            <div className="home-ex is-private">
              <span className="home-ex-pic">
                <Image src={dansLePaysage("/images/fox_2.png")} alt="" width={56} height={69} />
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
      </section>

      <footer className={styles.pied}>
        <div className={styles.bande}>
          <div className={styles.applications}>
            <div>
              <h2>Travailler sans connexion</h2>
              <p>La tanière existe aussi en application, pour Windows, macOS et Linux.</p>
            </div>
            <Link href="/applications" className={styles.bouton}>
              Voir les applications
            </Link>
          </div>
          <nav aria-label="Bas de page">
            <Link href="/autres-cours-nsi">Sites de collègues</Link>
            <Link href="/cours/ressources">Ressources supplémentaires</Link>
            <Link href="/outils-enseignants">Outils enseignants</Link>
            <Link href="/mentions-legales">Mentions légales</Link>
            <span>© 2026 Clément Braun, NSI</span>
          </nav>
        </div>
      </footer>
    </div>
  );
}
