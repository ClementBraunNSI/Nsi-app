import Image from "next/image";
import Link from "@/components/Lien";
import { ArrowLeft, ChevronRight } from "lucide-react";
import { getAuthContext } from "@/lib/auth";
import { currentYear, defaultNiveau, NYAOC_LABELS, NYAOC_NIVEAUX, nyaocArchive, nyaocArchivesFor, nyaocCard, nyaocHref, nyaocStarted } from "@/lib/nyaoc";
import { nyaocOverview, type NyaocOverview } from "@/lib/nyaoc-server";
import EditionDays from "./EditionDays";
import styles from "./NyaocEditions.module.css";

type EditionCardProps = {
  year: number;
  overview: NyaocOverview | null;
  classe: string | null;
  guest: boolean;
  teacher: boolean;
};

/** Une édition : sa scène, son histoire en une phrase, puis ses versions avec l'avancement de l'élève. */
function EditionCard({ year, overview, classe, guest, teacher }: EditionCardProps) {
  const archive = nyaocArchive(year);
  const card = nyaocCard(year, overview?.title);
  const niveaux = archive?.niveaux ?? NYAOC_NIVEAUX;
  const mine = defaultNiveau(classe, niveaux);
  // Édition de l'année, avant son premier jour. L'enseignant voit déjà tous les jours.
  const waiting = !archive && !teacher && !nyaocStarted(year);
  return (
    <section className={styles.card} aria-labelledby={`edition-${year}`}>
      <Link href={nyaocHref(year, mine)} className={`${styles.cover}${card.cover.scene ? "" : ` ${styles.isPlain}`}`}>
        <Image src={card.cover.src} alt="" width={card.cover.width} height={card.cover.height} sizes="(max-width: 900px) 100vw, 50vw" priority />
        <div className={styles.name}>
          <small>{year}</small>
          <h2 id={`edition-${year}`}>{card.title}</h2>
        </div>
      </Link>
      <div className={styles.body}>
        {card.pitch && <p>{card.pitch}</p>}
        {waiting ? (
          <p className={styles.waiting}>Le premier problème s&apos;ouvre le 1er décembre à 7 h.</p>
        ) : (
          <nav aria-label={`Versions de l'édition ${year}`}>
            {niveaux.map((niveau) => (
              <Link key={niveau} href={nyaocHref(year, niveau)} className={`${styles.version}${classe && niveau === mine ? ` ${styles.isMine}` : ""}`}>
                <b>{NYAOC_LABELS[niveau]}</b>
                <EditionDays year={year} niveau={niveau} guest={guest} days={overview?.versions.find((version) => version.niveau === niveau)?.days ?? []} />
                <ChevronRight size={18} aria-hidden="true" />
              </Link>
            ))}
          </nav>
        )}
      </div>
    </section>
  );
}

/**
 * Page de choix : l'édition de l'année, puis les éditions passées que ce compte peut ouvrir. À partir du 21 janvier,
 * l'édition à venir attend d'être importée pour prendre place devant elles ; seule, elle annonce son ouverture.
 */
export default async function NyaocEditions() {
  const auth = await getAuthContext();
  const guest = !auth.user;
  const past = nyaocArchivesFor({ signedIn: !guest, isElevated: auth.isElevated, classe: auth.classe });
  const all = await Promise.all([currentYear(), ...past].map(async (year) => ({ year, overview: await nyaocOverview(auth, year) })));
  const editions = all.filter(({ year, overview }) => past.includes(year) || past.length === 0 || overview !== null || nyaocStarted(year));

  return (
    <div className={`mx-auto max-w-7xl px-4 sm:px-8 ${styles.page}`}>
      <Link href="/" className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--muted)] transition-colors hover:text-[var(--accent)]">
        <ArrowLeft size={16} aria-hidden /> Tous les cours
      </Link>
      <div className={styles.head}>
        <h1>New Year Advent of Code</h1>
        <p>Un problème Python à résoudre chaque jour de décembre.</p>
      </div>
      <div className={`${styles.cards}${editions.length === 1 ? ` ${styles.isSingle}` : ""}`}>
        {editions.map(({ year, overview }) => (
          <EditionCard key={year} year={year} overview={overview} classe={auth.classe} guest={guest} teacher={auth.isElevated} />
        ))}
      </div>
      {guest && (
        <p className={styles.signin}>
          <Link href="/connexion?next=%2Fnouvel-an">Se connecter</Link> pour enregistrer l&apos;avancement et ouvrir les éditions passées réservées à la classe.
        </p>
      )}
    </div>
  );
}
