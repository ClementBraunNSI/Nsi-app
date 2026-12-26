"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { Trophy } from "lucide-react";
import { checkChallenge, startChallenge } from "@/app/actions/challenges";
import type { ExerciceTravail } from "@/components/travail/FeuilleTravail";
import { mentionInterdits } from "@/components/travail/Interdits";
import type { Achievement } from "@/lib/achievements";
import { bonusLevelsPassed, challengeAchievement, challengeDeadline, challengeGroups, type MyChallenge } from "@/lib/challenges";
import { dernierCode, exerciceTravail, titreExercice } from "@/lib/feuille-travail";

/** Succès du défi au format attendu par la fenêtre « Nouveau succès ». */
function asAchievement(id: string): Achievement | null {
  const item = challengeAchievement(id);
  if (!item) return null;
  return { id: item.id, title: item.title, description: item.description, icon: Trophy, color: "", condition: () => false };
}

/**
 * Défi de la semaine d'un élève : exercices, temps restant, réussites et vérification. Sert à la page du défi, à la
 * feuille d'exercices et à l'écran surveillé. `chrono` : la feuille s'ouvre, le temps d'un défi sans surveillance part.
 */
export function useDefi(challenge: MyChallenge, enonces: Record<string, ReactNode>, chrono = false) {
  const router = useRouter();
  const answers = useMemo(() => challenge.mine?.answers ?? {}, [challenge.mine?.answers]);
  const [startedAt, setStartedAt] = useState<string | null>(challenge.mine?.startedAt ?? null);
  const [now, setNow] = useState(() => Date.now());
  const [serverExpired, setServerExpired] = useState(false);
  const [passedNow, setPassedNow] = useState<string[]>([]);

  // Le serveur garde la première heure de départ. Défi surveillé : il part au clic sur « commencer », une fois l'écran partagé.
  const part = chrono && Boolean(challenge.timeLimitMinutes) && !challenge.proctored;
  useEffect(() => {
    if (!part) return;
    let cancelled = false;
    void startChallenge(challenge.id).then((value) => {
      if (!cancelled && value) setStartedAt(value);
    });
    return () => {
      cancelled = true;
    };
  }, [challenge.id, part]);

  const deadline = challengeDeadline(startedAt, challenge.timeLimitMinutes);
  useEffect(() => {
    if (deadline === null) return;
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [deadline]);
  const remaining = deadline === null ? null : deadline - now;

  // Un exercice et ses niveaux bonus : seul le niveau 1 compte pour valider le défi.
  const groups = useMemo(() => challengeGroups(challenge.exercises), [challenge.exercises]);
  const passed = useMemo(
    () => new Set([...challenge.exercises.filter(({ id }) => answers[id]?.passed).map(({ id }) => id), ...passedNow]),
    [answers, challenge.exercises, passedNow],
  );
  const passedCount = groups.filter((group) => passed.has(group.id)).length;

  const sheet = useMemo<ExerciceTravail[]>(
    () => groups.map(({ id, levels }) => ({
      id,
      titre: titreExercice(levels[0].label),
      lab: exerciceTravail(`defi-${challenge.id}-${id}`, levels[0], { courseId: "defi", titre: challenge.title, verifie: true }),
      niveaux: levels.map((level, index) => ({
        id: level.id,
        enonce: enonces[level.id],
        fait: passed.has(level.id),
        ouvert: index === 0 || passed.has(levels[index - 1].id),
        precision: mentionInterdits(level.forbidden, levels.length > 1),
      })),
    })),
    [challenge.id, challenge.title, enonces, groups, passed],
  );

  return {
    answers,
    deadline,
    remaining,
    setStartedAt,
    startedAt,
    sheet,
    /** Codes repris à l'ouverture, par exercice. */
    savedCodes: useMemo(() => Object.fromEntries(groups.map(({ id, levels }) => [id, dernierCode(levels, answers)])), [answers, groups]),
    expired: serverExpired || (remaining !== null && remaining <= 0),
    isPassed: (id: string) => passed.has(id),
    count: groups.length,
    passedCount,
    allPassed: groups.length > 0 && passedCount === groups.length,
    hasBonus: groups.some(({ levels }) => levels.length > 1),
    bonusPassed: bonusLevelsPassed(challenge.exercises, Object.fromEntries([...passed].map((id) => [id, { code: "", passed: true, attempts: 1 }]))),
    onPassed: (id: string) => {
      setPassedNow((ids) => (ids.includes(id) ? ids : [...ids, id]));
      router.refresh();
    },
    checker: async (id: string, code: string) => {
      const result = await checkChallenge(challenge.id, id, code);
      if (result.expired) setServerExpired(true);
      return {
        report: result.report,
        newBadge: false,
        recorded: result.recorded,
        newAchievements: result.newAchievements.map(asAchievement).filter((item): item is Achievement => item !== null),
      };
    },
  };
}
