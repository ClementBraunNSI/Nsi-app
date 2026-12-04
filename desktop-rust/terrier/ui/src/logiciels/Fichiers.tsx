// Fichiers de la machine : explorateur (dossiers, import et export), éditeur de textes, afficheur d'images ;
// réseau pair à pair (Gnutella) ; installation des logiciels.

import { useState } from 'react';
import { api, depuisBase64 } from '../api';
import { Champ, Journal, iconeLogiciel } from '../composants';
import { Dialogue } from '../fenetres/Fenetre';
import { IconeAvance, IconeRetour } from '../icons';
import { DOSSIER_P2P, PairAPair, service } from '../sim/applis/serveurs';
import * as fs from '../sim/fichiers';
import type { Fichier, IdLogiciel } from '../sim/projet';
import { CATALOGUE, type PropsLogiciel } from './types';

const taille = (octets: number) => (octets < 1024 ? `${octets} o` : octets < 1024 * 1024 ? `${(octets / 1024).toFixed(1)} Ko` : `${(octets / 1024 / 1024).toFixed(1)} Mo`);

/** Contenu enregistrable : texte tel quel, sinon base64 (images). */
function depuisImport(nom: string, base64: string): { contenu: string; binaire: boolean } {
  if (fs.estImage(nom) && !nom.toLowerCase().endsWith('.svg')) return { contenu: base64, binaire: true };
  const octets = depuisBase64(base64);
  const texte = new TextDecoder('utf-8', { fatal: false }).decode(octets);
  // Fichier qui n'est pas du texte : gardé en base64.
  if (/[\u0000-\u0008\u000E-\u001F]/.test(texte.slice(0, 2000))) return { contenu: base64, binaire: true };
  return { contenu: texte.replace(/^﻿/, '').replace(/\r\n/g, '\n'), binaire: false };
}

// --- Explorateur de fichiers -------------------------------------------------------------------------------------

export function LogicielExplorateur({ noeud, persister, notice, ouvrir }: PropsLogiciel) {
  const racine = noeud.fichiers;
  const [chemin, setChemin] = useState('/');
  const [choisi, setChoisi] = useState<string | null>(null);
  const [demande, setDemande] = useState<{ titre: string; valeur: string; action: (v: string) => void } | null>(null);
  const dossier = fs.dossier(racine, chemin) ?? racine;
  const element = choisi ? fs.trouver(racine, `${chemin}/${choisi}`) : null;

  const arbre = (d: fs.Element & { type: 'dossier' }, base: string, profondeur: number): React.ReactNode[] =>
    fs.trier(d.enfants).flatMap((e) =>
      e.type === 'dossier'
        ? [
            <li key={`${base}/${e.nom}`}>
              <button className={fs.normaliserChemin(`${base}/${e.nom}`) === chemin ? 'actif' : ''} style={{ paddingLeft: 8 + profondeur * 14 }} onClick={() => {
                setChemin(fs.normaliserChemin(`${base}/${e.nom}`));
                setChoisi(null);
              }}>
                📁 {e.nom}
              </button>
            </li>,
            ...arbre(e, `${base}/${e.nom}`, profondeur + 1),
          ]
        : [],
    );

  const importer = async () => {
    try {
      const fichier = await api.importer();
      if (!fichier) return;
      const { contenu, binaire } = depuisImport(fichier.name, fichier.base64);
      fs.ecrire(racine, `${chemin}/${fichier.name}`, contenu, binaire);
      persister();
      notice(`« ${fichier.name} » copié dans ${chemin}.`);
    } catch (erreur) {
      notice((erreur as Error).message, true);
    }
  };

  const exporter = async () => {
    if (element?.type !== 'fichier') return;
    const octets = element.binaire ? depuisBase64(element.contenu) : new TextEncoder().encode(element.contenu);
    await api.exporter(element.nom, octets, 'Fichier', [element.nom.split('.').pop() ?? 'txt']);
  };

  return (
    <div className="logiciel">
      <div className="ligne-boutons">
        <button onClick={() => setDemande({ titre: 'Nouveau dossier', valeur: '', action: (v) => fs.creerDossier(racine, `${chemin}/${v}`) })}>Nouveau dossier</button>
        <button onClick={() => setDemande({ titre: 'Nouveau fichier', valeur: 'nouveau.txt', action: (v) => fs.ecrire(racine, `${chemin}/${v}`, '') })}>Nouveau fichier</button>
        <button onClick={() => void importer()}>Importer…</button>
        <button onClick={() => void exporter()} disabled={element?.type !== 'fichier'}>
          Exporter…
        </button>
        <button disabled={!element} onClick={() => element && setDemande({ titre: 'Renommer', valeur: element.nom, action: (v) => fs.renommer(racine, `${chemin}/${element.nom}`, v) })}>
          Renommer
        </button>
        <button
          disabled={!element}
          onClick={async () => {
            if (!element || !(await api.confirm(`Supprimer « ${element.nom} » ?`, 'Supprimer'))) return;
            fs.supprimer(racine, `${chemin}/${element.nom}`);
            setChoisi(null);
            persister();
          }}
        >
          Supprimer
        </button>
      </div>
      <div className="deux-colonnes">
        <ul className="liste">
          <li>
            <button className={chemin === '/' ? 'actif' : ''} onClick={() => { setChemin('/'); setChoisi(null); }}>
              🖥 {noeud.nom}
            </button>
          </li>
          {arbre(racine, '', 1)}
        </ul>
        <div className="table-defile" style={{ maxHeight: 'none' }}>
          <table className="donnees">
            <thead>
              <tr>
                <th>Nom ({chemin})</th>
                <th>Taille</th>
              </tr>
            </thead>
            <tbody>
              {chemin !== '/' && (
                <tr onDoubleClick={() => setChemin(fs.normaliserChemin(`${chemin}/..`))}>
                  <td colSpan={2}>📁 ..</td>
                </tr>
              )}
              {fs.trier(dossier.enfants).map((e) => (
                <tr
                  key={e.nom}
                  className={choisi === e.nom ? 'choisie' : ''}
                  onClick={() => setChoisi(e.nom)}
                  onDoubleClick={() => {
                    const complet = fs.normaliserChemin(`${chemin}/${e.nom}`);
                    if (e.type === 'dossier') {
                      setChemin(complet);
                      setChoisi(null);
                    } else ouvrir(fs.estImage(e.nom) && e.binaire ? 'images' : 'editeur', complet);
                  }}
                  style={{ cursor: 'default' }}
                >
                  <td>
                    {e.type === 'dossier' ? '📁' : fs.estImage(e.nom) ? '🖼' : '📄'} {e.nom}
                  </td>
                  <td>{e.type === 'dossier' ? '' : taille(fs.tailleDe(e))}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {!dossier.enfants.length && <p className="aide-champ" style={{ padding: 10 }}>Dossier vide. « Importer… » copie un fichier de votre ordinateur dans la machine simulée.</p>}
        </div>
      </div>
      {demande && (
        <Dialogue
          titre={demande.titre}
          largeur="etroit"
          onFermer={() => setDemande(null)}
          pied={
            <button
              className="primaire"
              onClick={() => {
                try {
                  demande.action(demande.valeur.trim());
                  persister();
                  setDemande(null);
                } catch (erreur) {
                  notice((erreur as Error).message, true);
                }
              }}
              disabled={!fs.nomValide(demande.valeur.trim())}
            >
              OK
            </button>
          }
        >
          <Champ label="Nom" valeur={demande.valeur} onChange={(v) => setDemande({ ...demande, valeur: v })} />
        </Dialogue>
      )}
    </div>
  );
}

/** Choix d'un fichier de la machine (éditeur, afficheur d'images). */
function ChoixFichier({ racine, filtre, titre, onChoix, onFermer, nouveauNom }: { racine: fs.Element & { type: 'dossier' }; filtre: (f: Fichier) => boolean; titre: string; onChoix: (chemin: string) => void; onFermer: () => void; nouveauNom?: string }) {
  const [chemin, setChemin] = useState('/');
  const [nom, setNom] = useState(nouveauNom ?? '');
  const dossier = fs.dossier(racine, chemin) ?? racine;
  return (
    <Dialogue
      titre={titre}
      onFermer={onFermer}
      pied={
        nouveauNom !== undefined ? (
          <button className="primaire" disabled={!fs.nomValide(nom.trim())} onClick={() => onChoix(fs.normaliserChemin(`${chemin}/${nom.trim()}`))}>
            Enregistrer ici
          </button>
        ) : undefined
      }
    >
      <p className="mono discret" style={{ marginTop: 0 }}>
        {chemin}
      </p>
      <ul className="liste" style={{ maxHeight: 280 }}>
        {chemin !== '/' && (
          <li>
            <button onClick={() => setChemin(fs.normaliserChemin(`${chemin}/..`))}>📁 ..</button>
          </li>
        )}
        {fs.trier(dossier.enfants).map((e) =>
          e.type === 'dossier' ? (
            <li key={e.nom}>
              <button onClick={() => setChemin(fs.normaliserChemin(`${chemin}/${e.nom}`))}>📁 {e.nom}</button>
            </li>
          ) : filtre(e) ? (
            <li key={e.nom}>
              <button onClick={() => (nouveauNom !== undefined ? setNom(e.nom) : onChoix(fs.normaliserChemin(`${chemin}/${e.nom}`)))}>📄 {e.nom}</button>
            </li>
          ) : null,
        )}
      </ul>
      {nouveauNom !== undefined && (
        <div style={{ marginTop: 10 }}>
          <Champ label="Nom du fichier" valeur={nom} onChange={setNom} />
        </div>
      )}
    </Dialogue>
  );
}

// --- Éditeur de textes ------------------------------------------------------------------------------------------

export function LogicielEditeur({ noeud, persister, notice, parametre }: PropsLogiciel) {
  const racine = noeud.fichiers;
  const [chemin, setChemin] = useState<string | null>(parametre && fs.fichier(racine, parametre) ? parametre : null);
  const [texte, setTexte] = useState(() => (parametre ? (fs.fichier(racine, parametre)?.contenu ?? '') : ''));
  const [modifie, setModifie] = useState(false);
  const [choix, setChoix] = useState<'ouvrir' | 'enregistrer' | null>(null);
  const enregistrer = (cible: string) => {
    try {
      fs.ecrire(racine, cible, texte);
      setChemin(cible);
      setModifie(false);
      persister();
      notice(`${cible} enregistré.`);
    } catch (erreur) {
      notice((erreur as Error).message, true);
    }
  };
  return (
    <div className="logiciel">
      <div className="ligne-boutons">
        <button onClick={() => {
          setChemin(null);
          setTexte('');
          setModifie(false);
        }}>Nouveau</button>
        <button onClick={() => setChoix('ouvrir')}>Ouvrir…</button>
        <button className="primaire" onClick={() => (chemin ? enregistrer(chemin) : setChoix('enregistrer'))}>
          Enregistrer
        </button>
        <button onClick={() => setChoix('enregistrer')}>Enregistrer sous…</button>
        <span className="mono discret" style={{ fontSize: 12 }}>
          {chemin ?? 'Sans titre'}
          {modifie ? ' •' : ''}
        </span>
      </div>
      <textarea
        className="texte mono"
        style={{ flex: 1, resize: 'none', fontSize: 13, lineHeight: 1.5 }}
        value={texte}
        spellCheck={false}
        onChange={(e) => {
          setTexte(e.target.value);
          setModifie(true);
        }}
        aria-label="Texte du fichier"
      />
      {choix === 'ouvrir' && (
        <ChoixFichier
          racine={racine}
          titre="Ouvrir un fichier"
          filtre={(f) => !f.binaire}
          onFermer={() => setChoix(null)}
          onChoix={(c) => {
            setChemin(c);
            setTexte(fs.fichier(racine, c)?.contenu ?? '');
            setModifie(false);
            setChoix(null);
          }}
        />
      )}
      {choix === 'enregistrer' && (
        <ChoixFichier
          racine={racine}
          titre="Enregistrer sous"
          filtre={(f) => !f.binaire}
          nouveauNom={chemin?.split('/').pop() ?? 'document.txt'}
          onFermer={() => setChoix(null)}
          onChoix={(c) => {
            enregistrer(c);
            setChoix(null);
          }}
        />
      )}
    </div>
  );
}

// --- Afficheur d'images -----------------------------------------------------------------------------------------

export function LogicielImages({ noeud, parametre }: PropsLogiciel) {
  const racine = noeud.fichiers;
  const [chemin, setChemin] = useState<string | null>(parametre ?? null);
  const [choix, setChoix] = useState(false);
  const fichier = chemin ? fs.fichier(racine, chemin) : null;
  const src = fichier ? (fichier.binaire ? `data:${fs.typeMime(fichier.nom)};base64,${fichier.contenu}` : `data:image/svg+xml;charset=utf-8,${encodeURIComponent(fichier.contenu)}`) : null;
  return (
    <div className="logiciel">
      <div className="ligne-boutons">
        <button className="primaire" onClick={() => setChoix(true)}>
          Ouvrir une image…
        </button>
        <span className="mono discret" style={{ fontSize: 12 }}>
          {chemin ?? ''}
        </span>
      </div>
      <div className="image-vue">{src ? <img src={src} alt={fichier?.nom} /> : <p className="aide-champ">Aucune image ouverte.</p>}</div>
      {choix && (
        <ChoixFichier
          racine={racine}
          titre="Ouvrir une image"
          filtre={(f) => fs.estImage(f.nom)}
          onFermer={() => setChoix(false)}
          onChoix={(c) => {
            setChemin(c);
            setChoix(false);
          }}
        />
      )}
    </div>
  );
}

// --- Pair à pair (Gnutella) -------------------------------------------------------------------------------------

export function LogicielPairAPair({ hote, persister, notice }: PropsLogiciel) {
  const p2p = service(hote, 'pairAPair', (h) => new PairAPair(h));
  const [onglet, setOnglet] = useState<'reseau' | 'recherche' | 'partages' | 'parametres'>('reseau');
  const [membre, setMembre] = useState('');
  const [motCle, setMotCle] = useState('');
  const [occupe, setOccupe] = useState(false);
  const agir = async (fn: () => Promise<void>) => {
    setOccupe(true);
    try {
      await fn();
    } catch (erreur) {
      notice((erreur as Error).message, true);
    } finally {
      setOccupe(false);
    }
  };
  return (
    <div className="logiciel">
      <div className="onglets-reglages" style={{ marginBottom: 0 }}>
        {(
          [
            ['reseau', 'Réseau'],
            ['recherche', 'Rechercher'],
            ['partages', 'Fichiers partagés'],
            ['parametres', 'Paramètres'],
          ] as const
        ).map(([id, nom]) => (
          <button key={id} className={onglet === id ? 'actif' : ''} onClick={() => setOnglet(id)}>
            {nom}
          </button>
        ))}
      </div>
      {onglet === 'reseau' && (
        <>
          <form className="ligne-boutons" onSubmit={(e) => {
            e.preventDefault();
            void agir(() => p2p.rejoindre(membre.trim()));
          }}>
            <input className="texte" placeholder="Adresse IP d'un membre du réseau" value={membre} onChange={(e) => setMembre(e.target.value)} />
            <button type="submit" className="primaire" disabled={occupe || !membre.trim()}>
              Rejoindre le réseau
            </button>
            <button type="button" onClick={() => {
              p2p.voisins = [];
              persister();
            }} disabled={!p2p.voisins.length}>
              Quitter le réseau
            </button>
          </form>
          <ul className="liste" style={{ flex: 1 }}>
            {p2p.voisins.map((v) => (
              <li key={v} className="mono" style={{ padding: '4px 8px' }}>
                {v}
              </li>
            ))}
            {!p2p.voisins.length && <li className="vide-liste">Aucun voisin. Rejoignez le réseau par l'adresse d'une machine qui a aussi Gnutella.</li>}
          </ul>
        </>
      )}
      {onglet === 'recherche' && (
        <>
          <form className="ligne-boutons" onSubmit={(e) => {
            e.preventDefault();
            void agir(() => p2p.rechercher(motCle.trim()));
          }}>
            <input className="texte" placeholder="Mot-clé" value={motCle} onChange={(e) => setMotCle(e.target.value)} />
            <button type="submit" className="primaire" disabled={occupe || !motCle.trim() || !p2p.voisins.length}>
              Rechercher
            </button>
          </form>
          <div className="table-defile" style={{ flex: 1, maxHeight: 'none' }}>
            <table className="donnees">
              <thead>
                <tr>
                  <th>Fichier</th>
                  <th>Machine</th>
                  <th>Taille</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {p2p.resultats.map((r) => (
                  <tr key={`${r.ip}/${r.fichier}`}>
                    <td>{r.fichier}</td>
                    <td className="mono">{r.ip}</td>
                    <td>{taille(r.taille)}</td>
                    <td>
                      <button onClick={() => void agir(async () => {
                        await p2p.telecharger(r);
                        persister();
                        notice(`« ${r.fichier} » téléchargé dans ${DOSSIER_P2P}.`);
                      })} disabled={occupe}>
                        Télécharger
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
      {onglet === 'partages' && (
        <>
          <p className="aide-champ" style={{ margin: 0 }}>
            Fichiers du dossier <code>{DOSSIER_P2P}</code> (à remplir avec l'explorateur de fichiers).
          </p>
          <ul className="liste" style={{ flex: 1 }}>
            {p2p.partages().map((f) => (
              <li key={f.nom} style={{ padding: '4px 8px' }}>
                📄 {f.nom} <small className="discret">{taille(fs.tailleDe(f))}</small>
              </li>
            ))}
            {!p2p.partages().length && <li className="vide-liste">Aucun fichier partagé.</li>}
          </ul>
        </>
      )}
      {onglet === 'parametres' && (
        <>
          <p className="aide-champ">Les recherches sont transmises de voisin en voisin, trois fois au plus (durée de vie 3). Le journal suit les échanges.</p>
          <Journal lignes={p2p.journal} />
        </>
      )}
    </div>
  );
}

// --- Installation de logiciels ----------------------------------------------------------------------------------

export function Installation({ noeud, persister, fermer, sim }: PropsLogiciel & { onChange?: () => void }) {
  const [installes, setInstalles] = useState<IdLogiciel[]>(() => CATALOGUE.map((l) => l.id).filter((id) => noeud.logiciels[id]));
  const [choix, setChoix] = useState<{ cote: 'installes' | 'disponibles'; id: IdLogiciel } | null>(null);
  const disponibles = CATALOGUE.map((l) => l.id).filter((id) => !installes.includes(id));
  const nom = (id: IdLogiciel) => CATALOGUE.find((l) => l.id === id)!.nom;
  const deplacer = (vers: 'installes' | 'disponibles') => {
    if (!choix) return;
    setInstalles(vers === 'installes' ? [...installes, choix.id] : installes.filter((i) => i !== choix.id));
    setChoix(null);
  };
  const liste = (ids: IdLogiciel[], cote: 'installes' | 'disponibles') => (
    <ul className="liste" style={{ flex: 1 }}>
      {ids.map((id) => (
        <li key={id}>
          <button className={choix?.id === id ? 'actif' : ''} onClick={() => setChoix({ cote, id })} onDoubleClick={() => {
            setInstalles(cote === 'installes' ? installes.filter((i) => i !== id) : [...installes, id]);
            setChoix(null);
          }}>
            <img src={iconeLogiciel(id)} alt="" /> {nom(id)}
          </button>
        </li>
      ))}
    </ul>
  );
  return (
    <div className="logiciel">
      <div className="installation">
        <div style={{ display: 'flex', flexDirection: 'column', minHeight: 0 }}>
          <h3>Installés</h3>
          {liste(installes, 'installes')}
        </div>
        <div className="fleches">
          <button className="icone" disabled={choix?.cote !== 'disponibles'} onClick={() => deplacer('installes')} aria-label="Installer">
            <IconeRetour />
          </button>
          <button className="icone" disabled={choix?.cote !== 'installes'} onClick={() => deplacer('disponibles')} aria-label="Désinstaller">
            <IconeAvance />
          </button>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', minHeight: 0 }}>
          <h3>Disponibles</h3>
          {liste(disponibles, 'disponibles')}
        </div>
      </div>
      <p className="aide-champ" style={{ margin: 0 }}>{choix ? CATALOGUE.find((l) => l.id === choix.id)?.description : 'Double-cliquez sur un logiciel pour le faire passer de l’autre côté.'}</p>
      <div className="ligne-boutons" style={{ justifyContent: 'flex-end' }}>
        <button onClick={fermer}>Annuler</button>
        <button
          className="primaire"
          onClick={() => {
            for (const l of CATALOGUE) {
              const voulu = installes.includes(l.id);
              if (voulu && !noeud.logiciels[l.id]) noeud.logiciels[l.id] = {};
              if (!voulu && noeud.logiciels[l.id]) {
                const hote = sim.hotes.get(noeud.id);
                hote?.services.get(l.id)?.arreter();
                hote?.services.delete(l.id);
                delete noeud.logiciels[l.id];
              }
            }
            // Gnutella répond aux autres membres dès son installation, sans attendre l'ouverture de sa fenêtre.
            const hote = sim.hotes.get(noeud.id);
            if (hote && installes.includes('pairAPair')) service(hote, 'pairAPair', (h) => new PairAPair(h)).demarrer();
            persister();
            fermer();
          }}
        >
          Appliquer les modifications
        </button>
      </div>
    </div>
  );
}
