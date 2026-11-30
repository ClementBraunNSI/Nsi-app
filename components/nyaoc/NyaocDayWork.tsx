"use client";

import { useMemo, useState } from "react";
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
};

/** Éditeur du jour : « Exécuter » dans le navigateur, « Vérifier » sur le serveur avec les données de l'élève. */
export default function NyaocDayWork({ year, niveau, day, title, solved: solvedAtStart, savedCode, starterCode, teacher }: Props) {
  const router = useRouter();
  const [solved, setSolved] = useState(solvedAtStart);
  const lab = useMemo<LabExercise>(
    () => ({
      id: nyaocLabId(year, niveau, day),
      label: `Jour ${day} : ${title}`,
      courseId: "nouvel-an",
      courseTitle: `New Year Advent of Code (${NYAOC_LABELS[niveau]})`,
      content: "",
      starterCode,
      chapter: "",
      level: "",
      fileName: "nouvel-an",
      type: "python",
      hasVerification: true,
    }),
    [year, niveau, day, title, starterCode],
  );

  return (
    <div className={styles.work}>
      {teacher ? (
        <p className={styles.message}>
          Compte enseignant : tous les jours sont ouverts, la vérification utilise la graine d&apos;exemple 2027 et rien n&apos;est enregistré.
        </p>
      ) : solved ? (
        <p className={styles.solved}>Jour résolu. Le code reste modifiable ; le jour suivant s&apos;ouvre demain à 7 h.</p>
      ) : null}
      <ExerciseWorkspace
        exercise={lab}
        nav={null}
        embedded
        initialCode={savedCode ?? undefined}
        resultsKey={lab.id}
        checker={(code) => checkNyaoc(niveau, day, code)}
        onCompleted={() => {
          if (!teacher && !solved) {
            setSolved(true);
            router.refresh();
          }
        }}
      />
    </div>
  );
}
