import Image from "next/image";
import Link from "next/link";
import nextDynamic from "next/dynamic";
import { Rocket } from "lucide-react";
import { getAuthContext } from "@/lib/auth";
import { getMyNyaoc, getNyaocCode } from "@/app/actions/nyaoc";
import { EmptyState } from "@/components/ui";
import { DsMarkdown } from "@/components/ds/DsMarkdown";
import { NYAOC_DAYS, NYAOC_LABELS, NYAOC_NIVEAUX, nyaocDayArt, parseDay, parseNiveau, solvedStreak, type NyaocNiveau } from "@/lib/nyaoc";
import styles from "@/components/nyaoc/Nyaoc.module.css";

const NyaocDayWork = nextDynamic(() => import("@/components/nyaoc/NyaocDayWork"));

export const dynamic = "force-dynamic";
// Les données de l'élève sont produites par Python dans un processus séparé.
export const maxDuration = 60;
export const metadata = { title: "New Year Advent of Code", robots: { index: false } };

type SearchParams = Promise<{ niveau?: string; jour?: string }>;

export default async function NyaocPage({ searchParams }: { searchParams: SearchParams }) {
  const auth = await getAuthContext();
  const signedIn = Boolean(auth.user);
  const params = await searchParams;
  const fallback: NyaocNiveau = auth.classe?.toUpperCase().startsWith("T") ? "terminale" : "premiere";
  const niveau = parseNiveau(params.niveau) ?? fallback;
  const edition = await getMyNyaoc(niveau);

  // Jour affiché : celui demandé dans l'adresse, sinon le dernier jour ouvert.
  const byDay = new Map((edition?.days ?? []).map((day) => [day.day, day]));
  const latest = edition?.days.length ? edition.days[edition.days.length - 1].day : null;
  const requested = parseDay(params.jour);
  const selectedDay = requested && byDay.has(requested) ? requested : latest;
  const selected = selectedDay ? byDay.get(selectedDay) ?? null : null;
  const art = nyaocDayArt(selected?.day ?? null);

  const header = (
    <header className={styles.hero}>
      <div className={styles.heroText}>
        <span className={styles.heroEyebrow}>Du 1er au 31 décembre</span>
        <h1 className={styles.heroTitle}>{edition?.title ?? "New Year Advent of Code"}</h1>
        {selected ? (
          <p className={styles.heroDay}>
            Jour {selected.day} : {selected.title}
          </p>
        ) : null}
        <p className={styles.heroDesc}>
          {signedIn
            ? "Six astronautes doivent quitter la station Aurore et se poser avant minuit le 31 décembre. Un problème Python par jour, à résoudre dans l'éditeur : les fonctions sont vérifiées sur des données propres à chaque élève. Chaque version peut être choisie librement."
            : "Six astronautes doivent quitter la station Aurore et se poser avant minuit le 31 décembre. Un problème Python par jour, à résoudre dans l'éditeur, avec ou sans compte. Connecte-toi pour enregistrer ton avancement et ton code."}
        </p>
        <nav className={styles.levels} aria-label="Version">
          {NYAOC_NIVEAUX.map((item) => (
            <Link
              key={item}
              href={`/nouvel-an?niveau=${item}${selectedDay ? `&jour=${selectedDay}` : ""}`}
              className={`${styles.level} ${item === niveau ? styles.isActive : ""}`}
              aria-current={item === niveau ? "page" : undefined}
            >
              {NYAOC_LABELS[item]}
            </Link>
          ))}
        </nav>
      </div>
      <div className={`${styles.heroArt} ${art.scene ? styles.isScene : ""}`}>
        <Image src={art.src} alt={art.alt} width={art.width} height={art.height} priority sizes="(max-width: 900px) 100vw, 60vw" />
      </div>
    </header>
  );

  if (!edition) {
    return (
      <div className={styles.page}>
        {header}
        <div className="mt-6">
          <EmptyState icon={<Rocket size={28} />} title="Le décollage approche" description="Le premier problème s'ouvre le 1er décembre à 7 h." />
        </div>
      </div>
    );
  }

  const code = selected ? await getNyaocCode(niveau, selected.day) : null;
  const solvedCount = edition.days.filter((day) => day.mine?.solvedAt).length;
  const streak = solvedStreak(edition.days);
  const teacher = auth.isElevated;
  const loginNext = `/nouvel-an?niveau=${niveau}${selectedDay ? `&jour=${selectedDay}` : ""}`;

  return (
    <div className={styles.page}>
      {header}

      {edition.intro ? (
        <details className={styles.intro}>
          <summary>Règles et outils de la version {NYAOC_LABELS[niveau]}</summary>
          <div className="mt-3">
            <DsMarkdown source={edition.intro} />
          </div>
        </details>
      ) : null}

      <div className={styles.layout}>
        <nav className={styles.calendar} aria-label="Jours de décembre">
          <span className={styles.calendarTitle}>
            {teacher
              ? "Tous les jours (aperçu enseignant)"
              : signedIn
                ? `${solvedCount} étoile${solvedCount > 1 ? "s" : ""}${streak > 1 ? `, ${streak} jours d'affilée` : ""}`
                : "Jours ouverts"}
          </span>
          {Array.from({ length: NYAOC_DAYS }, (_, index) => index + 1).map((number) => {
            const day = byDay.get(number);
            const classes = `${styles.cell} ${day?.mine?.solvedAt ? styles.isSolved : ""} ${number === selectedDay ? styles.isCurrent : ""}`;
            return day ? (
              <Link
                key={number}
                href={`/nouvel-an?niveau=${niveau}&jour=${number}`}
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
          <span className={styles.legend}>Un jour s&apos;ouvre chaque matin à {edition.opensHour} h. Les jours passés restent disponibles.</span>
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
                key={`${niveau}-${selected.day}`}
                year={edition.year}
                niveau={niveau}
                day={selected.day}
                title={selected.title}
                solved={Boolean(selected.mine?.solvedAt)}
                savedCode={code?.saved ?? null}
                starterCode={code?.starter ?? ""}
                teacher={teacher}
                guest={!signedIn}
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
