"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ExerciseWorkspace } from "@/components/lab/ExerciseWorkspace";
import { checkNyaoc } from "@/app/actions/nyaoc";
import type { LabExercise } from "@/app/actions/getExercises";
import { nyaocLabId, NYAOC_LABELS, type NyaocNiveau } from "@/lib/nyaoc";
import styles from "./Nyaoc.module.css";

type Props = {
  year: number;
  niveau: NyaocNiveau;
  day: number;
  title: string;
  solved: boolean;
  /** Code vérifié de ce jour : passe avant le brouillon du navigateur. */
  savedCode: string | null;
  /** Code de départ : dernier code vérifié d'un jour précédent, ou code de départ de la version. */
  starterCode: string;
  teacher: boolean;
  /** Visiteur sans compte : jeu de données et réussite gardés dans ce navigateur, rien en base. */
  guest?: boolean;
  /** Édition passée (page /nouvel-an/<année>) : la vérification passe l'année au serveur. */
  archive?: boolean;
};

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

/** Éditeur du jour : « Exécuter » dans le navigateur, « Vérifier » sur le serveur avec des données personnelles. */
export default function NyaocDayWork({ year, niveau, day, title, solved: solvedAtStart, savedCode, starterCode, teacher, guest = false, archive = false }: Props) {
  const router = useRouter();
  const [solved, setSolved] = useState(solvedAtStart);
  const labId = nyaocLabId(year, niveau, day);
  const dataKey = `nyaoc-donnees-${labId}`;
  const solvedKey = `nyaoc-reussi-${labId}`;

  // Visiteur : la réussite est gardée par le navigateur.
  useEffect(() => {
    if (guest && readLocal(solvedKey) === "1") setSolved(true);
  }, [guest, solvedKey]);

  const lab = useMemo<LabExercise>(
    () => ({
      id: labId,
      label: `Jour ${day} : ${title}`,
      courseId: "nouvel-an",
      courseTitle: `New Year Advent of Code${archive ? ` ${year}` : ""} (${NYAOC_LABELS[niveau]})`,
      content: "",
      starterCode,
      chapter: "",
      level: "",
      fileName: "nouvel-an",
      type: "python",
      hasVerification: true,
    }),
    [labId, niveau, day, title, starterCode, archive, year],
  );

  const check = async (code: string) => {
    // Édition passée : l'année est passée au serveur, qui vérifie que ce compte y a accès.
    if (!guest) return checkNyaoc(niveau, day, code, null, archive ? year : null);
    const result = await checkNyaoc(niveau, day, code, readLocal(dataKey));
    if (result.guestToken) writeLocal(dataKey, result.guestToken);
    return result;
  };

  return (
    <div className={styles.work}>
      {teacher ? (
        <p className={styles.message}>
          Compte enseignant : tous les jours sont ouverts, la vérification utilise la graine d&apos;exemple 2027 et rien n&apos;est enregistré.
        </p>
      ) : solved ? (
        <p className={styles.solved}>
          Jour résolu.{" "}
          {guest
            ? "La réussite est gardée dans ce navigateur."
            : archive
              ? "Le code reste modifiable ; tous les jours de cette édition sont ouverts."
              : "Le code reste modifiable ; le jour suivant s'ouvre demain à 7 h."}
        </p>
      ) : null}
      <ExerciseWorkspace
        exercise={lab}
        nav={null}
        embedded
        initialCode={savedCode ?? undefined}
        resultsKey={lab.id}
        checker={check}
        onCompleted={() => {
          if (teacher || solved) return;
          setSolved(true);
          if (guest) writeLocal(solvedKey, "1");
          else router.refresh();
        }}
      />
    </div>
  );
}
