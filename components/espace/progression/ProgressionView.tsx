import Link from "@/components/Lien";
import { ArrowRight, FileCheck2, FileText } from "lucide-react";
import type { EspaceData } from "@/app/actions/espace";
import type { MyProgression } from "@/app/actions/progression";
import "@/app/cours/paysage.css";
import Lisiere from "@/components/cours/Lisiere";
import { ChapterList } from "@/components/espace/ChapterList";
import eleve from "@/components/espace/Eleve.module.css";
import { Entete, Sentier } from "@/components/espace/Entete";
import espace from "@/components/espace/Espace.module.css";
import { arrondi, Relief } from "@/components/espace/Relief";
import { Rewards } from "@/components/espace/Rewards";
import { Tools } from "@/components/espace/Tools";
import { exercisesByWeek, GRADE_KINDS, notionsToReview, on20, schoolYear, termOf, termsOf, termTrend, trend, weeksToShow, type Grade, type Notion } from "@/lib/progression";
import { decorDe, type SeasonId } from "@/lib/seasons";
import { showGrade } from "@/lib/student-copies";
import { WeeksChart } from "./Charts";
import styles from "./Progression.module.css";

const dayLabel = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", timeZone: "UTC" });
const shortDay = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short", timeZone: "UTC" });
const plural = (count: number, one: string, many = `${one}s`) => `${count} ${count > 1 ? many : one}`;

function GradeRow({ grade }: { grade: Grade }) {
  const value = on20(grade);
  return (
    <li className={styles.row}>
      <time dateTime={grade.day}>{shortDay.format(new Date(`${grade.day}T00:00:00Z`))}</time>
      <div className={styles.what}>
        <b>{grade.title}</b>
        <small>
          {GRADE_KINDS[grade.kind]}
          {grade.chapters ? `, ${grade.chapters}` : ""}
        </small>
        {grade.comment ? <p>{grade.comment}</p> : null}
      </div>
      <div className={styles.points}>
        {grade.points !== null ? (
          <>
            <b>{showGrade(grade.points)}</b>
            <span> / {showGrade(grade.max)}</span>
          </>
        ) : (
          <span>{grade.absent ? "Absent" : "Pas encore noté"}</span>
        )}
        {value !== null && grade.mean !== null ? <small>Classe : {showGrade((grade.mean * grade.max) / 20)}</small> : null}
      </div>
      <div className={styles.links}>
        {grade.copy ? (
          grade.copy.scanned ? (
            <a href={grade.copy.href} target="_blank" rel="noopener">
              <FileText size={16} aria-hidden /> Ma copie
            </a>
          ) : (
            <Link href={grade.copy.href}>
              <FileText size={16} aria-hidden /> Ma copie
            </Link>
          )
        ) : null}
        {grade.correction ? (
          <Link href={grade.correction.href} className={styles.main}>
            <FileCheck2 size={16} aria-hidden /> Correction
          </Link>
        ) : null}
      </div>
    </li>
  );
}

function Notions({ notions }: { notions: Notion[] }) {
  return (
    <section aria-labelledby="prog-notions">
      <h2 id="prog-notions">À retravailler</h2>
      <p className={eleve.aide}>Les notions où des points sont perdus dans les évaluations faites sur le site.</p>
      <ul className={styles.notions}>
        {notions.map((notion) => (
          <li key={notion.name}>
            <Link href={notion.from[0].href}>
              <span>
                <b>{notion.name}</b>
                <small>{notion.from.map((item) => item.title).join(", ")}</small>
              </span>
              <span className={styles.train}>
                S&apos;entraîner <ArrowRight size={15} aria-hidden />
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

type Waiting = MyProgression["waiting"][number];

function WaitingRow({ item }: { item: Waiting }) {
  return (
    <li className={styles.row}>
      <time dateTime={item.day}>{shortDay.format(new Date(`${item.day}T00:00:00Z`))}</time>
      <div className={styles.what}>
        <b>{item.title}</b>
        <small>Rendue le {dayLabel.format(new Date(`${item.day}T00:00:00Z`))}</small>
      </div>
      <div className={styles.points}>
        <span>En correction</span>
      </div>
    </li>
  );
}

/**
 * Page de l'élève : ce qu'il a fait, et rien d'autre. Les moyennes des trois trimestres en relief dans le paysage, puis les
 * notes, les copies, les corrections, les exercices et la progression, et les autres lieux de l'espace. Les comparaisons
 * portent sur l'élève lui-même ; la classe n'est donnée que par sa moyenne, à partir de cinq copies.
 */
export function ProgressionView({
  data,
  firstName,
  progress,
  badges,
  achievements,
  unread,
  challenge,
  today,
  saison,
}: {
  data: MyProgression;
  firstName: string;
  progress: EspaceData["progress"];
  badges: EspaceData["badges"];
  achievements: EspaceData["achievements"];
  unread: number;
  /** Un défi est ouvert et pas encore réussi. */
  challenge: boolean;
  today: string;
  saison: SeasonId | "aucune";
}) {
  const year = schoolYear(today);
  const grades = data.grades.filter((grade) => schoolYear(grade.day) === year);
  const older = data.grades.filter((grade) => schoolYear(grade.day) !== year);
  const terms = termsOf(grades);
  const current = termOf(today);
  // Début de trimestre, encore sans note : le grand nombre reste celui du dernier trimestre noté.
  const latest = [...terms].reverse().find((term) => term.mean !== null);
  const marked = [...terms].reverse().filter((term) => term.grades.length > 0 || data.waiting.some((item) => termOf(item.day) === term.index));
  const weeks = exercisesByWeek(data.days, today, weeksToShow(data.days, today));
  const thisWeek = weeks[weeks.length - 1].count;
  const yearCount = data.days.filter((day) => schoolYear(day) === year).length;
  const notions = notionsToReview(data.lost.filter((item) => schoolYear(item.day) === year));
  const place = `${[progress.level?.label, data.classe].filter(Boolean).join(", ")}${progress.level || data.classe ? ", année" : "Année"} ${year}.`;
  const hello = `Bonjour${firstName ? ` ${firstName}` : ""}`;
  // Sans classe et sans note (cours particuliers), les trimestres n'auraient rien à montrer.
  const noted = Boolean(data.classe || latest);

  return (
    <div className={`course-shell lvl-page ${eleve.page}`} data-decor={decorDe(saison)}>
      {noted ? (
        <header className={`${eleve.entete} ${eleve.annee}`}>
          <div className={eleve.fond} aria-hidden="true" />
          <div className={eleve.bande}>
            <div className={eleve.mots}>
              <h1>{hello}</h1>
              <p>{place}</p>
              {latest ? (
                <>
                  <div className={eleve.gros}>
                    <b>{arrondi(latest.mean!)}</b>
                    <span>
                      de moyenne au
                      <br />
                      {latest.name}
                    </span>
                  </div>
                  <p>{termTrend(terms) ?? trend(grades) ?? "Moyenne simple, sans coefficient."}</p>
                </>
              ) : (
                <p>Les moyennes apparaîtront ici avec les premières notes.</p>
              )}
            </div>
            <Relief terms={terms} current={current} />
          </div>
          <Sentier />
        </header>
      ) : (
        <Entete titre={hello} texte={place} scene="eleve" />
      )}

      <div className={`${eleve.bande} ${eleve.corps} ${styles.page} ${espace.page} sur-sol`}>
        {noted || data.waiting.length > 0 ? (
          <section aria-labelledby="prog-copies">
            <h2 id="prog-copies">Notes, copies et corrections</h2>
            {marked.length === 0 ? <p className={eleve.aide}>Les notes et les copies de l&apos;année apparaîtront ici dès leur publication.</p> : null}
            <div className={eleve.trimestres}>
              {marked.map((term) => (
                <section key={term.index} id={`trimestre-${term.index + 1}`} aria-labelledby={`trimestre-${term.index + 1}-titre`}>
                  <h3 id={`trimestre-${term.index + 1}-titre`}>
                    {term.name}
                    {term.mean !== null ? (
                      <small>
                        {arrondi(term.mean)} de moyenne, {plural(term.grades.filter((grade) => grade.points !== null).length, "note")}
                      </small>
                    ) : null}
                  </h3>
                  <ul className={styles.rows}>
                    {data.waiting
                      .filter((item) => termOf(item.day) === term.index)
                      .map((item) => (
                        <WaitingRow key={item.key} item={item} />
                      ))}
                    {term.grades.map((grade) => (
                      <GradeRow key={grade.key} grade={grade} />
                    ))}
                  </ul>
                </section>
              ))}
            </div>
            {older.length > 0 ? (
              <details className={espace.all}>
                <summary>Années précédentes : {plural(older.length, "note")}</summary>
                <ul className={styles.rows}>
                  {older.map((grade) => (
                    <GradeRow key={grade.key} grade={grade} />
                  ))}
                </ul>
              </details>
            ) : null}
          </section>
        ) : null}

        <div className={notions.length > 0 ? eleve.deux : undefined}>
          <section aria-labelledby="prog-exercices">
            <h2 id="prog-exercices">Exercices validés</h2>
            <p className={eleve.aide}>
              {yearCount > 0 ? `${plural(yearCount, "exercice")} cette année, dont ${thisWeek} cette semaine.` : "Aucun exercice validé cette année pour le moment."}
            </p>
            {yearCount > 0 ? <WeeksChart weeks={weeks} /> : null}
          </section>
          {notions.length > 0 ? <Notions notions={notions} /> : null}
        </div>

        <div>
          <ChapterList progress={progress} />
          <Rewards badges={badges} achievements={achievements} />
        </div>
      </div>

      <div className="sur-sol">
        <Tools classe={data.classe} unread={unread} challenge={challenge} saison={saison} />
      </div>
      <Lisiere />
    </div>
  );
}
