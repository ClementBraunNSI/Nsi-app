import Link from "@/components/Lien";
import { ArrowRight, KeyRound } from "lucide-react";
import { AdminPageHead } from "@/components/admin/AdminPageHead";

/** Plus › Aperçu IA et informatique : entrée du parcours caché content/iai (audience « apercu »). */
export default function AdminProgrammeIaiPage() {
  return (
    <div className="admin-page">
      <AdminPageHead
        title="Aperçu IA et informatique"
        description="Version de travail du futur programme de Seconde, en neuf chapitres. Le parcours n'apparaît ni sur l'accueil, ni dans la recherche, ni dans le plan du site. Les comptes admin et enseignant y ont accès directement ; un collègue sans compte l'ouvre avec le code d'accès, valable 60 jours dans son navigateur. La SNT actuelle reste inchangée."
      />
      <div className="flex flex-wrap gap-3">
        <Link
          href="/cours/iai"
          className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] px-4 py-2.5 text-sm font-semibold text-white"
        >
          Ouvrir le parcours <ArrowRight size={16} />
        </Link>
        <span className="inline-flex items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-2.5 text-sm text-[var(--muted)]">
          <KeyRound size={16} /> Adresse à transmettre avec le code : /cours/iai
        </span>
      </div>
    </div>
  );
}
