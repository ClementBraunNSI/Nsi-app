// Partie pédagogique de Terrier : le panneau « Apprendre » (activités guidées et notions) et le bandeau de
// l'activité en cours, avec sa vérification.

import { useState } from 'react';
import { IconeCable, IconeFermer, IconeRetour } from '../icons';
import { ACTIVITES, type Activite } from './activites';
import type { Verdict } from './essai';
import { ListeActivites } from './ListeActivites';
import { NOTIONS } from './notions';
import type { Question, Reponses } from './outils';
import { CATEGORIES, FICHES, type Fiche } from './tutoriel';

export type OngletApprendre = 'activites' | 'notions' | 'tutoriel';
export type ActiviteEnCours = { id: string; reponses: Reponses; verdict: Verdict | null; verification: boolean; indice: boolean; replie: boolean };

export function PanneauApprendre({
  onglet,
  setOnglet,
  notion,
  setNotion,
  reussies,
  entamees,
  enCours,
  derniere,
  commencer,
  effacer,
  ouvrirExemple,
  onFermer,
}: {
  onglet: OngletApprendre;
  setOnglet: (onglet: OngletApprendre) => void;
  notion: string | null;
  setNotion: (id: string | null) => void;
  reussies: string[];
  entamees: string[];
  enCours: string | null;
  derniere: string | null;
  commencer: (activite: Activite) => void;
  effacer: () => void;
  /** Ouvre le réseau d'exemple d'une fiche du tutoriel (le panneau reste ouvert, pour suivre les étapes). */
  ouvrirExemple: (fiche: Fiche) => void;
  onFermer: () => void;
}) {
  return (
    <aside className={`tiroir-apprendre${onglet === 'tutoriel' ? ' large' : ''}`} aria-label="Apprendre">
      <div className="tiroir-tete">
        <div className="onglets-reglages" role="tablist" style={{ marginBottom: 0 }}>
          <button className={onglet === 'activites' ? 'actif' : ''} onClick={() => setOnglet('activites')}>
            Activités <span className="compteur">{reussies.length}/{ACTIVITES.length}</span>
          </button>
          <button className={onglet === 'notions' ? 'actif' : ''} onClick={() => setOnglet('notions')}>
            Notions
          </button>
          <button className={onglet === 'tutoriel' ? 'actif' : ''} onClick={() => setOnglet('tutoriel')}>
            Tutoriel
          </button>
        </div>
        <button className="discret icone" onClick={onFermer} title="Fermer" aria-label="Fermer">
          <IconeFermer />
        </button>
      </div>
      <div className="tiroir-corps">
        {onglet === 'tutoriel' ? (
          <Tutoriel ouvrirExemple={ouvrirExemple} />
        ) : onglet === 'activites' ? (
          <ListeActivites reussies={reussies} entamees={entamees} enCours={enCours} derniere={derniere} commencer={commencer} revenir={onFermer} effacer={effacer} />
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

/** Valeurs relevées dans la simulation, à écrire ici ; Entrée lance la vérification. */
function QuestionsActivite({ questions, reponses, changer, verifier }: { questions: Question[]; reponses: Reponses; changer: (reponses: Reponses) => void; verifier: () => void }) {
  return (
    <form
      className="questions-activite"
      aria-label="Questions"
      onSubmit={(e) => {
        e.preventDefault();
        verifier();
      }}
    >
      {questions.map((q, i) => {
        const props = { value: reponses[q.id] ?? '', onChange: (e: { target: { value: string } }) => changer({ ...reponses, [q.id]: e.target.value }) };
        return (
          <label key={q.id} className={q.choix?.some((c) => c.length > 12) ? 'large' : undefined}>
            <span>
              {questions.length > 1 && <b>{i + 1}.</b>} {q.texte}
            </span>
            {q.type === 'choix' ? (
              <select {...props}>
                <option value="">Choisir</option>
                {q.choix?.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            ) : (
              <input {...props} inputMode={q.type === 'nombre' ? 'numeric' : 'decimal'} placeholder={q.type === 'nombre' ? 'Nombre' : 'Adresse IP'} autoComplete="off" spellCheck={false} />
            )}
          </label>
        );
      })}
      {/* Entrée valide le formulaire ; le bouton visible est celui du bandeau. */}
      <button type="submit" hidden />
    </form>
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
          <div className="ligne-boutons outils-activite">
            <button onClick={() => changer({ indice: !etat.indice })}>{etat.indice ? 'Masquer l’indice' : 'Indice'}</button>
            <button onClick={voirNotion}>Notion</button>
            <button onClick={recommencer}>Recommencer</button>
            <button className="discret lien" onClick={() => setEtapesVues(!etapesVues)}>
              {etapesVues ? 'Masquer les étapes' : 'Afficher les étapes'}
            </button>
          </div>
          {etat.indice && <p className="indice">Indice : {activite.indice}</p>}
          <div className={activite.questions ? 'etapes-et-questions' : undefined}>
            {etapesVues && (
              <ol className="etapes">
                {activite.etapes.map((e, i) => (
                  <li key={i}>{e}</li>
                ))}
              </ol>
            )}
            {activite.questions && (
              <QuestionsActivite questions={activite.questions} reponses={etat.reponses} changer={(reponses) => changer({ reponses, verdict: null })} verifier={verifier} />
            )}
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

/** Image d'une fiche (le câble n'a pas d'icône dessinée : le trait de la palette). */
function IconeFiche({ fiche }: { fiche: Fiche }) {
  return fiche.icone ? <img src={fiche.icone} alt="" width={40} height={40} /> : <span className="icone-cable"><IconeCable /></span>;
}

/** Tutoriel : la liste de chaque composant, logiciel et outil, puis la fiche de celui qui est choisi. */
function Tutoriel({ ouvrirExemple }: { ouvrirExemple: (fiche: Fiche) => void }) {
  const [choisie, setChoisie] = useState<string | null>(null);
  const fiche = FICHES.find((f) => f.id === choisie);
  if (!fiche)
    return (
      <>
        <p className="aide-champ">
          Chaque élément de Terrier, avec son rôle, comment le poser et le régler, comment s’en servir, et un essai pas à pas. Beaucoup ont un petit réseau
          d’exemple tout prêt.
        </p>
        {CATEGORIES.map((c) => (
          <section key={c.id}>
            <h3 className="titre-niveau">{c.titre}</h3>
            <p className="aide-champ">{c.description}</p>
            <ul className="grille-fiches">
              {FICHES.filter((f) => f.categorie === c.id).map((f) => (
                <li key={f.id}>
                  <button onClick={() => setChoisie(f.id)} title={f.role}>
                    <IconeFiche fiche={f} />
                    <span>{f.nom}</span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </>
    );
  const index = FICHES.indexOf(fiche);
  const voisine = (pas: number) => FICHES[(index + pas + FICHES.length) % FICHES.length];
  const partie = (titre: string, lignes: string[] | undefined, ordonnee = false) =>
    lignes?.length ? (
      <section className="partie-fiche">
        <h4>{titre}</h4>
        {ordonnee ? (
          <ol>
            {lignes.map((l, i) => (
              <li key={i}>{l}</li>
            ))}
          </ol>
        ) : (
          <ul>
            {lignes.map((l, i) => (
              <li key={i}>{l}</li>
            ))}
          </ul>
        )}
      </section>
    ) : null;
  return (
    <article className="fiche-tutoriel">
      <div className="navigation-fiche">
        <button className="discret" onClick={() => setChoisie(null)}>
          <IconeRetour /> Tous les éléments
        </button>
        <span>
          <button className="discret icone" onClick={() => setChoisie(voisine(-1).id)} title={`Précédent : ${voisine(-1).nom}`} aria-label="Fiche précédente">
            ‹
          </button>
          <button className="discret icone" onClick={() => setChoisie(voisine(1).id)} title={`Suivant : ${voisine(1).nom}`} aria-label="Fiche suivante">
            ›
          </button>
        </span>
      </div>
      <header className="tete-fiche">
        <IconeFiche fiche={fiche} />
        <div>
          <span className="badge-niveau">{CATEGORIES.find((c) => c.id === fiche.categorie)?.titre.replace(/^Les /, '')}</span>
          <h3>{fiche.nom}</h3>
        </div>
      </header>
      <p className="role-fiche">{fiche.role}</p>
      {partie('Le poser et le régler (mode conception)', fiche.conception)}
      {partie(fiche.categorie === 'composant' ? 'Pendant la simulation' : 'S’en servir', fiche.utilisation)}
      <section className="partie-fiche essai-fiche">
        <h4>Essayer</h4>
        <ol>
          {fiche.essai.map((l, i) => (
            <li key={i}>{l}</li>
          ))}
        </ol>
        {fiche.exemple && (
          <button className="primaire" onClick={() => ouvrirExemple(fiche)}>
            Ouvrir le réseau d’exemple
          </button>
        )}
      </section>
      {fiche.attention?.length ? (
        <div className="a-retenir">
          <strong>Attention</strong>
          <ul>
            {fiche.attention.map((a, i) => (
              <li key={i}>{a}</li>
            ))}
          </ul>
        </div>
      ) : null}
    </article>
  );
}
