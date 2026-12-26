"use client";

import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import Image, { getImageProps } from "next/image";
import Link from "@/components/Lien";
import { Check } from "lucide-react";
import type { ExerciseCheckResult, LabExercise } from "@/lib/exercise-catalog";
import { checkNyaoc, getNyaocCode } from "@/app/actions/nyaoc";
import { LevelBar, type Progress } from "@/components/sheet/LevelBar";
import { SheetIde } from "@/components/sheet/SheetIde";
import { SheetArrows, useSheetMove } from "@/components/sheet/SheetMove";
import { SheetPanel } from "@/components/sheet/SheetPanel";
import type { Success } from "@/components/sheet/SheetResult";
import { levelTint, type SheetEntry } from "@/lib/exercise-sheet";
import { dayOpensAt, NYAOC_LABELS, nyaocDate, nyaocDayArt, nyaocGuestKeys, nyaocHref, nyaocLabId, nyaocWeeks, type NyaocNiveau } from "@/lib/nyaoc";
import NyaocHead from "./NyaocHead";
import styles from "./NyaocSheet.module.css";

export type NyaocSheetDay = {
  day: number;
  /** Titre du problème ; pour un jour fermé, sa date. */
  title: string;
  /** Énoncé mis en forme par le serveur ; `null` pour un jour fermé. */
  statement: ReactNode;
  solved: boolean;
  /** « 3 élèves de la classe l'ont résolu. » */
  classNote: string | null;
};

type NyaocSheetProps = {
  year: number;
  /** Édition passée : la vérification passe l'année au serveur. */
  archive: boolean;
  title: string;
  niveau: NyaocNiveau;
  niveaux: NyaocNiveau[];
  days: NyaocSheetDay[];
  opensHour: number;
  rules: ReactNode;
  startDay: number;
  startCode: { saved: string | null; starter: string };
  teacher: boolean;
  /** Visiteur sans compte : jeu de données et réussite gardés dans ce navigateur, rien en base. */
  guest: boolean;
};

/** Largeur de la colonne de l'énoncé, donc de la scène. */
const SCENE_SIZES = "(max-width: 767px) 100vw, 40vw";
/** Au-delà, le titre est écrit un peu plus petit : il doit tenir dans la partie vide de la scène. */
const LONG_TITLE = 32;

function readLocal(key: string) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeLocal(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* stockage indisponible : le visiteur repartira d'un autre jeu de données */
  }
}

/**
 * Une édition du New Year Advent of Code, sur le modèle des fiches d'exercices : les jours en barre, l'énoncé sous
 * l'illustration du jour, le code à droite. « Vérifier » passe par le serveur, avec des données propres à chaque élève.
 */
export default function NyaocSheet({ year, archive, title, niveau, niveaux, days, opensHour, rules, startDay, startCode, teacher, guest }: NyaocSheetProps) {
  const idOf = (day: number) => nyaocLabId(year, niveau, day);
  const [selected, setSelected] = useState(startDay);
  /** Jours réussis pendant la visite, ou gardés par le navigateur d'un visiteur. */
  const [passed, setPassed] = useState<Set<string>>(() => new Set());
  const [ready, setReady] = useState(!guest);
  const [progress, setProgress] = useState<Progress | null>(null);
  const [resultSlot, setResultSlot] = useState<HTMLElement | null>(null);
  /** Augmente à chaque vérification enregistrée : les jours suivants repartent du code vérifié. */
  const [revision, setRevision] = useState(0);
  /** Code vérifié de chaque jour, puis code tapé pendant la visite : ils passent avant le brouillon du navigateur. */
  const codes = useRef(new Map<string, string>());
  /** Jour déjà réussi quand sa vérification est partie : la page peut se mettre à jour avant le résultat. */
  const repeated = useRef(new Map<string, boolean>());
  const { card, statement, ghost, arrow, move, start } = useSheetMove();

  const groups = useMemo(
    () => nyaocWeeks(days).map((week) => ({
      name: week.name,
      items: week.days.map(({ day, title: name }): SheetEntry => (
        { id: nyaocLabId(year, niveau, day), label: name, type: "python", number: String(day), title: name, difficulty: week.name, reading: false }
      )),
    })),
    [days, year, niveau],
  );
  const solved = useMemo(
    () => new Set([...days.filter((day) => day.solved).map((day) => nyaocLabId(year, niveau, day.day)), ...passed]),
    [days, passed, year, niveau],
  );
  const open = days.filter((day) => day.statement !== null);
  const current = open.find((day) => day.day === selected) ?? open[open.length - 1];
  const currentId = idOf(current.day);
  const rank = open.indexOf(current);
  const previous = open[rank - 1] ?? null;
  const following = days.find((day) => day.day === current.day + 1) ?? null;
  const next = following && following.statement !== null ? following : null;
  const week = Math.max(0, groups.findIndex((group) => group.items.some((item) => item.id === currentId)));

  // Visiteur : ses réussites sont gardées par le navigateur.
  useEffect(() => {
    if (!guest) return;
    setPassed(new Set(days.map((day) => idOf(day.day)).filter((id) => readLocal(nyaocGuestKeys(id).solved) === "1")));
    setReady(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // La scène du jour suivant se charge d'avance : le changement de jour se fait sans fond vide.
  const nextArt = next ? nyaocDayArt(next.day, year) : null;
  useEffect(() => {
    if (!nextArt?.scene) return;
    const { props } = getImageProps({ src: nextArt.src, alt: "", width: nextArt.width, height: nextArt.height, sizes: SCENE_SIZES });
    const image = new window.Image();
    image.sizes = props.sizes ?? "";
    image.srcset = props.srcSet ?? "";
    image.src = props.src;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nextArt?.src]);

  const choose = (day: number) => {
    if (day === current.day || !open.some((item) => item.day === day)) return;
    start(day < current.day ? -1 : 1);
    setProgress(null);
    setSelected(day);
    window.history.replaceState(null, "", nyaocHref(year, niveau, day));
  };

  const load = async (id: string): Promise<LabExercise | null> => {
    const target = days.find((day) => idOf(day.day) === id);
    if (!target) return null;
    // Sans compte élève, tous les jours partent du même code ; sinon, du dernier code vérifié d'un jour précédent.
    const code = guest || teacher || (target.day === startDay && revision === 0)
      ? startCode
      : await getNyaocCode(niveau, target.day, archive ? year : null);
    if (code.saved !== null && !codes.current.has(id)) codes.current.set(id, code.saved);
    return {
      id,
      label: `Jour ${target.day} : ${target.title}`,
      courseId: "nouvel-an",
      courseTitle: `New Year Advent of Code${archive ? ` ${year}` : ""} (${NYAOC_LABELS[niveau]})`,
      content: "",
      starterCode: code.starter,
      chapter: "",
      level: "",
      fileName: "nouvel-an",
      type: "python",
      hasVerification: true,
    };
  };

  const check = async (code: string): Promise<ExerciseCheckResult> => {
    repeated.current.set(currentId, solved.has(currentId));
    if (guest) {
      const { data } = nyaocGuestKeys(currentId);
      const result = await checkNyaoc(niveau, current.day, code, readLocal(data));
      if (result.guestToken) writeLocal(data, result.guestToken);
      return result;
    }
    const result = await checkNyaoc(niveau, current.day, code, null, archive ? year : null);
    if (teacher) return { ...result, report: { ...result.report, validationNote: "Données d'exemple, rien n'est enregistré." } };
    if (result.recorded) setRevision((count) => count + 1);
    return result;
  };

  const markSolved = (id: string) => {
    if (repeated.current.get(id)) return;
    const home = groups.find((group) => group.items.some((item) => item.id === id));
    setPassed((before) => new Set(before).add(id));
    setProgress({ id, levelDone: Boolean(home?.items.every((item) => item.id === id || solved.has(item.id))), opened: [] });
    if (guest) writeLocal(nyaocGuestKeys(id).solved, "1");
  };

  const finished = progress?.id === currentId && progress.levelDone;
  const success: Success = {
    title: !finished
      ? `Jour ${current.day} réussi`
      : days.every((day) => solved.has(idOf(day.day))) ? "Édition terminée" : `${groups[week].name} terminés`,
    note: next || !following
      ? undefined
      : dayOpensAt(year, following.day, opensHour).getTime() > Date.now()
        ? `Le jour ${following.day} s'ouvre le ${nyaocDate(following.day)} à ${opensHour} h.`
        : `Le jour ${following.day} n'est pas encore disponible.`,
    onNext: next ? () => choose(next.day) : undefined,
    nextTitle: next ? `Jour ${next.day} : ${next.title}` : undefined,
    nextLabel: "Jour suivant",
  };

  const step = (day: NyaocSheetDay | null) => (day ? { name: `jour ${day.day}, ${day.title}`, go: () => choose(day.day) } : null);
  const isDone = solved.has(currentId);
  const art = nyaocDayArt(current.day, year);

  return (
    <section className={`fiche is-page ${styles.edition}`}>
      <NyaocHead
        title={title}
        year={year}
        niveau={niveau}
        niveaux={niveaux}
        day={current.day}
        tools={rules ? <SheetPanel label="Règles" title="Règles de l'édition">{rules}</SheetPanel> : null}
      >
        <LevelBar
          groups={groups}
          currentId={currentId}
          done={solved}
          ready={ready}
          isLocked={(id) => !open.some((day) => idOf(day.day) === id)}
          gate={null}
          progress={progress}
          onChoose={(id) => choose(days.find((day) => idOf(day.day) === id)?.day ?? current.day)}
          label="Jours de l'édition"
          lockedNote={`Un jour s'ouvre chaque matin à ${opensHour} h.`}
        />
      </NyaocHead>

      <div
        ref={card}
        className={`fiche-carte${move.count > 0 ? " is-change" : ""}`}
        style={{ ...levelTint(week, groups.length), "--sens": move.direction } as CSSProperties}
      >
        <div className="fiche-gauche">
          {/* La clé remet le défilement à zéro d'un jour à l'autre. */}
          <article key={current.day} ref={statement} className="fiche-sujet" tabIndex={-1} aria-label={`Jour ${current.day} : ${current.title}`}>
            <div className={`${styles.scene}${art.scene ? "" : ` ${styles.isPlain}`}`}>
              <div className={styles.cartel}>
                <span className={`fiche-tuile${isDone ? " is-fait" : ""}${progress?.id === currentId ? " is-nouveau" : ""}`}>
                  {isDone && <Check size={13} aria-hidden="true" />}
                  Jour {current.day}
                  {isDone && <span className="sr-only">, réussi</span>}
                </span>
                <h2 className={current.title.length > LONG_TITLE ? styles.isLong : undefined}>{current.title}</h2>
                <SheetArrows previous={step(previous)} next={step(next)} arrow={arrow} />
              </div>
              <Image src={art.src} alt={art.alt} width={art.width} height={art.height} sizes={SCENE_SIZES} priority />
            </div>
            <div className="fiche-corps course-prose ds-prose">{current.statement}</div>
            {current.classNote && <p className={styles.classe}>{current.classNote}</p>}
            {guest && (
              <p className="fiche-connexion">
                <span>Sans compte, le code et la réussite restent dans ce navigateur.</span>
                <Link href={`/connexion?next=${encodeURIComponent(nyaocHref(year, niveau, current.day))}`}>Se connecter</Link>
              </p>
            )}
          </article>
          <div ref={setResultSlot} className="fiche-place" />
          <div ref={ghost} className="fiche-ombre" aria-hidden="true" />
        </div>

        <SheetIde
          exerciseId={currentId}
          nextId={next ? idOf(next.day) : null}
          load={load}
          unavailable={<p>Éditeur indisponible : recharger la page dans un instant.</p>}
          slot={resultSlot}
          direction={move.direction}
          success={success}
          fox={archive ? "/images/fox_2.png" : "/images/fox_astronaute.png"}
          onCompleted={markSolved}
          checker={check}
          codeFor={(id) => codes.current.get(id)}
          onCodeChange={(id, code) => codes.current.set(id, code)}
          revision={revision}
        />
      </div>
    </section>
  );
}
