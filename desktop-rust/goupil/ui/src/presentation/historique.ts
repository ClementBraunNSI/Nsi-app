// Présentation en cours de modification, avec l'historique pour Annuler et Rétablir (même principe que le tableur :
// chaque modification travaille sur une copie, les états passés restent intacts).

import { useCallback, useState } from 'react';
import type { Presentation } from './modele';

const PROFONDEUR = 100;

type Etat = { present: Presentation; passe: Presentation[]; futur: Presentation[] };
export type HistoriquePres = ReturnType<typeof useHistoriquePres>;

export function useHistoriquePres(initial: () => Presentation) {
  const [etat, setEtat] = useState<Etat>(() => ({ present: initial(), passe: [], futur: [] }));

  const modifier = useCallback((changer: (p: Presentation) => boolean | void) => {
    setEtat((e) => {
      const suivant = structuredClone(e.present);
      if (changer(suivant) === false) return e;
      return { present: suivant, passe: [...e.passe.slice(-(PROFONDEUR - 1)), e.present], futur: [] };
    });
  }, []);

  /** Suite d'un geste (élément déplacé, notes tapées) : sans nouvelle étape d'historique. */
  const prolonger = useCallback((changer: (p: Presentation) => boolean | void) => {
    setEtat((e) => {
      const suivant = structuredClone(e.present);
      if (changer(suivant) === false) return e;
      return { ...e, present: suivant, futur: [] };
    });
  }, []);

  const annuler = useCallback(() => setEtat((e) => (e.passe.length ? { present: e.passe[e.passe.length - 1], passe: e.passe.slice(0, -1), futur: [e.present, ...e.futur] } : e)), []);
  const retablir = useCallback(() => setEtat((e) => (e.futur.length ? { present: e.futur[0], passe: [...e.passe, e.present], futur: e.futur.slice(1) } : e)), []);
  const remplacer = useCallback((p: Presentation) => setEtat({ present: p, passe: [], futur: [] }), []);

  return { etat, modifier, prolonger, annuler, retablir, remplacer };
}
