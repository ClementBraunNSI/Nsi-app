// Boulier, le tableur de Goupil : le document ouvert (fichier, enregistrement, impression), le guide des fonctions et
// les défis. L'édition du classeur elle-même est dans Tableur.tsx.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { api, IN_APP, type Fichier, type FichierLu, type TypeFichier } from '../commun/api';
import { sansExtension } from '../commun/fichier';
import {
  IconeAccueil,
  IconeCoche,
  IconeDefis,
  IconeEnregistrer,
  IconeExporter,
  IconeFermer,
  IconeGuide,
  IconeImprimer,
  IconeIndice,
  IconeLune,
  IconeNouveau,
  IconeOuvrir,
  IconeRecommencer,
  IconeSoleil,
} from '../commun/icons';
import { ecrire, lire } from '../commun/stockage';
import { classeurVide, type Classeur } from './classeur';
import { DEFIS, type Defi } from './defis';
import { octetsClasseur, pageImpression } from './document';
import { CATEGORIES, FONCTIONS, NOTIONS } from './guide';
import { etatDe, useHistorique } from './historique';
import { Tableur } from './Tableur';

export type DocBoulier = { fichier: Fichier; type: TypeFichier; classeur: Classeur; modifie: boolean };

export const CLE_BROUILLON = 'goupil.boulier.brouillon';
const CLE_DEFIS = 'goupil.boulier.defis';

export function nouveauClasseur(): DocBoulier {
  return { fichier: { chemin: null, nom: 'Classeur.goupil' }, type: 'goupil', classeur: classeurVide(), modifie: false };
}

type DefiEnCours = { id: string; verdict: string | null | 'ok'; indice: boolean; cle: number };
type Props = {
  depart: DocBoulier;
  theme: 'clair' | 'sombre';
  changerTheme: () => void;
  montrer: (texte: string, erreur?: boolean) => void;
  accueil: () => void;
  /** Document choisi dans Boulier (Ouvrir) : App l'ouvre dans le bon module. */
  ouvrir: (lu: FichierLu) => void;
  nouveau: () => void;
  /** Modifications non enregistrées, pour App (fichier glissé sur la fenêtre). */
  signalerModifie: (modifie: boolean) => void;
};

export function Boulier({ depart, theme, changerTheme, montrer, accueil, ouvrir, nouveau, signalerModifie }: Props) {
  const doc = useHistorique(() => etatDe(depart.classeur));
  const [fichier, setFichier] = useState(depart.fichier);
  const [type, setType] = useState(depart.type);
  const [enregistre, setEnregistre] = useState<Classeur | null>(depart.modifie ? null : depart.classeur);
  const present = doc.etat.present;
  const modifie = present !== enregistre;

  const defiH = useHistorique(() => etatDe(classeurVide()));
  const [defi, setDefi] = useState<DefiEnCours | null>(null);
  const [reussis, setReussis] = useState<string[]>(() => lire<string[]>(CLE_DEFIS, []));
  const [tiroir, setTiroir] = useState<'guide' | 'defis' | null>(null);
  const [menuExport, setMenuExport] = useState(false);
  const defiCourant = defi ? (DEFIS.find((d) => d.id === defi.id) ?? null) : null;

  useEffect(() => api.etat(`${defiCourant ? `Défi : ${defiCourant.titre}` : `${fichier.nom}${modifie ? ' •' : ''}`} — Boulier`, modifie), [fichier.nom, modifie, defiCourant]);
  useEffect(() => signalerModifie(modifie), [modifie, signalerModifie]);
  useEffect(() => ecrire(CLE_DEFIS, reussis), [reussis]);

  // Brouillon gardé dans l'application : rien n'est perdu si la fenêtre se ferme.
  const ecrireBrouillon = useRef(() => {});
  ecrireBrouillon.current = () => ecrire(CLE_BROUILLON, { fichier, type, classeur: { ...present, active: doc.etat.f }, modifie } satisfies DocBoulier);
  useEffect(() => {
    const minuterie = window.setTimeout(() => ecrireBrouillon.current(), 600);
    return () => window.clearTimeout(minuterie);
  }, [fichier, type, present, modifie, doc.etat.f]);
  const quitter = () => {
    ecrireBrouillon.current();
    accueil();
  };

  const modifieRef = useRef(modifie);
  modifieRef.current = modifie;
  const confirmerPerte = useCallback(
    async () => !modifieRef.current || api.confirmer('Le classeur en cours n’est pas enregistré. Continuer sans l’enregistrer ?', 'Continuer sans enregistrer'),
    [],
  );

  const enregistrer = async (sous = false): Promise<boolean> => {
    if (defi) return false;
    // Un CSV ne garde ni les formules ni les feuilles : le classeur s'enregistre en .goupil.
    const cible: TypeFichier = type === 'csv' ? 'goupil' : type;
    const nom = cible === type ? fichier.nom : `${sansExtension(fichier.nom)}.goupil`;
    let chemin = sous || cible !== type ? null : fichier.chemin;
    const contenu = { ...present, active: doc.etat.f };
    const { octets, avertissements } = octetsClasseur(contenu, cible);
    try {
      let resultat: Fichier | null;
      try {
        resultat = await api.enregistrer(octets, nom, cible, chemin);
      } catch (erreur) {
        // Fichier d'une session précédente : l'application demande de nouveau où l'enregistrer.
        if (!chemin || !/pas été choisi/.test(String(erreur))) throw erreur;
        chemin = null;
        resultat = await api.enregistrer(octets, nom, cible, null);
      }
      if (!resultat) return false;
      setFichier(resultat);
      setType(cible);
      setEnregistre(present);
      const debut = IN_APP ? `Enregistré : ${resultat.nom}.` : 'Classeur téléchargé.';
      montrer(avertissements.length ? `${debut} ${avertissements.join(' ')}` : type === 'csv' ? `${debut} Format Goupil : les formules et la mise en forme sont gardées.` : debut);
      return true;
    } catch (erreur) {
      montrer(String(erreur), true);
      return false;
    }
  };

  const exporter = async (format: 'xlsx' | 'csv') => {
    setMenuExport(false);
    const classeur = defi ? defiH.etat.present : { ...present, active: doc.etat.f };
    const base = defiCourant ? `defi-${defiCourant.id}` : sansExtension(fichier.nom);
    const { octets, avertissements } = octetsClasseur({ ...classeur, active: defi ? defiH.etat.f : doc.etat.f }, format);
    try {
      const resultat = await api.enregistrer(octets, `${base}.${format}`, format, null);
      if (resultat) montrer(`${IN_APP ? `Exporté : ${resultat.nom}.` : 'Fichier téléchargé.'}${avertissements.length ? ` ${avertissements.join(' ')}` : ''}`);
    } catch (erreur) {
      montrer(String(erreur), true);
    }
  };

  const imprimer = async () => {
    setMenuExport(false);
    const etat = defi ? defiH.etat : doc.etat;
    const svgs = [...document.querySelectorAll('.cadre-graphique svg')].map((svg) => svg.outerHTML);
    const html = pageImpression(etat.present, etat.f, svgs, false);
    try {
      await api.imprimer(sansExtension(fichier.nom), html);
    } catch (erreur) {
      montrer(String(erreur), true);
    }
  };

  const choisirEtOuvrir = async () => {
    if (!(await confirmerPerte())) return;
    try {
      const lu = await api.ouvrir();
      if (lu) ouvrir(lu);
    } catch (erreur) {
      montrer(String(erreur), true);
    }
  };

  const commencerDefi = (d: Defi) => {
    defiH.remplacer(etatDe(d.depart()));
    setDefi((avant) => ({ id: d.id, verdict: null, indice: false, cle: (avant?.cle ?? 0) + 1 }));
    setTiroir(null);
  };

  const verifierDefi = () => {
    if (!defi || !defiCourant) return;
    let resultat: string | null;
    try {
      resultat = defiCourant.verifier(defiH.etat.present);
    } catch (erreur) {
      resultat = `Vérification impossible : ${erreur instanceof Error ? erreur.message : String(erreur)}`;
    }
    setDefi({ ...defi, verdict: resultat ?? 'ok' });
    if (resultat === null) setReussis((avant) => (avant.includes(defi.id) ? avant : [...avant, defi.id]));
  };

  // Le verdict s'efface dès que le classeur du défi change.
  const presentDefi = defiH.etat.present;
  useEffect(() => setDefi((d) => (d && d.verdict !== null ? { ...d, verdict: null } : d)), [presentDefi]);

  const defiSuivant = () => {
    const index = DEFIS.findIndex((d) => d.id === defi?.id);
    const suivant = DEFIS.slice(index + 1).find((d) => !reussis.includes(d.id)) ?? DEFIS[index + 1];
    if (suivant) commencerDefi(suivant);
    else {
      setDefi(null);
      montrer('Tous les défis de Boulier sont terminés. Bravo !');
    }
  };

  const raccourcis = { enregistrer, choisirEtOuvrir, imprimer, nouveau: async () => (await confirmerPerte()) && nouveau() };
  const raccourcisRef = useRef(raccourcis);
  raccourcisRef.current = raccourcis;
  useEffect(() => {
    const touche = (event: KeyboardEvent) => {
      if (!(event.ctrlKey || event.metaKey)) return;
      const cle = event.key.toLowerCase();
      const r = raccourcisRef.current;
      if (cle === 's') void r.enregistrer(event.shiftKey);
      else if (cle === 'o') void r.choisirEtOuvrir();
      else if (cle === 'p') void r.imprimer();
      else if (cle === 'n') void r.nouveau();
      else return;
      event.preventDefault();
    };
    window.addEventListener('keydown', touche);
    return () => window.removeEventListener('keydown', touche);
  }, []);

  const indexDefi = defiCourant ? DEFIS.indexOf(defiCourant) : -1;
  const basculerTiroir = (cible: 'guide' | 'defis') => setTiroir((avant) => (avant === cible ? null : cible));

  return (
    <div className="app module-boulier">
      <header className="barre">
        <button type="button" className="marque" onClick={quitter} title="Accueil de Goupil">
          <img src="/goupil.png" alt="" />
          <div>
            <strong>Boulier</strong>
            <span>Tableur · Goupil</span>
          </div>
        </button>
        <div className="fichier" title={fichier.chemin ?? undefined}>
          {defiCourant ? (
            <>Défi : {defiCourant.titre}</>
          ) : (
            <>
              {fichier.nom}
              {modifie ? <span className="pastille" aria-label="modifications non enregistrées" /> : null}
            </>
          )}
        </div>
        <div className="groupe">
          <button type="button" className="icone" onClick={quitter} title="Accueil de Goupil" aria-label="Accueil">
            <IconeAccueil />
          </button>
          <button type="button" onClick={() => void raccourcis.nouveau()} title="Nouveau classeur (Ctrl+N)">
            <IconeNouveau /> Nouveau
          </button>
          <button type="button" onClick={() => void choisirEtOuvrir()} title="Ouvrir un classeur .goupil, .xlsx ou des données .csv (Ctrl+O)">
            <IconeOuvrir /> Ouvrir
          </button>
          <button type="button" onClick={() => void enregistrer()} disabled={Boolean(defi)} title="Enregistrer (Ctrl+S) ; Enregistrer sous : Ctrl+Maj+S">
            <IconeEnregistrer /> Enregistrer
          </button>
          <div className="ancre-menu">
            <button type="button" className={menuExport ? 'actif' : undefined} onClick={() => setMenuExport((x) => !x)} aria-expanded={menuExport}>
              <IconeExporter /> Exporter
            </button>
            {menuExport ? (
              <MenuSimple fermer={() => setMenuExport(false)}>
                <button type="button" onClick={() => void exporter('xlsx')}>
                  <strong>Classeur Excel (.xlsx)</strong>
                  <span>S’ouvre avec Excel, LibreOffice, Google Sheets</span>
                </button>
                <button type="button" onClick={() => void exporter('csv')}>
                  <strong>Données CSV (.csv)</strong>
                  <span>La feuille affichée, valeurs seulement</span>
                </button>
                <button type="button" onClick={() => void enregistrer(true)} disabled={Boolean(defi)}>
                  <strong>Enregistrer sous…</strong>
                  <span>Un autre nom ou un autre dossier</span>
                </button>
                <button type="button" onClick={() => void imprimer()}>
                  <strong>
                    <IconeImprimer /> Imprimer ou PDF
                  </strong>
                  <span>La feuille affichée et ses graphiques (Ctrl+P)</span>
                </button>
              </MenuSimple>
            ) : null}
          </div>
        </div>
        <div className="groupe apprendre">
          <button type="button" className={tiroir === 'guide' ? 'actif' : undefined} onClick={() => basculerTiroir('guide')}>
            <IconeGuide /> Guide
          </button>
          <button type="button" className={tiroir === 'defis' ? 'actif' : undefined} onClick={() => basculerTiroir('defis')}>
            <IconeDefis /> Défis <span className="compteur">{reussis.length}/{DEFIS.length}</span>
          </button>
        </div>
        <button type="button" className="icone" onClick={changerTheme} title={theme === 'clair' ? 'Thème sombre' : 'Thème clair'} aria-label="Changer de thème">
          {theme === 'clair' ? <IconeLune /> : <IconeSoleil />}
        </button>
      </header>

      {defi && defiCourant ? (
        <div className="defi-bandeau">
          <div className="defi-texte">
            <div className="surtitre">
              Défi {indexDefi + 1} sur {DEFIS.length} · {defiCourant.notion}
            </div>
            <p>{defiCourant.consigne}</p>
            {defi.indice ? <p className="indice">Indice : {defiCourant.indice}</p> : null}
            {defi.verdict === 'ok' ? (
              <div className="verdict reussi">
                <img src="/renards/renard-saut.png" alt="" />
                <span>Défi réussi !</span>
                <button type="button" className="primaire" onClick={defiSuivant}>
                  Défi suivant
                </button>
              </div>
            ) : defi.verdict ? (
              <div className="verdict rate" role="alert">
                {defi.verdict}
              </div>
            ) : null}
          </div>
          <div className="defi-actions">
            <button type="button" className="primaire" onClick={verifierDefi}>
              Vérifier
            </button>
            <button type="button" onClick={() => setDefi({ ...defi, indice: !defi.indice })}>
              <IconeIndice /> {defi.indice ? 'Masquer l’indice' : 'Indice'}
            </button>
            <button type="button" onClick={() => commencerDefi(defiCourant)} title="Repartir du classeur de départ">
              <IconeRecommencer /> Recommencer
            </button>
            <button type="button" className="discret" onClick={() => setDefi(null)}>
              Quitter le défi
            </button>
          </div>
        </div>
      ) : null}

      <main className="plan-module">
        {tiroir ? (
          <aside className="tiroir" aria-label={tiroir === 'guide' ? 'Guide' : 'Défis'}>
            <div className="tiroir-tete">
              <h2>{tiroir === 'guide' ? 'Guide du tableur' : 'Défis du tableur'}</h2>
              <button type="button" className="icone" onClick={() => setTiroir(null)} aria-label="Fermer">
                <IconeFermer />
              </button>
            </div>
            {tiroir === 'guide' ? <Guide /> : <ListeDefis reussis={reussis} enCours={defi?.id ?? null} commencer={commencerDefi} remettre={() => setReussis([])} />}
          </aside>
        ) : null}
        {defi ? <Tableur key={`defi-${defi.cle}`} historique={defiH} montrer={montrer} feuillesFixes /> : <Tableur key="document" historique={doc} montrer={montrer} />}
      </main>
    </div>
  );
}

function MenuSimple({ children, fermer }: { children: React.ReactNode; fermer: () => void }) {
  const boite = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const dehors = (event: MouseEvent) => {
      if (boite.current && !boite.current.parentElement?.contains(event.target as Node)) fermer();
    };
    const touche = (event: KeyboardEvent) => event.key === 'Escape' && fermer();
    window.addEventListener('mousedown', dehors);
    window.addEventListener('keydown', touche);
    return () => {
      window.removeEventListener('mousedown', dehors);
      window.removeEventListener('keydown', touche);
    };
  }, [fermer]);
  return (
    <div className="menu" ref={boite} role="menu">
      {children}
    </div>
  );
}

function Guide() {
  const [ouverte, setOuverte] = useState<string | null>(NOTIONS[0].titre);
  const [recherche, setRecherche] = useState('');
  const trouvees = useMemo(() => {
    const r = recherche.trim().toLowerCase();
    return r ? FONCTIONS.filter((x) => `${x.nom} ${x.role}`.toLowerCase().includes(r)) : FONCTIONS;
  }, [recherche]);
  return (
    <div className="tiroir-corps">
      <h3 className="partie">L’essentiel</h3>
      {NOTIONS.map((n) => (
        <div className={`lecon${ouverte === n.titre ? ' ouverte' : ''}`} key={n.titre}>
          <button type="button" className="lecon-titre" onClick={() => setOuverte((a) => (a === n.titre ? null : n.titre))} aria-expanded={ouverte === n.titre}>
            {n.titre}
          </button>
          {ouverte === n.titre ? (
            <div className="lecon-corps">
              <p>{n.texte}</p>
              {n.exemple ? <pre className="source">{n.exemple}</pre> : null}
            </div>
          ) : null}
        </div>
      ))}
      <h3 className="partie">Les fonctions</h3>
      <input className="recherche" placeholder="Chercher une fonction (moyenne, compter…)" value={recherche} onChange={(event) => setRecherche(event.target.value)} aria-label="Chercher une fonction" />
      {CATEGORIES.map((categorie) => {
        const liste = trouvees.filter((x) => x.categorie === categorie);
        if (!liste.length) return null;
        return (
          <div key={categorie}>
            <h4 className="categorie">{categorie}</h4>
            <dl className="fonctions">
              {liste.map((x) => (
                <div key={x.nom}>
                  <dt>
                    <code>{x.syntaxe}</code>
                  </dt>
                  <dd>
                    {x.role}
                    <code className="exemple">{x.exemple}</code>
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        );
      })}
      {!trouvees.length ? <p className="discret">Aucune fonction ne correspond.</p> : null}
    </div>
  );
}

function ListeDefis({ reussis, enCours, commencer, remettre }: { reussis: string[]; enCours: string | null; commencer: (d: Defi) => void; remettre: () => void }) {
  return (
    <div className="tiroir-corps">
      <div className="progression">
        <img src="/renards/renard-face.png" alt="" />
        <div>
          <strong>
            {reussis.length} défi{reussis.length > 1 ? 's' : ''} réussi{reussis.length > 1 ? 's' : ''} sur {DEFIS.length}
          </strong>
          <div className="jauge">
            <span style={{ width: `${(reussis.length / DEFIS.length) * 100}%` }} />
          </div>
        </div>
      </div>
      <p className="discret">Chaque défi ouvre son propre classeur. Le document en cours est mis de côté, et revient en quittant le défi.</p>
      <ol className="defis">
        {DEFIS.map((d) => (
          <li key={d.id}>
            <button type="button" className={enCours === d.id ? 'actif' : undefined} onClick={() => commencer(d)}>
              <span className={`etat-defi${reussis.includes(d.id) ? ' fait' : ''}`}>{reussis.includes(d.id) ? <IconeCoche /> : null}</span>
              <span>
                <strong>
                  {d.titre} <span className="genre">{d.notion}</span>
                </strong>
                <small>{d.consigne}</small>
              </span>
            </button>
          </li>
        ))}
      </ol>
      {reussis.length ? (
        <button type="button" className="discret lien" onClick={() => void api.confirmer('Effacer la progression des défis ?', 'Effacer').then((ok) => ok && remettre())}>
          Effacer la progression
        </button>
      ) : null}
    </div>
  );
}
