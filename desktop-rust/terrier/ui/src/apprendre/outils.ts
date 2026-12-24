// Ce que partagent les activités : verdicts, machines retrouvées par leur identifiant, essai d'une liaison, questions
// dont la réponse se lit dans la simulation. Textes impersonnels (infinitif), comme sur le site.

import type { Noeud, Projet } from '../sim/projet';
import { diagnostiquer } from './diagnostic';
import { essayer, type Verdict } from './essai';

export const reussi = (message: string): Verdict => ({ ok: true, message });
export const ecart = (message: string): Verdict => ({ ok: false, message });

/** Machines de l'activité, retrouvées par leur identifiant (même renommées). */
export function machines<K extends string>(projet: Projet, ids: Record<K, string>): Record<K, Noeud> | Verdict {
  const trouvees = {} as Record<K, Noeud>;
  for (const [cle, id] of Object.entries(ids) as Array<[K, string]>) {
    const noeud = projet.noeuds.find((n) => n.id === id);
    if (!noeud) return ecart(`Une machine du réseau de départ a été supprimée (${id.toUpperCase()}) : « Recommencer » remet le réseau de départ.`);
    trouvees[cle] = noeud;
  }
  return trouvees;
}
export const estVerdict = (x: unknown): x is Verdict => typeof x === 'object' && x !== null && 'ok' in x && 'message' in x;

export const ip = (noeud: Noeud, carte = 0) => noeud.cartes[carte]?.ip.trim() ?? '';

/** A joint `cible` : diagnostic de la configuration, puis ping simulé. */
export async function joint(projet: Projet, a: Noeud, cible: string, attente = 0): Promise<string | null> {
  const diagnostic = diagnostiquer(projet, a, cible);
  if (diagnostic) return diagnostic;
  const ok = await essayer(projet, async (essai) => {
    if (attente) await essai.attendre(attente);
    return essai.ping(a, cible);
  });
  return ok ? null : `Le ping de ${a.nom} vers ${cible} n'aboutit pas.`;
}

// --- Questions -----------------------------------------------------------------------------------------------------

/**
 * Valeur à lire dans la simulation (échanges de données, ligne de commande) et à reporter dans le bandeau. La bonne
 * réponse n'est jamais écrite d'avance : la vérification la relève en simulant le réseau de l'élève.
 */
export type Question = {
  id: string;
  texte: string;
  type: 'nombre' | 'ip' | 'choix';
  /** Réponses proposées (type « choix »). */
  choix?: string[];
};

export type Reponses = Record<string, string>;

const FORME: Record<Question['type'], RegExp> = { nombre: /^\d+$/, ip: /^\d{1,3}(\.\d{1,3}){3}$/, choix: /./ };

/** Réponse débarrassée de ce qui ne change pas son sens : espaces, « routeurs », masque « /24 ». */
export function lireReponse(question: Question, reponses: Reponses): string {
  const brut = (reponses[question.id] ?? '').trim();
  if (question.type === 'nombre') return /^\d+(?=\s*[^\d.,\s]*$)/.exec(brut)?.[0].replace(/^0+(?=\d)/, '') ?? brut;
  if (question.type === 'ip') return brut.replace(/\s+/g, '').replace(/\/\d+$/, '');
  return brut;
}

/** Première question sans réponse, ou dont la réponse n'a pas la bonne forme (« trois », « 192.168.1 »). */
export function reponseManquante(questions: Question[], reponses: Reponses): Verdict | null {
  for (const [i, question] of questions.entries()) {
    const numero = questions.length > 1 ? ` ${i + 1}` : '';
    const reponse = lireReponse(question, reponses);
    if (!reponse) return ecart(`Il reste à répondre à la question${numero} : « ${question.texte} »`);
    if (FORME[question.type].test(reponse)) continue;
    return ecart(
      question.type === 'nombre'
        ? `Question${numero} : la réponse attendue est un nombre entier, écrit en chiffres.`
        : `Question${numero} : la réponse attendue est une adresse IP, quatre nombres séparés par des points.`,
    );
  }
  return null;
}
