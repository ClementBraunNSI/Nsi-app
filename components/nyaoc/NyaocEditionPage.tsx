import Image from "next/image";
import Link from "@/components/Lien";
import { getAuthContext } from "@/lib/auth";
import { getMyNyaoc, getNyaocCode } from "@/app/actions/nyaoc";
import { insecable } from "@/app/applications/insecable";
import { DsMarkdown } from "@/components/ds/DsMarkdown";
import NyaocHead from "@/components/nyaoc/NyaocHead";
import NyaocSheet, { type NyaocSheetDay } from "@/components/nyaoc/NyaocSheet";
import {
  closedDayTitle,
  defaultNiveau,
  NYAOC_DAYS,
  NYAOC_LABELS,
  NYAOC_NIVEAUX,
  nyaocArchive,
  nyaocArchiveAllowed,
  nyaocCard,
  nyaocHref,
  nyaocStarted,
  parseDay,
  parseNiveau,
  type NyaocEditionView,
} from "@/lib/nyaoc";
import styles from "@/components/nyaoc/NyaocSheet.module.css";

export type NyaocSearchParams = { niveau?: string; jour?: string };

/** Tous les jours de l'édition, dans l'ordre : énoncé mis en forme quand le jour est ouvert, date sinon. */
function sheetDays(edition: NyaocEditionView, last: number): NyaocSheetDay[] {
  const byDay = new Map(edition.days.map((day) => [day.day, day]));
  return Array.from({ length: last }, (_, index) => index + 1).map((number) => {
    const day = byDay.get(number);
    if (!day) return { day: number, title: closedDayTitle(edition.year, number, edition.opensHour), statement: null, solved: false, classNote: null };
    const several = day.classSolved > 1;
    return {
      day: number,
      title: insecable(day.title),
      statement: <DsMarkdown source={day.statement} inSheet />,
      solved: Boolean(day.mine?.solvedAt),
      classNote: edition.classe && day.classSolved > 0
        ? `${day.classSolved} élève${several ? "s" : ""} de la classe ${several ? "l'ont" : "l'a"} résolu.`
        : null,
    };
  });
}

/**
 * Page d'une édition du New Year Advent of Code : celle de l'année, ou une édition passée réservée aux comptes des
 * classes prévues (lib/nyaoc.ts, NYAOC_EDITIONS).
 */
export default async function NyaocEditionPage({ year, params }: { year: number; params: NyaocSearchParams }) {
  const auth = await getAuthContext();
  const signedIn = Boolean(auth.user);
  const archive = nyaocArchive(year);
  const archiveYear = archive ? year : null;
  const niveaux = archive?.niveaux ?? NYAOC_NIVEAUX;
  const requestedNiveau = parseNiveau(params.niveau);
  const niveau = requestedNiveau && niveaux.includes(requestedNiveau) ? requestedNiveau : defaultNiveau(auth.classe, niveaux);
  const allowed = !archive || nyaocArchiveAllowed(year, { signedIn, isElevated: auth.isElevated, classe: auth.classe });
  const edition = allowed ? await getMyNyaoc(niveau, archiveYear) : null;
  const card = nyaocCard(year, edition?.title);

  if (!edition || edition.days.length === 0) {
    const reserved = `Cette édition est réservée aux élèves de ${niveaux.map((item) => NYAOC_LABELS[item]).join(" et de ")} NSI`;
    const notice = !allowed
      ? { title: "Édition réservée", text: signedIn ? `${reserved}.` : insecable(`${reserved} : il faut se connecter pour y accéder.`) }
      : archive || nyaocStarted(year)
        ? { title: "Édition indisponible pour le moment", text: "Les énoncés ne sont pas en ligne : revenir un peu plus tard." }
        : { title: "Le décollage approche", text: "Le premier problème s'ouvre le 1er décembre à 7 h." };
    return (
      <section className={`fiche is-page ${styles.edition}`}>
        <NyaocHead title={card.title} year={year} niveau={niveau} niveaux={[]} />
        <div className="fiche-carte is-seule">
          <div className={`fiche-choisir ${styles.notice}`}>
            <Image src={card.cover.src} alt="" width={card.cover.width} height={card.cover.height} sizes="(max-width: 767px) 100vw, 640px" priority />
            <h2>{notice.title}</h2>
            <p>{notice.text}</p>
            {!allowed && !signedIn && <Link href={`/connexion?next=${encodeURIComponent(nyaocHref(year))}`}>Se connecter</Link>}
          </div>
        </div>
      </section>
    );
  }

  // Jour affiché : celui de l'adresse, sinon le problème du jour ; dans une édition passée, le premier qui reste à faire.
  const requestedDay = parseDay(params.jour);
  const latest = edition.days[edition.days.length - 1];
  const start = edition.days.find((day) => day.day === requestedDay)
    ?? (archive ? edition.days.find((day) => !day.mine?.solvedAt) ?? edition.days[0] : latest);

  return (
    <NyaocSheet
      key={`${year}-${niveau}`}
      year={year}
      archive={archive !== null}
      title={card.title}
      niveau={niveau}
      niveaux={niveaux}
      days={sheetDays(edition, archive ? latest.day : NYAOC_DAYS)}
      opensHour={edition.opensHour}
      rules={edition.intro ? <DsMarkdown source={edition.intro} /> : null}
      startDay={start.day}
      startCode={await getNyaocCode(niveau, start.day, archiveYear)}
      teacher={auth.isElevated}
      guest={!signedIn}
    />
  );
}
