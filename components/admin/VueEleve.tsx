"use client";

import { useState } from "react";
import Link from "@/components/Lien";
import { useRouter } from "next/navigation";
import { Eye, RotateCcw } from "lucide-react";
import { ouvrirVueEleve, recommencerEssais, type PageVueEleve, type RefusVue } from "@/app/actions/vueEleve";

const REFUS: Record<RefusVue, string> = {
  forbidden: "La session de l'enseignant a expiré. Se reconnecter, puis recommencer.",
  missing_key: "La clé serveur manque : la vue élève ne peut pas s'ouvrir ici.",
  not_test: "Ce compte n'est pas un élève fictif : il ne peut pas être ouvert.",
  failed: "La session de l'élève n'a pas pu s'ouvrir. Recommencer dans un instant.",
};

/** Un élève fictif par ligne : son profil, où il en est dans les essais, et le bouton qui ouvre le site à sa place. */
export function VueEleve({ page: { cle, eleves, defi, evaluation } }: { page: PageVueEleve }) {
  const router = useRouter();
  const [attente, setAttente] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const ouvrir = async (id: string) => {
    setAttente(id);
    setMessage(null);
    const { error } = await ouvrirVueEleve(id).catch(() => ({ error: "failed" as const }));
    // Page entière rechargée : le navigateur repart avec la session de l'élève.
    if (!error) return window.location.assign("/espace");
    setMessage(REFUS[error]);
    setAttente(null);
  };
  const recommencer = async () => {
    setAttente("essais");
    const { error } = await recommencerEssais().catch(() => ({ error: "Les copies n'ont pas pu être effacées." }));
    setMessage(error ?? "Copies effacées : le défi et l'évaluation peuvent être refaits.");
    setAttente(null);
    router.refresh();
  };

  if (eleves.length === 0) return <p className="admin-muted">Aucun élève fictif dans la base.</p>;
  return (
    <>
      {cle ? null : (
        <p className="admin-muted">
          La clé serveur manque sur cet ordinateur : les boutons marchent sur le site en ligne, ou ici une fois la ligne <code>SUPABASE_SERVICE_ROLE_KEY</code> ajoutée à <code>.env.local</code>.
        </p>
      )}
      <div className="admin-table-wrap">
        <table className="admin-table">
          <thead>
            <tr>
              <th scope="col">Élève</th>
              <th scope="col">Moyenne</th>
              <th scope="col">Exercices validés</th>
              <th scope="col">Défi du lundi</th>
              <th scope="col">Évaluation</th>
              <th scope="col">
                <span className="sr-only">Ouvrir</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {eleves.map((eleve) => (
              <tr key={eleve.id}>
                <td className="admin-strong">{eleve.nom}</td>
                <td>{eleve.moyenne === null ? "Pas de note" : `${String(eleve.moyenne).replace(".", ",")} sur ${eleve.notes} note${eleve.notes > 1 ? "s" : ""}`}</td>
                <td>{eleve.exercices}</td>
                <td>{defi ? eleve.defi : "Aucun défi ouvert"}</td>
                <td>{evaluation ? eleve.evaluation : "Aucune évaluation ouverte"}</td>
                <td>
                  <button type="button" className="admin-btn is-small" disabled={!cle || attente !== null} onClick={() => ouvrir(eleve.id)}>
                    <Eye size={15} aria-hidden /> {attente === eleve.id ? "Ouverture…" : `Voir comme ${eleve.prenom}`}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p role="status" className={message ? "admin-muted" : "sr-only"}>
        {message}
      </p>
      {defi || evaluation ? (
        <section className="admin-card">
          <h2 className="admin-card-h">Défi et évaluation d&apos;essai</h2>
          <p className="admin-muted">Ils ne sont visibles que des élèves fictifs et ne comptent pas dans ce qui reste à corriger.</p>
          <div className="admin-next-actions">
            {defi ? (
              <Link className="admin-btn is-quiet is-small" href={`/admin/defis/${defi.id}`}>
                {defi.title}
              </Link>
            ) : null}
            {evaluation ? (
              <Link className="admin-btn is-quiet is-small" href={`/admin/evaluations/${evaluation.id}`}>
                {evaluation.title}
              </Link>
            ) : null}
            <button type="button" className="admin-btn is-quiet is-small" disabled={attente !== null} onClick={recommencer}>
              <RotateCcw size={15} aria-hidden /> {attente === "essais" ? "Effacement…" : "Effacer les copies pour recommencer"}
            </button>
          </div>
        </section>
      ) : null}
    </>
  );
}
