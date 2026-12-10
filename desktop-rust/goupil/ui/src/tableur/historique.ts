// Classeur en cours de modification, avec l'historique pour Annuler et Rétablir. Chaque modification travaille sur une
// copie : les états passés restent intacts, et « modifié depuis l'enregistrement » se lit en comparant des références.

import { useCallback, useState } from 'react';
import { copie, type Classeur } from './classeur';

const PROFONDEUR = 100;

export type EtatClasseur = { present: Classeur; passe: Classeur[]; futur: Classeur[]; f: number };

export function etatDe(classeur: Classeur): EtatClasseur {
  return { present: classeur, passe: [], futur: [], f: Math.min(classeur.active, classeur.feuilles.length - 1) };
}

export type Historique = ReturnType<typeof useHistorique>;

export function useHistorique(initial: () => EtatClasseur) {
  const [etat, setEtat] = useState(initial);

  /** Modifie une copie du classeur ; `changer` peut renvoyer false pour ne rien changer. */
  const modifier = useCallback((changer: (c: Classeur, f: number) => boolean | void) => {
    setEtat((e) => {
      const suivant = copie(e.present);
      if (changer(suivant, e.f) === false) return e;
      return { ...e, present: suivant, passe: [...e.passe.slice(-(PROFONDEUR - 1)), e.present], futur: [], f: Math.min(e.f, suivant.feuilles.length - 1) };
    });
  }, []);

  /** Suite d'un geste (graphique déplacé, colonne élargie) : modifie le classeur sans nouvelle étape d'historique. */
  const prolonger = useCallback((changer: (c: Classeur, f: number) => boolean | void) => {
    setEtat((e) => {
      const suivant = copie(e.present);
      if (changer(suivant, e.f) === false) return e;
      return { ...e, present: suivant, futur: [] };
    });
  }, []);

  const annuler = useCallback(() => {
    setEtat((e) => {
      if (!e.passe.length) return e;
      const present = e.passe[e.passe.length - 1];
      return { present, passe: e.passe.slice(0, -1), futur: [e.present, ...e.futur], f: Math.min(e.f, present.feuilles.length - 1) };
    });
  }, []);

  const retablir = useCallback(() => {
    setEtat((e) => {
      if (!e.futur.length) return e;
      const present = e.futur[0];
      return { present, passe: [...e.passe, e.present], futur: e.futur.slice(1), f: Math.min(e.f, present.feuilles.length - 1) };
    });
  }, []);

  const choisirFeuille = useCallback((f: number) => setEtat((e) => (f === e.f || f < 0 || f >= e.present.feuilles.length ? e : { ...e, f })), []);
  const remplacer = useCallback((nouveau: EtatClasseur) => setEtat(nouveau), []);

  return { etat, modifier, prolonger, annuler, retablir, choisirFeuille, remplacer };
}
