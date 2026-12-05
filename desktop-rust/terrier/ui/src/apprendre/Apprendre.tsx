// Partie pédagogique de Terrier : le panneau « Apprendre » (activités guidées et notions) et le bandeau de
// l'activité en cours, avec sa vérification.

import { useState } from 'react';
import { IconeCoche, IconeFermer } from '../icons';
import { ACTIVITES, NIVEAUX, type Activite } from './activites';
import type { Verdict } from './essai';
import { NOTIONS } from './notions';

export type OngletApprendre = 'activites' | 'notions';
export type ActiviteEnCours = { id: string; verdict: Verdict | null; verification: boolean; indice: boolean; replie: boolean };

export function PanneauApprendre({
  onglet,
  setOnglet,
  notion,
  setNotion,
  reussies,
  enCours,
  commencer,
  effacer,
  onFermer,
}: {
  onglet: OngletApprendre;
  setOnglet: (onglet: OngletApprendre) => void;
  notion: string | null;
  setNotion: (id: string | null) => void;
  reussies: string[];
  enCours: string | null;
  commencer: (activite: Activite) => void;
  effacer: () => void;
  onFermer: () => void;
}) {
  return (
    <aside className="tiroir-apprendre" aria-label="Apprendre">
      <div className="tiroir-tete">
        <div className="onglets-reglages" role="tablist" style={{ marginBottom: 0 }}>
          <button className={onglet === 'activites' ? 'actif' : ''} onClick={() => setOnglet('activites')}>
            Activités <span className="compteur">{reussies.length}/{ACTIVITES.length}</span>
          </button>
          <button className={onglet === 'notions' ? 'actif' : ''} onClick={() => setOnglet('notions')}>
            Notions
          </button>
        </div>
        <button className="discret icone" onClick={onFermer} title="Fermer" aria-label="Fermer">
          <IconeFermer />
        </button>
      </div>
      <div className="tiroir-corps">
        {onglet === 'activites' ? (
          <>
            <p className="aide-champ">
              Chaque activité ouvre un réseau de départ et donne les étapes à suivre. « Vérifier » simule le réseau à part et explique ce qui ne va pas encore.
            </p>
            {NIVEAUX.map((niveau) => (
              <section key={niveau}>
                <h3 className="titre-niveau">{niveau}</h3>
                <ol className="liste-activites">
                  {ACTIVITES.filter((a) => a.niveau === niveau).map((a) => (
                    <li key={a.id}>
                      <button className={enCours === a.id ? 'actif' : ''} onClick={() => commencer(a)}>
                        <span className={`etat-activite${reussies.includes(a.id) ? ' fait' : ''}`}>{reussies.includes(a.id) ? <IconeCoche /> : null}</span>
                        <span>
                          <strong>{a.titre}</strong>
                          <small>{a.objectif}</small>
                        </span>
                      </button>
                    </li>
                  ))}
                </ol>
              </section>
            ))}
            {reussies.length > 0 && (
              <button className="discret lien" onClick={effacer}>
                Effacer la progression
              </button>
            )}
          </>
        ) : (
          <>
            <p className="aide-champ">Les notions de réseau du programme, avec ce qu’il faut observer dans Terrier.</p>
            {NOTIONS.map((n) => {
              const ouverte = notion === n.id;
              const activites = ACTIVITES.filter((a) => a.notion === n.id);
              return (
                <div key={n.id} className={`notion${ouverte ? ' ouverte' : ''}`}>
                  <button className="notion-titre" aria-expanded={ouverte} onClick={() => setNotion(ouverte ? null : n.id)}>
                    <span>{n.titre}</span>
                    <span className="badge-niveau">{n.niveau}</span>
                  </button>
                  {ouverte && (
                    <div className="notion-corps">
                      {n.texte.map((p, i) => (
                        <p key={i}>{p}</p>
                      ))}
                      <div className="a-retenir">
                        <strong>À retenir</strong>
                        <ul>
                          {n.retenir.map((r, i) => (
                            <li key={i}>{r}</li>
                          ))}
                        </ul>
                      </div>
                      <p className="observer">
                        <strong>Dans Terrier : </strong>
                        {n.observer}
                      </p>
                      {activites.map((a) => (
                        <button key={a.id} className="primaire" onClick={() => commencer(a)}>
                          S’entraîner : {a.titre}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </>
        )}
      </div>
    </aside>
  );
}

export function BandeauActivite({
  activite,
  etat,
  changer,
  verifier,
  recommencer,
  suivante,
  quitter,
  voirNotion,
}: {
  activite: Activite;
  etat: ActiviteEnCours;
  changer: (etat: Partial<ActiviteEnCours>) => void;
  verifier: () => void;
  recommencer: () => void;
  suivante: (() => void) | null;
  quitter: () => void;
  voirNotion: () => void;
}) {
  const [etapesVues, setEtapesVues] = useState(true);
  const verdict = etat.verdict;
  return (
    <section className={`bandeau-activite${etat.replie ? ' replie' : ''}`} aria-label={`Activité : ${activite.titre}`}>
      <div className="bandeau-tete">
        <span className="badge-niveau">{activite.niveau}</span>
        <strong>{activite.titre}</strong>
        <div className="bandeau-boutons">
          <button className="primaire" onClick={verifier} disabled={etat.verification}>
            {etat.verification ? 'Vérification…' : 'Vérifier'}
          </button>
          <button className="discret" onClick={() => changer({ replie: !etat.replie })} title={etat.replie ? 'Afficher les consignes' : 'Réduire le bandeau'}>
            {etat.replie ? 'Consignes' : 'Réduire'}
          </button>
          <button className="discret icone" onClick={quitter} title="Quitter l’activité" aria-label="Quitter l’activité">
            <IconeFermer />
          </button>
        </div>
      </div>
      {!etat.replie && (
        <div className="bandeau-corps">
          <p className="objectif">{activite.objectif}</p>
          <button className="discret lien" onClick={() => setEtapesVues(!etapesVues)}>
            {etapesVues ? 'Masquer les étapes' : 'Afficher les étapes'}
          </button>
          {etapesVues && (
            <ol className="etapes">
              {activite.etapes.map((e, i) => (
                <li key={i}>{e}</li>
              ))}
            </ol>
          )}
          {etat.indice && <p className="indice">Indice : {activite.indice}</p>}
          <div className="ligne-boutons">
            <button onClick={() => changer({ indice: !etat.indice })}>{etat.indice ? 'Masquer l’indice' : 'Indice'}</button>
            <button onClick={voirNotion}>Notion</button>
            <button onClick={recommencer}>Recommencer</button>
          </div>
        </div>
      )}
      {verdict && (
        <div className={`verdict ${verdict.ok ? 'reussi' : 'rate'}`} role={verdict.ok ? 'status' : 'alert'}>
          {verdict.ok && <img src="/renards/renard-saut.png" alt="" />}
          <span>{verdict.ok ? `Activité réussie. ${verdict.message}` : verdict.message}</span>
          {verdict.ok && suivante && (
            <button className="primaire" onClick={suivante}>
              Activité suivante
            </button>
          )}
        </div>
      )}
    </section>
  );
}
