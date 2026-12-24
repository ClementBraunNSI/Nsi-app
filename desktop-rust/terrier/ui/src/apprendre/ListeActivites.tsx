// Liste des activités : un niveau à la fois, groupées par thème, avec la progression du niveau et de quoi reprendre
// là où l'élève s'était arrêté.

import { useState } from 'react';
import { IconeAvance, IconeCoche } from '../icons';
import { ACTIVITES, NIVEAUX, type Activite, type Niveau } from './activites';

const duNiveau = (niveau: Niveau) => ACTIVITES.filter((a) => a.niveau === niveau);

/** Activité proposée en tête de liste : celle en cours, sinon la dernière commencée, sinon la première à faire. */
export function aReprendre(reussies: string[], entamees: string[], enCours: string | null, derniere: string | null): { activite: Activite; etat: 'en-cours' | 'commencee' | 'a-faire' } | null {
  const trouver = (id: string | null) => ACTIVITES.find((a) => a.id === id);
  const courante = trouver(enCours);
  if (courante) return { activite: courante, etat: 'en-cours' };
  const laissee = trouver(derniere);
  if (laissee && !reussies.includes(laissee.id) && entamees.includes(laissee.id)) return { activite: laissee, etat: 'commencee' };
  const suivante = ACTIVITES.slice(laissee ? ACTIVITES.indexOf(laissee) : 0).find((a) => !reussies.includes(a.id)) ?? ACTIVITES.find((a) => !reussies.includes(a.id));
  return suivante ? { activite: suivante, etat: 'a-faire' } : null;
}

const ACTIONS = { 'en-cours': 'Activité en cours', commencee: 'Reprendre', 'a-faire': 'À faire ensuite' };

export function ListeActivites({
  reussies,
  entamees,
  enCours,
  derniere,
  commencer,
  revenir,
  effacer,
}: {
  reussies: string[];
  /** Activités dont le travail est gardé (réseau modifié ou réponses écrites). */
  entamees: string[];
  enCours: string | null;
  derniere: string | null;
  commencer: (activite: Activite) => void;
  /** Ferme le panneau : l'activité en cours est déjà sur le plan. */
  revenir: () => void;
  effacer: () => void;
}) {
  const reprise = aReprendre(reussies, entamees, enCours, derniere);
  const [niveau, setNiveau] = useState<Niveau>(reprise?.activite.niveau ?? 'SNT');
  const activites = duNiveau(niveau);
  const faites = activites.filter((a) => reussies.includes(a.id)).length;
  const themes = [...new Set(activites.map((a) => a.theme))];
  return (
    <>
      {reprise ? (
        <button className="reprise-activite" onClick={() => (reprise.etat === 'en-cours' ? revenir() : commencer(reprise.activite))}>
          <span>
            <small>{ACTIONS[reprise.etat]}</small>
            <strong>{reprise.activite.titre}</strong>
          </span>
          <IconeAvance />
        </button>
      ) : (
        <p className="reprise-activite finie">Toutes les activités sont réussies.</p>
      )}
      <div className="choix-niveau" role="group" aria-label="Niveau">
        {NIVEAUX.map((n) => (
          <button key={n} className={n === niveau ? 'actif' : ''} aria-pressed={n === niveau} onClick={() => setNiveau(n)}>
            {n}{' '}
            <span>
              {duNiveau(n).filter((a) => reussies.includes(a.id)).length}/{duNiveau(n).length}
            </span>
          </button>
        ))}
      </div>
      <div className="progression-niveau" role="progressbar" aria-label={`Activités réussies, ${niveau}`} aria-valuemin={0} aria-valuemax={activites.length} aria-valuenow={faites}>
        <span style={{ width: `${(faites / activites.length) * 100}%` }} />
      </div>
      {themes.map((theme) => (
        <section key={theme}>
          <h3 className="titre-niveau">{theme}</h3>
          <ol className="liste-activites">
            {activites
              .filter((a) => a.theme === theme)
              .map((a) => {
                const faite = reussies.includes(a.id);
                const commencee = !faite && (entamees.includes(a.id) || enCours === a.id);
                return (
                  <li key={a.id}>
                    <button className={enCours === a.id ? 'actif' : ''} onClick={() => (enCours === a.id ? revenir() : commencer(a))}>
                      <span className={`etat-activite${faite ? ' fait' : commencee ? ' commence' : ''}`} role="img" aria-label={faite ? 'Réussie' : commencee ? 'Commencée' : 'À faire'}>
                        {faite ? <IconeCoche /> : null}
                      </span>
                      <span>
                        <strong>{a.titre}</strong>
                        <small>{a.objectif}</small>
                      </span>
                    </button>
                  </li>
                );
              })}
          </ol>
        </section>
      ))}
      <p className="aide-champ pied-activites">
        Chaque activité ouvre un réseau de départ. « Vérifier » simule le réseau à part et explique ce qui ne va pas encore. Le travail commencé est gardé sur cet ordinateur.{' '}
        {(reussies.length > 0 || entamees.length > 0) && (
          <button className="discret lien" onClick={effacer}>
            Effacer la progression
          </button>
        )}
      </p>
    </>
  );
}
