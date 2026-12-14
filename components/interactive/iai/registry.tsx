import dynamic from 'next/dynamic';

/*
 * Widgets du parcours d'aperçu « IA et informatique » (content/iai), chargés à la demande comme les autres
 * widgets des cours. Ajoutés à la table des composants MDX dans app/cours/[niveaux]/[...slug]/page.tsx.
 */
export const IAI_WIDGETS = {
  ArbreDecision: dynamic(() => import('./ArbreDecision'), { loading: () => null }),
  Bigramme: dynamic(() => import('./Bigramme'), { loading: () => null }),
  ComparateurImpacts: dynamic(() => import('./ComparateurImpacts'), { loading: () => null }),
  Echantillonnage: dynamic(() => import('./Echantillonnage'), { loading: () => null }),
  MachineCompteurs: dynamic(() => import('./MachineCompteurs'), { loading: () => null }),
  MenaceParade: dynamic(() => import('./MenaceParade'), { loading: () => null }),
  Neurone: dynamic(() => import('./Neurone'), { loading: () => null }),
  Numerisation: dynamic(() => import('./Numerisation'), { loading: () => null }),
  Recommandeur: dynamic(() => import('./Recommandeur'), { loading: () => null }),
  TableauCroise: dynamic(() => import('./TableauCroise'), { loading: () => null }),
} as const;
