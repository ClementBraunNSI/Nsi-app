import Image from "next/image";
import Link from "next/link";
import nextDynamic from "next/dynamic";
import { Lock, Rocket } from "lucide-react";
import { getAuthContext } from "@/lib/auth";
import { getMyNyaoc, getNyaocCode } from "@/app/actions/nyaoc";
import { EmptyState } from "@/components/ui";
import { DsMarkdown } from "@/components/ds/DsMarkdown";
import {
  NYAOC_ARCHIVES,
  NYAOC_DAYS,
  NYAOC_LABELS,
  NYAOC_NIVEAUX,
  nyaocArchive,
  nyaocArchiveAllowed,
  nyaocArchivesFor,
  nyaocDayArt,
  parseDay,
  parseNiveau,
  solvedStreak,
  type NyaocNiveau,
} from "@/lib/nyaoc";
import styles from "@/components/nyaoc/Nyaoc.module.css";

const NyaocDayWork = nextDynamic(() => import("@/components/nyaoc/NyaocDayWork"));

export type NyaocSearchParams = { niveau?: string; jour?: string };

/**
 * Page d'une édition du New Year Advent of Code : l'édition de l'année sur /nouvel-an (archiveYear null), ou une
 * édition passée sur /nouvel-an/<année>, réservée aux comptes des classes prévues (lib/nyaoc.ts, NYAOC_ARCHIVES).
 */
export default async function NyaocEditionPage({ params, archiveYear }: { params: NyaocSearchParams; archiveYear: number | null }) {
  const auth = await getAuthContext();
  const signedIn = Boolean(auth.user);
  const who = { signedIn, isElevated: auth.isElevated, classe: auth.classe };
  const archive = archiveYear !== null ? nyaocArchive(archiveYear) : null;
  const basePath = archiveYear !== null ? `/nouvel-an/${archiveYear}` : "/nouvel-an";
  const niveaux: NyaocNiveau[] = archive ? archive.niveaux : NYAOC_NIVEAUX;
  const fallback: NyaocNiveau = auth.classe?.toUpperCase().startsWith("T") ? "terminale" : "premiere";
  const requestedNiveau = parseNiveau(params.niveau);
  const niveau = requestedNiveau && niveaux.includes(requestedNiveau) ? requestedNiveau : niveaux.includes(fallback) ? fallback : niveaux[0];
  const allowed = archiveYear === null || nyaocArchiveAllowed(archiveYear, who);
  const edition = allowed ? await getMyNyaoc(niveau, archiveYear) : null;
  // Sur /nouvel-an : lien vers les éditions passées que ce compte peut ouvrir.
  const otherEditions = archiveYear === null ? nyaocArchivesFor(who) : [];

  // Jour affiché : celui demandé dans l'adresse, sinon le dernier jour ouvert (le premier pour une édition passée).
  const byDay = new Map((edition?.days ?? []).map((day) => [day.day, day]));
  const firstOrLatest = edition?.days.length ? edition.days[archive ? 0 : edition.days.length - 1].day : null;
  const requested = parseDay(params.jour);
  const selectedDay = requested && byDay.has(requested) ? requested : firstOrLatest;
  const selected = selectedDay ? byDay.get(selectedDay) ?? null : null;
  const art = nyaocDayArt(selected?.day ?? null, archiveYear);
  const pageHref = (item: NyaocNiveau, day: number | null) => `${basePath}?niveau=${item}${day ? `&jour=${day}` : ""}`;

  const header = (
    <header className={styles.hero}>
      <div className={styles.heroText}>
        <span className={styles.heroEyebrow}>{archive ? `Édition de décembre ${archiveYear}` : "Du 1er au 31 décembre"}</span>
        <h1 className={styles.heroTitle}>{edition?.title ?? archive?.title ?? "New Year Advent of Code"}</h1>
        {selected ? (
          <p className={styles.heroDay}>
            Jour {selected.day} : {selected.title}
          </p>
        ) : null}
        <p className={styles.heroDesc}>
          {archive
            ? archive.pitch
            : signedIn
              ? "Six astronautes doivent quitter la station Aurore et se poser avant minuit le 31 décembre. Un problème Python par jour, à résoudre dans l'éditeur : les fonctions sont vérifiées sur des données propres à chaque élève. Chaque version peut être choisie librement."
              : "Six astronautes doivent quitter la station Aurore et se poser avant minuit le 31 décembre. Un problème Python par jour, à résoudre dans l'éditeur, avec ou sans compte. Connecte-toi pour enregistrer ton avancement et ton code."}
        </p>
        {niveaux.length > 1 ? (
          <nav className={styles.levels} aria-label="Version">
            {niveaux.map((item) => (
              <Link
                key={item}
                href={pageHref(item, selectedDay)}
                className={`${styles.level} ${item === niveau ? styles.isActive : ""}`}
                aria-current={item === niveau ? "page" : undefined}
              >
                {NYAOC_LABELS[item]}
              </Link>
            ))}
          </nav>
        ) : null}
        {archive ? (
          <Link href="/nouvel-an" className={styles.otherEdition}>
            ← Retour à l&apos;édition de cette année
          </Link>
        ) : (
          otherEditions.map((year) => (
            <Link key={year} href={`/nouvel-an/${year}`} className={styles.otherEdition}>
              {NYAOC_ARCHIVES[year].label} →
            </Link>
          ))
        )}
      </div>
      <div className={`${styles.heroArt} ${art.scene ? styles.isScene : ""}`}>
        <Image src={art.src} alt={art.alt} width={art.width} height={art.height} priority sizes="(max-width: 900px) 100vw, 60vw" />
      </div>
    </header>
  );

  if (!allowed) {
    return (
      <div className={styles.page}>
        {header}
        <div className="mt-6">
          <EmptyState
            icon={<Lock size={28} />}
            title="Édition réservée"
            description={
              signedIn
                ? "Cette édition est réservée aux élèves de Première NSI."
                : "Cette édition est réservée aux élèves de Première NSI : il faut se connecter pour y accéder."
            }
          />
          {!signedIn ? (
            <p className="mt-4 text-center">
              <Link href={`/connexion?next=${encodeURIComponent(basePath)}`} className={styles.otherEdition}>
                Se connecter
              </Link>
            </p>
          ) : null}
        </div>
      </div>
    );
  }

  if (!edition) {
    return (
      <div className={styles.page}>
        {header}
        <div className="mt-6">
          {archive ? (
            <EmptyState icon={<Rocket size={28} />} title="Édition pas encore disponible" description="Les énoncés de cette édition n'ont pas encore été ajoutés." />
          ) : (
            <EmptyState icon={<Rocket size={28} />} title="Le décollage approche" description="Le premier problème s'ouvre le 1er décembre à 7 h." />
          )}
        </div>
      </div>
    );
  }

  const code = selected ? await getNyaocCode(niveau, selected.day, archiveYear) : null;
  const solvedCount = edition.days.filter((day) => day.mine?.solvedAt).length;
  const streak = solvedStreak(edition.days);
  const teacher = auth.isElevated;
  const loginNext = pageHref(niveau, selectedDay);
  // Édition passée : le calendrier s'arrête à son dernier jour.
  const calendarDays = archive ? Math.max(...edition.days.map((day) => day.day), 1) : NYAOC_DAYS;

  return (
    <div className={styles.page}>
      {header}

      {edition.intro ? (
        <details className={styles.intro}>
          <summary>Règles {archive ? "de cette édition" : `et outils de la version ${NYAOC_LABELS[niveau]}`}</summary>
          <div className="mt-3">
            <DsMarkdown source={edition.intro} />
          </div>
        </details>
      ) : null}

      <div className={styles.layout}>
        <nav className={styles.calendar} aria-label={archive ? `Jours de l'édition ${archiveYear}` : "Jours de décembre"}>
          <span className={styles.calendarTitle}>
            {teacher
              ? "Tous les jours (aperçu enseignant)"
              : signedIn
                ? `${solvedCount} étoile${solvedCount > 1 ? "s" : ""}${streak > 1 ? `, ${streak} jours d'affilée` : ""}`
                : "Jours ouverts"}
          </span>
          {Array.from({ length: calendarDays }, (_, index) => index + 1).map((number) => {
            const day = byDay.get(number);
            const classes = `${styles.cell} ${day?.mine?.solvedAt ? styles.isSolved : ""} ${number === selectedDay ? styles.isCurrent : ""}`;
            return day ? (
              <Link
                key={number}
                href={pageHref(niveau, number)}
                className={classes}
                aria-current={number === selectedDay ? "page" : undefined}
                aria-label={`Jour ${number}${day.mine?.solvedAt ? ", résolu" : ""}`}
              >
                {number}
              </Link>
            ) : (
              <span key={number} className={`${styles.cell} ${styles.isLocked}`} aria-label={`Jour ${number}, pas encore ouvert`}>
                {number}
              </span>
            );
          })}
          <span className={styles.legend}>
            {archive
              ? "Tous les jours de cette édition sont ouverts, à faire à son rythme."
              : `Un jour s'ouvre chaque matin à ${edition.opensHour} h. Les jours passés restent disponibles.`}
          </span>
        </nav>

        {selected ? (
          <>
            <section className={styles.statement} aria-label={`Énoncé du jour ${selected.day}`}>
              <h2 className="text-2xl font-semibold tracking-tight text-[var(--fg)]">
                Jour {selected.day} : {selected.title}
              </h2>
              <div className={styles.dayMeta}>
                <span>Version {NYAOC_LABELS[niveau]}</span>
                {edition.classe ? (
                  <span>
                    {selected.classSolved} élève{selected.classSolved > 1 ? "s" : ""} de la classe {selected.classSolved > 1 ? "l'ont" : "l'a"} résolu
                  </span>
                ) : null}
              </div>
              <DsMarkdown source={selected.statement} />
              {!signedIn ? (
                <p className={styles.signin}>
                  <span className={styles.signinFox} aria-hidden />
                  <span>
                    Sans compte, le code et le jeu de données restent dans ce navigateur. Connecte-toi pour enregistrer ton
                    avancement et compter dans ta classe.
                  </span>
                  <Link href={`/connexion?next=${encodeURIComponent(loginNext)}`}>Se connecter</Link>
                </p>
              ) : null}
            </section>
            <section className={styles.ide} aria-label="Éditeur">
              <NyaocDayWork
                key={`${edition.year}-${niveau}-${selected.day}`}
                year={edition.year}
                niveau={niveau}
                day={selected.day}
                title={selected.title}
                solved={Boolean(selected.mine?.solvedAt)}
                savedCode={code?.saved ?? null}
                starterCode={code?.starter ?? ""}
                teacher={teacher}
                guest={!signedIn}
                archive={archive !== null}
              />
            </section>
          </>
        ) : (
          <section className={styles.panel}>
            <EmptyState icon={<Rocket size={28} />} title="Le décollage approche" description="Le premier problème s'ouvre le 1er décembre à 7 h." />
          </section>
        )}
      </div>
    </div>
  );
}
