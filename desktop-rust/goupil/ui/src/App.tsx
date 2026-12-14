// Goupil : l'accueil de la suite, puis le module qui ouvre le document. Parchemin (texte), Boulier (tableur) et
// Lanterne (présentation) partagent le fichier .goupil ; chacun garde son brouillon, que l'accueil propose de reprendre.

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { api, type FichierLu } from './commun/api';
import { extension, lireGoupil, NOMS_MODULES, type Module } from './commun/fichier';
import { IconeLune, IconeOuvrir, IconeSoleil } from './commun/icons';
import { ecrire, lire } from './commun/stockage';
import { CLE_BROUILLON_PRES, Lanterne, nouvellePresentation, type DocLanterne } from './presentation/Lanterne';
import { ouvrirPresentation, presentationDepuis } from './presentation/document';
import { Boulier, CLE_BROUILLON, nouveauClasseur, type DocBoulier } from './tableur/Boulier';
import { classeurDepuis, ouvrirClasseur } from './tableur/document';
import { docDepuisGoupil, ouvrirTexte } from './texte/document';
import { CLE_BROUILLON_TEXTE, nouveauTexte, Parchemin, type DocParchemin } from './texte/Parchemin';

type Theme = 'clair' | 'sombre';
type Ecran =
  | { t: 'accueil' }
  | { t: 'texte'; doc: DocParchemin; cle: number }
  | { t: 'tableur'; doc: DocBoulier; cle: number }
  | { t: 'presentation'; doc: DocLanterne; cle: number };
type Brouillons = { texte: DocParchemin | null; tableur: DocBoulier | null; presentation: DocLanterne | null };

const CLE_THEME = 'goupil.theme';
const CLES_BROUILLON: Record<Module, string> = { texte: CLE_BROUILLON_TEXTE, tableur: CLE_BROUILLON, presentation: CLE_BROUILLON_PRES };

const MODULES: Array<{ id: Module; nom: string; role: string; description: string; nouveau: string }> = [
  { id: 'texte', nom: NOMS_MODULES.texte, role: 'Traitement de texte', description: 'Comptes rendus, exposés, lettres : titres, listes, images, tableaux et sommaire. Ouvre les fichiers Word.', nouveau: 'Nouveau document' },
  { id: 'tableur', nom: NOMS_MODULES.tableur, role: 'Tableur', description: 'Calculs, formules, tris, filtres et graphiques. Ouvre les fichiers Excel et CSV.', nouveau: 'Nouveau classeur' },
  { id: 'presentation', nom: NOMS_MODULES.presentation, role: 'Présentation', description: 'Diapositives pour un exposé, thèmes, mode présentateur avec les notes. Ouvre les fichiers PowerPoint.', nouveau: 'Nouvelle présentation' },
];

/** Module d'un fichier, d'après son extension (et son en-tête pour un .goupil). */
function moduleDe(lu: FichierLu): Module {
  const ext = extension(lu.nom);
  if (ext === 'goupil') return lireGoupil(lu.octets).module;
  if (ext === 'xlsx' || ext === 'csv') return 'tableur';
  if (ext === 'pptx') return 'presentation';
  if (ext === 'docx' || ext === 'md' || ext === 'txt') return 'texte';
  throw new Error(`${lu.nom} : Goupil ouvre les documents .goupil, les textes .docx, .md et .txt, les classeurs .xlsx et .csv, et les présentations .pptx.`);
}

/** Brouillons gardés par les modules : repris tels quels au prochain lancement. */
function lireBrouillons(): Brouillons {
  const essai = <T,>(lecture: () => T): T | null => {
    try {
      return lecture();
    } catch {
      return null;
    }
  };
  const texte = lire<Partial<DocParchemin> | null>(CLE_BROUILLON_TEXTE, null);
  const tableur = lire<Partial<DocBoulier> | null>(CLE_BROUILLON, null);
  const pres = lire<Partial<DocLanterne> | null>(CLE_BROUILLON_PRES, null);
  return {
    texte: texte?.fichier && texte.doc ? essai(() => ({ fichier: texte.fichier!, type: texte.type ?? 'goupil', doc: docDepuisGoupil({ doc: texte.doc }, {}), modifie: Boolean(texte.modifie) })) : null,
    tableur: tableur?.fichier && tableur.classeur ? essai(() => ({ fichier: tableur.fichier!, type: tableur.type ?? 'goupil', classeur: classeurDepuis(tableur.classeur), modifie: Boolean(tableur.modifie) })) : null,
    presentation: pres?.fichier && pres.presentation ? essai(() => ({ fichier: pres.fichier!, type: pres.type ?? 'goupil', presentation: presentationDepuis(pres.presentation, {}), modifie: Boolean(pres.modifie) })) : null,
  };
}

export function App() {
  const [theme, setTheme] = useState<Theme>(() => (lire<string>(CLE_THEME, 'clair') === 'sombre' ? 'sombre' : 'clair'));
  const [ecran, setEcran] = useState<Ecran>({ t: 'accueil' });
  const [brouillons, setBrouillons] = useState(lireBrouillons);
  const [notice, setNotice] = useState<{ texte: string; erreur: boolean } | null>(null);
  const modifie = useRef(false);

  // Avant le premier affichage : pas d'éclair clair au lancement en thème sombre.
  useLayoutEffect(() => {
    document.documentElement.dataset.theme = theme;
    ecrire(CLE_THEME, theme);
  }, [theme]);
  const changerTheme = useCallback(() => setTheme((t) => (t === 'clair' ? 'sombre' : 'clair')), []);

  const montrer = useCallback((texte: string, erreur = false) => setNotice({ texte, erreur }), []);
  useEffect(() => {
    if (!notice) return;
    const minuterie = window.setTimeout(() => setNotice(null), notice.erreur ? 8000 : notice.texte.length > 90 ? 6500 : 3500);
    return () => window.clearTimeout(minuterie);
  }, [notice]);

  useEffect(() => {
    if (ecran.t === 'accueil') {
      modifie.current = false;
      api.etat('Accueil — Goupil', false);
    }
  }, [ecran.t]);

  const afficher = useCallback(
    (suivant: Exclude<Ecran, { t: 'accueil' }>['t'], doc: DocParchemin | DocBoulier | DocLanterne) =>
      setEcran((e) => ({ t: suivant, doc, cle: (e.t === 'accueil' ? 0 : e.cle) + 1 }) as Ecran),
    [],
  );

  /** Fichier reçu (Ouvrir, glisser, « Ouvrir avec ») : ouvert dans le module qui lui correspond. */
  const recevoir = useCallback(
    (lu: FichierLu) => {
      try {
        const module = moduleDe(lu);
        const fichier = { chemin: lu.chemin, nom: lu.nom };
        let avertissements: string[];
        if (module === 'texte') {
          const o = ouvrirTexte(lu.nom, lu.octets);
          afficher('texte', { fichier: o.type === 'goupil' && extension(lu.nom) !== 'goupil' ? { chemin: null, nom: lu.nom.replace(/\.[^.]+$/, '.goupil') } : fichier, type: o.type, doc: o.doc, modifie: false });
          avertissements = o.avertissements;
        } else if (module === 'tableur') {
          const o = ouvrirClasseur(lu.nom, lu.octets);
          afficher('tableur', { fichier, type: o.type, classeur: o.classeur, modifie: false });
          avertissements = o.type === 'csv' && !o.avertissements.length ? ['Données CSV ouvertes. « Enregistrer » les garde au format Goupil, avec les formules et la mise en forme.'] : o.avertissements;
        } else {
          const o = ouvrirPresentation(lu.nom, lu.octets);
          afficher('presentation', { fichier, type: o.type, presentation: o.presentation, modifie: false });
          avertissements = o.avertissements;
        }
        if (avertissements.length) montrer(avertissements.join(' '));
      } catch (erreur) {
        montrer(erreur instanceof Error ? erreur.message : String(erreur), true);
      }
    },
    [montrer, afficher],
  );

  const confirmerPerte = useCallback(
    async () => !modifie.current || api.confirmer('Le document en cours n’est pas enregistré. Continuer sans l’enregistrer ?', 'Continuer sans enregistrer'),
    [],
  );

  // Fichier reçu au lancement, puis fichiers glissés sur la fenêtre.
  useEffect(() => {
    void api
      .initial()
      .then((lu) => lu && recevoir(lu))
      .catch(() => {});
  }, [recevoir]);
  useEffect(
    () =>
      api.fichiersEntrants(
        (lu) => void confirmerPerte().then((ok) => ok && recevoir(lu)),
        (message) => montrer(message, true),
      ),
    [confirmerPerte, recevoir, montrer],
  );

  /** Commencer ou ouvrir un document remplace le brouillon de son module : à confirmer s'il n'est pas enregistré. */
  const brouillonEnJeu = async (module: Module) => {
    const b = brouillons[module];
    return !b?.modifie || api.confirmer(`« ${b.fichier.nom} » (${NOMS_MODULES[module]}) n’est pas enregistré. Le remplacer quand même ?`, 'Remplacer');
  };

  const ouvrirDepuisAccueil = async () => {
    try {
      const lu = await api.ouvrir();
      if (!lu) return;
      let module: Module;
      try {
        module = moduleDe(lu);
      } catch (erreur) {
        montrer(erreur instanceof Error ? erreur.message : String(erreur), true);
        return;
      }
      if (await brouillonEnJeu(module)) recevoir(lu);
    } catch (erreur) {
      montrer(String(erreur), true);
    }
  };

  const signalerModifie = useCallback((m: boolean) => {
    modifie.current = m;
  }, []);

  const retourAccueil = () => {
    // Le module vient d'écrire son brouillon : l'accueil le propose aussitôt.
    setBrouillons(lireBrouillons());
    setEcran({ t: 'accueil' });
  };

  const commun = { theme, changerTheme, montrer, accueil: retourAccueil, ouvrir: recevoir, signalerModifie };

  return (
    <>
      {ecran.t === 'texte' ? (
        <Parchemin key={ecran.cle} depart={ecran.doc} nouveau={() => afficher('texte', nouveauTexte())} {...commun} />
      ) : ecran.t === 'tableur' ? (
        <Boulier key={ecran.cle} depart={ecran.doc} nouveau={() => afficher('tableur', nouveauClasseur())} {...commun} />
      ) : ecran.t === 'presentation' ? (
        <Lanterne key={ecran.cle} depart={ecran.doc} nouveau={() => afficher('presentation', nouvellePresentation())} {...commun} />
      ) : (
        <Accueil
          theme={theme}
          changerTheme={changerTheme}
          brouillons={brouillons}
          reprendre={(module) => {
            const b = brouillons[module];
            if (b) afficher(module, b);
          }}
          nouveau={async (module) => {
            if (!(await brouillonEnJeu(module))) return;
            ecrire(CLES_BROUILLON[module], null);
            afficher(module, module === 'texte' ? nouveauTexte() : module === 'tableur' ? nouveauClasseur() : nouvellePresentation());
          }}
          ouvrir={() => void ouvrirDepuisAccueil()}
        />
      )}
      {notice ? (
        <div className={`notice${notice.erreur ? ' erreur' : ''}`} role="status">
          {notice.texte}
        </div>
      ) : null}
    </>
  );
}

function Accueil({
  theme,
  changerTheme,
  brouillons,
  reprendre,
  nouveau,
  ouvrir,
}: {
  theme: Theme;
  changerTheme: () => void;
  brouillons: Brouillons;
  reprendre: (module: Module) => void;
  nouveau: (module: Module) => void;
  ouvrir: () => void;
}) {
  const reprises = MODULES.filter((m) => brouillons[m.id]);
  return (
    <div className="accueil">
      <header className="accueil-tete">
        <div className="marque">
          <img src="/goupil.png" alt="" />
          <div>
            <strong>Goupil</strong>
            <span>La suite bureautique de la tanière</span>
          </div>
        </div>
        <button type="button" className="icone" onClick={changerTheme} title={theme === 'clair' ? 'Thème sombre' : 'Thème clair'} aria-label="Changer de thème">
          {theme === 'clair' ? <IconeLune /> : <IconeSoleil />}
        </button>
      </header>
      <main className="accueil-corps">
        <section className="accueil-intro">
          <h1>Que faire aujourd’hui ?</h1>
          <p>Choisir un module pour commencer un document, ou ouvrir un fichier : Goupil choisit le bon module tout seul.</p>
          <div className="accueil-actions">
            <button type="button" className="primaire" onClick={ouvrir}>
              <IconeOuvrir /> Ouvrir un document
            </button>
            <span className="discret">.goupil, .docx, .xlsx, .pptx, .csv, .md — ou glisser le fichier sur la fenêtre</span>
          </div>
        </section>
        {reprises.length ? (
          <section className="reprises" aria-label="Reprendre">
            {reprises.map((m) => {
              const b = brouillons[m.id]!;
              return (
                <button type="button" className="reprise" key={m.id} onClick={() => reprendre(m.id)}>
                  <span className={`vignette-module v-${m.id}`} aria-hidden="true" />
                  <span>
                    <small>Reprendre</small>
                    <strong>{b.fichier.nom}</strong>
                    <span className="discret">{b.modifie ? `${m.nom} · modifications non enregistrées` : m.nom}</span>
                  </span>
                </button>
              );
            })}
          </section>
        ) : null}
        <section className="modules" aria-label="Modules">
          {MODULES.map((m) => (
            <article key={m.id} className={`module carte-${m.id}`}>
              <span className={`vignette-module v-${m.id}`} aria-hidden="true" />
              <div>
                <h2>
                  {m.nom} <span>{m.role}</span>
                </h2>
                <p>{m.description}</p>
              </div>
              <button type="button" className="primaire" onClick={() => nouveau(m.id)}>
                {m.nouveau}
              </button>
            </article>
          ))}
        </section>
      </main>
    </div>
  );
}
