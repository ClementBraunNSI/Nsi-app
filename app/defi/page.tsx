import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { listMyChallenges } from "@/app/actions/challenges";
import ChallengeSheet from "@/components/challenges/ChallengeSheet";
import ChallengeView from "@/components/challenges/ChallengeView";
import Horizon from "@/components/cours/Horizon";
import eleve from "@/components/espace/Eleve.module.css";
import { PageEleve } from "@/components/espace/PageEleve";
import { EnonceTravail } from "@/components/travail/EnonceTravail";
import { challengeDeadline } from "@/lib/challenges";
import { decorDe, saisonDe } from "@/lib/seasons";

export const dynamic = "force-dynamic";
// La vérification lance Python dans un processus séparé.
export const maxDuration = 60;
export const metadata = { title: "Défi du lundi", robots: { index: false } };

export default async function ChallengePage({ searchParams }: { searchParams: Promise<{ saison?: string; ouvert?: string }> }) {
  const auth = await requireUser("/defi");
  if (auth.isElevated) redirect("/admin/defis");
  const [{ saison, ouvert }, { challenges, streak }] = await Promise.all([searchParams, listMyChallenges()]);
  const now = new Date();
  const current = challenges[0]?.open ? challenges[0] : null;
  const deadline = current ? challengeDeadline(current.mine?.startedAt ?? null, current.timeLimitMinutes) : null;
  const enCours = current && !current.mine?.finishedAt && (deadline === null || deadline > now.getTime()) ? current : null;
  const enonces = Object.fromEntries((current?.exercises ?? []).map(({ id, label, statement }) => [id, <EnonceTravail key={id} label={label} contenu={statement} />]));

  // Les exercices ont leur propre page. Surveillé et pas encore réussi, le défi garde son écran verrouillé.
  if (ouvert && enCours && (!enCours.proctored || enCours.mine?.passed)) {
    return (
      <div className="course-shell course-sheet-page" data-decor={decorDe(saisonDe(saison, now))}>
        <Horizon />
        <ChallengeSheet challenge={enCours} enonces={enonces} />
      </div>
    );
  }
  if (ouvert) redirect("/defi");

  return (
    <PageEleve
      titre="Défi du lundi"
      texte="Un exercice inédit chaque semaine, à réussir avant le lundi suivant. La correction apparaît à la fin de la semaine."
      scene="defi"
      saison={saisonDe(saison, now)}
    >
      {challenges.length === 0 ? (
        <section aria-labelledby="defi-aucun">
          <h2 id="defi-aucun">Pas encore de défi</h2>
          <p className={eleve.aide}>{auth.classe ? "Le premier défi arrive lundi." : "Les défis sont réservés aux élèves inscrits dans une classe."}</p>
        </section>
      ) : (
        <ChallengeView challenges={challenges} streak={streak} enonces={enonces} />
      )}
    </PageEleve>
  );
}
