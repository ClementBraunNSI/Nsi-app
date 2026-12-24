'use server';

import { cookies } from 'next/headers';
import { revalidatePath } from 'next/cache';
import { getAuthContext } from '@/lib/auth';
import { isElevatedUser } from '@/lib/course-access';
import { clearTemporaryPasswordFlag } from '@/lib/temporary-password';
import { CLASSE_ESSAI, COOKIE_RETOUR, COOKIE_VUE, DUREE_VUE, ecrireVue, estCompteEssai, etatDefi, etatEvaluation, prenomDe } from '@/lib/vue-eleve';
import { createAdminClient } from '@/utils/supabase/admin';
import { createClient } from '@/utils/supabase/server';

/*
 * Vue élève. L'enseignant prend la vraie session d'un élève fictif : pages, règles d'accès et enregistrements sont ceux
 * d'un élève, sans écran imité. Sa propre session attend dans un cookie que le navigateur ne lit pas.
 * Deux conditions, revérifiées à chaque passage : le demandeur est enseignant ou admin, et le compte visé est un élève de
 * la classe d'essai.
 */

type Session = Awaited<ReturnType<typeof createClient>>;
type AdminClient = NonNullable<ReturnType<typeof createAdminClient>>;
export type RefusVue = 'forbidden' | 'missing_key' | 'not_test' | 'failed';

async function estEnseignant(supabase: Session, admin: AdminClient) {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return false;
  const { data } = await admin.from('profiles').select('role').eq('id', user.id).maybeSingle();
  return isElevatedUser(data?.role);
}

async function oublierVue() {
  const boite = await cookies();
  boite.delete(COOKIE_RETOUR);
  boite.delete(COOKIE_VUE);
}

/** Ouvre le site comme cet élève fictif, depuis l'admin ou depuis la vue d'un autre. */
export async function ouvrirVueEleve(eleveId: string): Promise<{ error: RefusVue | null }> {
  const admin = createAdminClient();
  if (!admin) return { error: 'missing_key' };
  const boite = await cookies();
  const supabase = await createClient();

  // D'un élève fictif à l'autre : on repasse par la session de l'enseignant, qui prouve ses droits à chaque fois.
  if (!(await estEnseignant(supabase, admin))) {
    const retour = boite.get(COOKIE_RETOUR)?.value;
    if (!retour) return { error: 'forbidden' };
    const { error } = await supabase.auth.refreshSession({ refresh_token: retour });
    await oublierVue();
    if (error || !(await estEnseignant(supabase, admin))) return { error: 'forbidden' };
  }
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) return { error: 'forbidden' };

  const { data: classe } = await admin.from('profiles').select('id, full_name, email, role, classe').eq('role', 'student').eq('classe', CLASSE_ESSAI).order('full_name');
  const eleves = (classe ?? []).filter(estCompteEssai);
  const vise = eleves.find(({ id }) => id === eleveId);
  if (!vise?.email) return { error: 'not_test' };

  // Lien de connexion à usage unique, consommé ici même : aucun mail ne part et aucun mot de passe n'est touché.
  const { data: lien, error: refus } = await admin.auth.admin.generateLink({ type: 'magiclink', email: vise.email });
  if (refus || lien.user?.id !== vise.id) return { error: 'failed' };
  await clearTemporaryPasswordFlag(vise.id);
  const { data: ouverte, error } = await supabase.auth.verifyOtp({ token_hash: lien.properties.hashed_token, type: 'magiclink' });
  if (error || ouverte.user?.id !== vise.id) return { error: 'failed' };

  const commun = { path: '/', secure: process.env.NODE_ENV === 'production', maxAge: DUREE_VUE };
  boite.set(COOKIE_RETOUR, session.refresh_token, { ...commun, httpOnly: true, sameSite: 'strict' });
  boite.set(COOKIE_VUE, ecrireVue({ ici: vise.id, eleves: eleves.map(({ id, full_name }) => ({ id, prenom: prenomDe(full_name) })) }), { ...commun, sameSite: 'lax' });
  return { error: null };
}

/** Rend sa session à l'enseignant. `false` : elle a expiré, il faut se reconnecter. */
export async function quitterVueEleve(): Promise<boolean> {
  const retour = (await cookies()).get(COOKIE_RETOUR)?.value;
  const supabase = await createClient();
  await supabase.auth.signOut({ scope: 'local' });
  const reprise = retour ? await supabase.auth.refreshSession({ refresh_token: retour }) : null;
  await oublierVue();
  return Boolean(reprise?.data.session);
}

export type EleveEssai = { id: string; nom: string; prenom: string; moyenne: number | null; notes: number; exercices: number; defi: string; evaluation: string };
export type PageVueEleve = {
  /** La clé serveur est là : sans elle, aucune session ne peut être ouverte. */
  cle: boolean;
  eleves: EleveEssai[];
  defi: { id: string; title: string } | null;
  evaluation: { id: string; title: string } | null;
};

/** Élèves fictifs, avec leur état dans le défi et l'évaluation d'essai ouverts. Lecture par les droits de l'enseignant. */
export async function getVueEleve(): Promise<PageVueEleve | null> {
  const auth = await getAuthContext();
  if (!auth.user || !auth.isElevated) return null;
  const supabase = await createClient();
  const now = new Date().toISOString();
  const [profils, defis, evaluations] = await Promise.all([
    supabase.from('profiles').select('id, full_name, role, classe').eq('role', 'student').eq('classe', CLASSE_ESSAI).order('full_name'),
    supabase.from('challenges').select('id, title').contains('classes', [CLASSE_ESSAI]).lte('opens_at', now).gt('closes_at', now).order('opens_at', { ascending: false }).limit(1),
    supabase.from('evaluations').select('id, title').contains('classes', [CLASSE_ESSAI]).eq('status', 'ouverte').order('created_at', { ascending: false }).limit(1),
  ]);
  const eleves = (profils.data ?? []).filter(estCompteEssai);
  const ids = eleves.map(({ id }) => id);
  const [defi, evaluation] = [defis.data?.[0] ?? null, evaluations.data?.[0] ?? null];
  const [copies, reponses, faits] = await Promise.all([
    supabase.from('evaluation_attempts').select('user_id, evaluation_id, status, locked, total:result->>total').in('user_id', ids),
    defi ? supabase.from('challenge_submissions').select('user_id, started_at, finished_at, passed, locked').eq('challenge_id', defi.id).in('user_id', ids) : { data: [] },
    Promise.all(ids.map((id) => supabase.from('user_progress').select('id', { count: 'exact', head: true }).eq('user_id', id))),
  ]);
  return {
    cle: createAdminClient() !== null,
    defi,
    evaluation,
    eleves: eleves.map(({ id, full_name }, index) => {
      const miennes = (copies.data ?? []).filter((copie) => copie.user_id === id);
      const notes = miennes.map((copie) => (copie.total === null ? NaN : Number(copie.total))).filter(Number.isFinite);
      return {
        id,
        nom: full_name,
        prenom: prenomDe(full_name),
        moyenne: notes.length ? Math.round((notes.reduce((somme, note) => somme + note, 0) / notes.length) * 10) / 10 : null,
        notes: notes.length,
        exercices: faits[index].count ?? 0,
        defi: etatDefi((reponses.data ?? []).find((copie) => copie.user_id === id)),
        evaluation: etatEvaluation(miennes.find((copie) => copie.evaluation_id === evaluation?.id)),
      };
    }),
  };
}

/** Efface les copies des élèves fictifs dans le défi et l'évaluation d'essai ouverts : tout peut être refait. */
export async function recommencerEssais(): Promise<{ error: string | null }> {
  const page = await getVueEleve();
  if (!page) return { error: 'Réservé aux comptes enseignant et admin.' };
  const supabase = await createClient();
  const ids = page.eleves.map(({ id }) => id);
  const effaces = await Promise.all([
    page.evaluation ? supabase.from('evaluation_attempts').delete().eq('evaluation_id', page.evaluation.id).in('user_id', ids) : { error: null },
    page.defi ? supabase.from('challenge_submissions').delete().eq('challenge_id', page.defi.id).in('user_id', ids) : { error: null },
    page.defi ? supabase.from('challenge_incidents').delete().eq('challenge_id', page.defi.id).in('user_id', ids) : { error: null },
  ]);
  revalidatePath('/admin/vue-eleve');
  return { error: effaces.some(({ error }) => error) ? "Les copies n'ont pas pu être effacées." : null };
}
