<<<<<<< HEAD
// Goupil : la suite bureautique de la tanière. Accueil, puis un module par type de document : Boulier (tableur) dans
// cette version ; Parchemin (texte) et Lanterne (présentation) suivront. Le document en cours, les missions réussies
// et le travail de chaque mission sont gardés dans l'application : rien n'est perdu si la fenêtre se ferme.

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { api, type FichierLu, type TypeFichier } from './commun/api';
import { ecrireGoupil, extension, lireGoupil, NOMS_MODULES, sansExtension } from './commun/fichier';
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
  IconeModeles,
  IconeNouveau,
  IconeOuvrir,
  IconeRecommencer,
  IconeSoleil,
} from './commun/icons';
import { classeurVide, type Classeur } from './tableur/classeur';
import { ecrireCsv, lireCsv } from './tableur/csv';
import { AIDE_FONCTIONS, LECONS, MODELES } from './tableur/guide';
import { pageImprimable } from './tableur/impression';
import { evaluer, MISSIONS, type Mission, type Niveau, type Resultat } from './tableur/missions';
import { Tableur } from './tableur/Tableur';
import { ecrireXlsx, lireXlsx } from './tableur/xlsx';

type Theme = 'clair' | 'sombre';
type Ecran = 'accueil' | 'tableur';
type Tiroir = 'guide' | 'missions' | 'modeles' | null;
type Doc = { classeur: Classeur; chemin: string | null; nom: string; type: TypeFichier };
type MissionEnCours = { id: string; classeur: Classeur; resultats: Resultat[] | null; indice: boolean };
type Historique = { passe: Classeur[]; futur: Classeur[] };

const CLE_DOCUMENT = 'goupil.boulier.document';
const CLE_REUSSIES = 'goupil.boulier.missions';
const CLE_MISSION = 'goupil.boulier.mission.';
const CLE_THEME = 'goupil.theme';
const CLE_ECRAN = 'goupil.ecran';
const NIVEAUX: Niveau[] = ['Découverte', 'Seconde', 'PIX'];

function lire<T>(cle: string, defaut: T): T {
  try {
    const brut = localStorage.getItem(cle);
    return brut === null ? defaut : (JSON.parse(brut) as T);
  } catch {
    return defaut;
  }
}

const docVide = (): Doc => ({ classeur: classeurVide(), chemin: null, nom: 'sans titre.goupil', type: 'goupil' });
const signature = (c: Classeur) => JSON.stringify(c);

function brouillon(): { doc: Doc; enregistre: string } {
  const stocke = lire<{ doc?: Doc; enregistre?: string } | null>(CLE_DOCUMENT, null);
  if (stocke?.doc?.classeur?.feuilles?.length) return { doc: stocke.doc, enregistre: stocke.enregistre ?? '' };
  const doc = docVide();
  return { doc, enregistre: signature(doc.classeur) };
}

export function App() {
  const depart = useMemo(brouillon, []);
  const [doc, setDoc] = useState<Doc>(depart.doc);
  const [enregistre, setEnregistre] = useState(depart.enregistre);
  const [historique, setHistorique] = useState<Historique>({ passe: [], futur: [] });
  const [theme, setTheme] = useState<Theme>(() => (lire<string>(CLE_THEME, 'clair') === 'sombre' ? 'sombre' : 'clair'));
  const [ecran, setEcran] = useState<Ecran>(() => (lire<string>(CLE_ECRAN, 'accueil') === 'tableur' ? 'tableur' : 'accueil'));
  const [tiroir, setTiroir] = useState<Tiroir>(null);
  const [lecon, setLecon] = useState<string | null>(LECONS[0].id);
  const [mission, setMission] = useState<MissionEnCours | null>(null);
  const [reussies, setReussies] = useState<string[]>(() => lire<string[]>(CLE_REUSSIES, []));
  const [notice, setNotice] = useState<{ texte: string; erreur: boolean } | null>(null);
  const [menuExport, setMenuExport] = useState(false);
  const [reduit, setReduit] = useState(false);

  const missionCourante = mission ? MISSIONS.find((m) => m.id === mission.id) ?? null : null;
  const classeur = mission ? mission.classeur : doc.classeur;
  const modifie = signature(doc.classeur) !== enregistre;
=======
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
>>>>>>> 27bdd0da5afc343b2b4ed1e6a90e23f9a0938c9b

  const montrer = useCallback((texte: string, erreur = false) => setNotice({ texte, erreur }), []);
  useEffect(() => {
    if (!notice) return;
<<<<<<< HEAD
    const minuterie = window.setTimeout(() => setNotice(null), notice.erreur ? 8000 : 4000);
    return () => window.clearTimeout(minuterie);
  }, [notice]);

  useLayoutEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem(CLE_THEME, JSON.stringify(theme));
  }, [theme]);
  useEffect(() => localStorage.setItem(CLE_ECRAN, JSON.stringify(ecran)), [ecran]);
  useEffect(() => {
    const minuterie = window.setTimeout(() => localStorage.setItem(CLE_DOCUMENT, JSON.stringify({ doc, enregistre })), 400);
    return () => window.clearTimeout(minuterie);
  }, [doc, enregistre]);
  useEffect(() => {
    if (!mission) return;
    const minuterie = window.setTimeout(() => localStorage.setItem(CLE_MISSION + mission.id, JSON.stringify(mission.classeur)), 400);
    return () => window.clearTimeout(minuterie);
  }, [mission]);
  useEffect(() => localStorage.setItem(CLE_REUSSIES, JSON.stringify(reussies)), [reussies]);

  const titreFenetre = ecran === 'accueil' ? 'Goupil' : missionCourante ? `Mission : ${missionCourante.titre} — Boulier` : `${doc.nom}${modifie ? ' •' : ''} — Boulier`;
  useEffect(() => api.etat(titreFenetre, modifie), [titreFenetre, modifie]);

  // --- Modifications et annulation ---------------------------------------------------------------------------------
  const modifier = useCallback(
    (action: (c: Classeur) => void) => {
      const avant = mission ? mission.classeur : doc.classeur;
      const apres = structuredClone(avant);
      action(apres);
      if (signature(apres) === signature(avant)) return;
      setHistorique((h) => ({ passe: [...h.passe.slice(-99), avant], futur: [] }));
      if (mission) setMission({ ...mission, classeur: apres, resultats: mission.resultats && missionCourante ? evaluer(missionCourante, apres) : null });
      else setDoc((d) => ({ ...d, classeur: apres }));
    },
    [mission, doc.classeur, missionCourante],
  );
  const remplacer = (c: Classeur) => {
    if (mission) setMission({ ...mission, classeur: c, resultats: mission.resultats && missionCourante ? evaluer(missionCourante, c) : null });
    else setDoc((d) => ({ ...d, classeur: c }));
  };
  const annuler = () => {
    const precedent = historique.passe[historique.passe.length - 1];
    if (!precedent) return;
    setHistorique({ passe: historique.passe.slice(0, -1), futur: [classeur, ...historique.futur] });
    remplacer(precedent);
  };
  const retablir = () => {
    const suivant = historique.futur[0];
    if (!suivant) return;
    setHistorique({ passe: [...historique.passe, classeur], futur: historique.futur.slice(1) });
    remplacer(suivant);
  };

  // --- Fichiers ----------------------------------------------------------------------------------------------------
  const confirmerAbandon = async () => !modifie || (await api.confirmer('Le classeur en cours n’est pas enregistré. Continuer sans l’enregistrer ?', 'Continuer'));

  const quitterMission = () => {
    setMission(null);
    setHistorique({ passe: [], futur: [] });
  };

  const ouvrirDocument = (nouveau: Doc, avertissements: string[] = []) => {
    quitterMission();
    setDoc(nouveau);
    setEnregistre(nouveau.chemin && nouveau.type !== 'csv' ? signature(nouveau.classeur) : '');
    setEcran('tableur');
    if (avertissements.length) montrer(avertissements.join(' '), false);
  };

  const recevoir = useCallback(
    (fichier: FichierLu) => {
      const ext = extension(fichier.nom);
      try {
        if (ext === 'goupil') {
          const lu = lireGoupil(fichier.octets);
          if (lu.module !== 'tableur') {
            montrer(`Ce document s’ouvre dans ${NOMS_MODULES[lu.module]}, qui arrive dans une prochaine version de Goupil.`, true);
            return;
          }
          ouvrirDocument({ classeur: lu.contenu as Classeur, chemin: fichier.chemin, nom: fichier.nom, type: 'goupil' });
        } else if (ext === 'xlsx') {
          const { classeur: c, avertissements } = lireXlsx(fichier.octets);
          ouvrirDocument({ classeur: c, chemin: fichier.chemin, nom: fichier.nom, type: 'xlsx' }, avertissements);
        } else if (ext === 'csv' || ext === 'txt') {
          const texte = new TextDecoder('utf-8').decode(fichier.octets);
          const { classeur: c, avertissements } = lireCsv(texte, sansExtension(fichier.nom));
          ouvrirDocument({ classeur: c, chemin: null, nom: `${sansExtension(fichier.nom)}.goupil`, type: 'goupil' }, [
            'Données CSV ouvertes : l’enregistrement se fera en .goupil (formules et mise en forme comprises).',
            ...avertissements,
          ]);
        } else if (ext === 'xls' || ext === 'ods') {
          montrer(`Les fichiers .${ext} ne s’ouvrent pas encore : les enregistrer en .xlsx dans le tableur d’origine.`, true);
        } else montrer('Goupil ouvre les fichiers .goupil, .xlsx et .csv.', true);
=======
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
>>>>>>> 27bdd0da5afc343b2b4ed1e6a90e23f9a0938c9b
      } catch (erreur) {
        montrer(erreur instanceof Error ? erreur.message : String(erreur), true);
      }
    },
<<<<<<< HEAD
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [montrer],
  );

  useEffect(() => {
    void api.initial().then((fichier) => fichier && recevoir(fichier));
    return api.fichiersEntrants(
      async (fichier) => {
        if (await confirmerAbandon()) recevoir(fichier);
      },
      (message) => montrer(message, true),
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const nouveau = async () => {
    if (!(await confirmerAbandon())) return;
    const d = docVide();
    ouvrirDocument(d);
    setEnregistre(signature(d.classeur));
  };

  const ouvrir = async () => {
    if (!(await confirmerAbandon())) return;
    try {
      const fichier = await api.ouvrir();
      if (fichier) recevoir(fichier);
=======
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
>>>>>>> 27bdd0da5afc343b2b4ed1e6a90e23f9a0938c9b
    } catch (erreur) {
      montrer(String(erreur), true);
    }
  };

<<<<<<< HEAD
  const enregistrer = async (sous = false) => {
    if (mission) return;
    const type: TypeFichier = sous ? 'goupil' : doc.type;
    const nom = type === 'goupil' && !doc.nom.endsWith('.goupil') ? `${sansExtension(doc.nom)}.goupil` : doc.nom;
    try {
      let octets: Uint8Array;
      let avertissements: string[] = [];
      if (type === 'xlsx') ({ octets, avertissements } = ecrireXlsx(doc.classeur));
      else octets = ecrireGoupil('tableur', doc.classeur);
      const fichier = await api.enregistrer(octets, nom, type, sous || type !== doc.type ? null : doc.chemin);
      if (!fichier) return;
      setDoc((d) => ({ ...d, chemin: fichier.chemin, nom: fichier.nom, type }));
      setEnregistre(signature(doc.classeur));
      montrer(avertissements.length ? `Enregistré : ${fichier.nom}. ${avertissements.join(' ')}` : `Enregistré : ${fichier.nom}`);
    } catch (erreur) {
      montrer(`Enregistrement impossible : ${String(erreur)}`, true);
    }
  };

  const exporter = async (type: 'xlsx' | 'csv' | 'pdf') => {
    setMenuExport(false);
    const base = missionCourante ? missionCourante.id : sansExtension(doc.nom);
    try {
      if (type === 'pdf') {
        await api.imprimer(`${base}.html`, pageImprimable(classeur, missionCourante?.titre ?? sansExtension(doc.nom)));
        return;
      }
      if (type === 'xlsx') {
        const { octets, avertissements } = ecrireXlsx(classeur);
        const fichier = await api.enregistrer(octets, `${base}.xlsx`, 'xlsx', null);
        if (fichier) montrer(`Exporté : ${fichier.nom}. ${avertissements.join(' ')}`);
      } else {
        const fichier = await api.enregistrer(new TextEncoder().encode(ecrireCsv(classeur)), `${base}.csv`, 'csv', null);
        if (fichier) montrer(`Exporté : ${fichier.nom} (valeurs de la feuille « ${classeur.feuilles[classeur.active].nom} », séparées par « ; »).`);
      }
    } catch (erreur) {
      montrer(`Export impossible : ${String(erreur)}`, true);
    }
  };

  // Raccourcis de la fenêtre (le tableur gère les siens quand il a la main).
  useEffect(() => {
    const touche = (event: KeyboardEvent) => {
      if (event.defaultPrevented || !(event.ctrlKey || event.metaKey)) return;
      const k = event.key.toLowerCase();
      if (k === 's') {
        event.preventDefault();
        void enregistrer(event.shiftKey);
      } else if (k === 'o') {
        event.preventDefault();
        void ouvrir();
      } else if (k === 'n') {
        event.preventDefault();
        void nouveau();
      } else if (k === 'p') {
        event.preventDefault();
        void exporter('pdf');
      }
    };
    window.addEventListener('keydown', touche);
    return () => window.removeEventListener('keydown', touche);
  });

  // --- Missions ----------------------------------------------------------------------------------------------------
  const commencerMission = (m: Mission, depuisLeDebut = false) => {
    const enCours = depuisLeDebut ? null : lire<Classeur | null>(CLE_MISSION + m.id, null);
    setMission({ id: m.id, classeur: enCours?.feuilles?.length ? enCours : m.depart(), resultats: null, indice: false });
    setHistorique({ passe: [], futur: [] });
    setTiroir(null);
    setReduit(false);
    setEcran('tableur');
  };
  const verifierMission = () => {
    if (!mission || !missionCourante) return;
    const resultats = evaluer(missionCourante, mission.classeur);
    setMission({ ...mission, resultats });
    if (resultats.every((r) => r.ok) && !reussies.includes(mission.id)) setReussies([...reussies, mission.id]);
  };
  useEffect(() => {
    if (mission?.resultats?.every((r) => r.ok) && !reussies.includes(mission.id)) setReussies((r) => [...r, mission.id]);
  }, [mission, reussies]);
  const missionSuivante = missionCourante ? MISSIONS[MISSIONS.indexOf(missionCourante) + 1] ?? null : null;
  const reussie = Boolean(mission?.resultats?.every((r) => r.ok));

  const basculer = (t: Exclude<Tiroir, null>) => setTiroir((x) => (x === t ? null : t));

  return (
    <div className={`app${ecran === 'accueil' ? ' accueil-actif' : ''}`}>
      <header className="barre">
        <button type="button" className="marque" onClick={() => setEcran('accueil')} title="Accueil de Goupil">
          <img src="goupil.png" alt="" />
          <div>
            <strong>Goupil</strong>
            <span>{ecran === 'accueil' ? 'Suite bureautique' : 'Boulier · tableur'}</span>
          </div>
        </button>
        {ecran === 'tableur' ? (
          <>
            <div className="fichier" title={doc.chemin ?? undefined}>
              {missionCourante ? (
                <>Mission : {missionCourante.titre}</>
              ) : (
                <>
                  {doc.nom}
                  {modifie ? <span className="pastille" aria-label="modifications non enregistrées" /> : null}
                </>
              )}
            </div>
            <div className="groupe">
              <button type="button" onClick={() => void nouveau()} title="Nouveau classeur (Ctrl+N)">
                <IconeNouveau /> Nouveau
              </button>
              <button type="button" onClick={() => void ouvrir()} title="Ouvrir un fichier .goupil, .xlsx ou .csv (Ctrl+O)">
                <IconeOuvrir /> Ouvrir
              </button>
              <button type="button" onClick={() => void enregistrer()} disabled={Boolean(mission)} title={mission ? 'Le travail des missions est gardé dans l’application' : 'Enregistrer (Ctrl+S) · Ctrl+Maj+S : enregistrer sous'}>
                <IconeEnregistrer /> Enregistrer
              </button>
              <span className="ancre-menu">
                <button type="button" onClick={() => setMenuExport(!menuExport)} title="Exporter en .xlsx, en .csv, ou imprimer et enregistrer en PDF">
                  <IconeExporter /> Exporter
                </button>
                {menuExport ? (
                  <div className="menu" onMouseLeave={() => setMenuExport(false)}>
                    <button type="button" onClick={() => void exporter('xlsx')}>
                      Classeur Excel (.xlsx)
                    </button>
                    <button type="button" onClick={() => void exporter('csv')}>
                      Données CSV (.csv)
                    </button>
                    <button type="button" onClick={() => void exporter('pdf')}>
                      <IconeImprimer /> Imprimer ou PDF (Ctrl+P)
                    </button>
                  </div>
                ) : null}
              </span>
            </div>
            <div className="groupe apprendre">
              <button type="button" className={tiroir === 'guide' ? 'actif' : undefined} onClick={() => basculer('guide')}>
                <IconeGuide /> Guide
              </button>
              <button type="button" className={tiroir === 'missions' ? 'actif' : undefined} onClick={() => basculer('missions')}>
                <IconeDefis /> Missions <span className="compteur">{reussies.length}/{MISSIONS.length}</span>
              </button>
              <button type="button" className={tiroir === 'modeles' ? 'actif' : undefined} onClick={() => basculer('modeles')}>
                <IconeModeles /> Modèles
              </button>
            </div>
          </>
        ) : (
          <div className="fichier" />
        )}
        <button type="button" className="icone" onClick={() => setTheme((t) => (t === 'clair' ? 'sombre' : 'clair'))} title={theme === 'clair' ? 'Thème sombre' : 'Thème clair'}>
          {theme === 'clair' ? <IconeLune /> : <IconeSoleil />}
        </button>
      </header>

      {ecran === 'accueil' ? (
        <Accueil
          ouvrirTableur={() => setEcran('tableur')}
          ouvrir={() => void ouvrir()}
          missions={() => {
            setEcran('tableur');
            setTiroir('missions');
          }}
          reussies={reussies.length}
        />
      ) : (
        <div className={`espace${missionCourante ? ' avec-mission' : ''}${reduit ? ' reduit' : ''}`}>
          <Tableur classeur={classeur} modifier={modifier} annuler={annuler} retablir={retablir} peutAnnuler={historique.passe.length > 0} peutRetablir={historique.futur.length > 0} montrer={montrer} />

          {missionCourante && mission ? (
            <aside className="panneau-mission" aria-label="Mission en cours">
              <div className="mission-tete">
                <span className="surtitre">Mission · {missionCourante.niveau}</span>
                <button type="button" className="icone discret" onClick={() => setReduit(!reduit)} title={reduit ? 'Afficher la mission' : 'Réduire le panneau'}>
                  {reduit ? '‹' : '›'}
                </button>
              </div>
              {!reduit ? (
                <div className="mission-corps">
                  <h2>{missionCourante.titre}</h2>
                  <p>{missionCourante.contexte}</p>
                  <ol className="etapes">
                    {missionCourante.etapes.map((e, i) => (
                      <li key={i}>{e}</li>
                    ))}
                  </ol>
                  {mission.indice ? (
                    <p className="indice">
                      <IconeIndice /> {missionCourante.indice}
                    </p>
                  ) : null}
                  <h3 className="partie">Critères</h3>
                  <ul className="criteres">
                    {(mission.resultats ?? missionCourante.criteres.map((c) => ({ texte: c.texte, ok: false, message: null }))).map((r, i) => (
                      <li key={i} className={mission.resultats ? (r.ok ? 'ok' : 'ko') : undefined}>
                        <span className="etat-defi">{mission.resultats && r.ok ? <IconeCoche /> : null}</span>
                        <div>
                          {r.texte}
                          {mission.resultats && !r.ok && r.message ? <small>{r.message}</small> : null}
                        </div>
                      </li>
                    ))}
                  </ul>
                  {reussie ? (
                    <div className="verdict reussi">
                      <img src="renards/renard-saut.png" alt="" />
                      <div>
                        Mission réussie !
                        {missionSuivante ? (
                          <button type="button" className="primaire" onClick={() => commencerMission(missionSuivante)}>
                            Mission suivante
                          </button>
                        ) : null}
                      </div>
                    </div>
                  ) : null}
                  <div className="mission-actions">
                    <button type="button" className="primaire" onClick={verifierMission}>
                      <IconeCoche /> Vérifier
                    </button>
                    <button type="button" onClick={() => setMission({ ...mission, indice: !mission.indice })}>
                      <IconeIndice /> Indice
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        if (await api.confirmer('Revenir au classeur de départ de la mission ? Le travail fait sera perdu.', 'Recommencer')) commencerMission(missionCourante, true);
                      }}
                    >
                      <IconeRecommencer /> Recommencer
                    </button>
                    <button type="button" className="discret" onClick={quitterMission}>
                      Quitter la mission
                    </button>
                  </div>
                </div>
              ) : null}
            </aside>
          ) : null}

          {tiroir ? (
            <aside className="tiroir" aria-label={{ guide: 'Guide', missions: 'Missions', modeles: 'Modèles' }[tiroir]}>
              <div className="tiroir-tete">
                <h2>{{ guide: 'Guide du tableur', missions: 'Missions', modeles: 'Modèles' }[tiroir]}</h2>
                <button type="button" className="icone discret" onClick={() => setTiroir(null)} aria-label="Fermer">
                  <IconeFermer />
                </button>
              </div>
              {tiroir === 'guide' ? (
                <div className="tiroir-corps">
                  <details className="aide-memoire">
                    <summary>Aide-mémoire des fonctions</summary>
                    <table>
                      <tbody>
                        {AIDE_FONCTIONS.map((x) => (
                          <tr key={x.syntaxe}>
                            <td>
                              <code>{x.syntaxe}</code>
                            </td>
                            <td>{x.role}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </details>
                  {LECONS.map((l) => (
                    <div key={l.id} className={`lecon${lecon === l.id ? ' ouverte' : ''}`}>
                      <button type="button" className="lecon-titre" onClick={() => setLecon(lecon === l.id ? null : l.id)}>
                        {l.titre}
                      </button>
                      {lecon === l.id ? (
                        <div className="lecon-corps">
                          {l.texte.map((p, i) => (
                            <p key={i}>{p}</p>
                          ))}
                          {l.exemple ? <pre className="source">{l.exemple}</pre> : null}
                        </div>
                      ) : null}
                    </div>
                  ))}
                </div>
              ) : tiroir === 'missions' ? (
                <div className="tiroir-corps">
                  <div className="progression">
                    <img src="renards/renard-assis.png" alt="" />
                    <div>
                      <strong>
                        {reussies.length} mission{reussies.length > 1 ? 's' : ''} réussie{reussies.length > 1 ? 's' : ''} sur {MISSIONS.length}
                      </strong>
                      <div className="jauge">
                        <span style={{ width: `${(reussies.length / MISSIONS.length) * 100}%` }} />
                      </div>
                    </div>
                  </div>
                  <p className="discret">Chaque mission part d’un classeur prêt à compléter. Le travail est gardé, même en quittant la mission ; le classeur personnel reste à part.</p>
                  {NIVEAUX.map((niveau) => (
                    <div key={niveau}>
                      <h3 className="partie">{niveau === 'Seconde' ? 'Seconde et SNT' : niveau}</h3>
                      <ol className="defis">
                        {MISSIONS.filter((m) => m.niveau === niveau).map((m) => (
                          <li key={m.id}>
                            <button type="button" className={mission?.id === m.id ? 'actif' : undefined} onClick={() => commencerMission(m)}>
                              <span className={`etat-defi${reussies.includes(m.id) ? ' fait' : ''}`}>{reussies.includes(m.id) ? <IconeCoche /> : null}</span>
                              <span>
                                <strong>{m.titre}</strong>
                                <small>{m.contexte}</small>
                              </span>
                            </button>
                          </li>
                        ))}
                      </ol>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="tiroir-corps">
                  <p className="discret">Un modèle ouvre un nouveau classeur, déjà organisé, avec ses formules.</p>
                  {MODELES.map((m) => (
                    <div key={m.id} className="modele">
                      <div>
                        <strong>{m.titre}</strong>
                        <p>{m.description}</p>
                      </div>
                      <button
                        type="button"
                        onClick={async () => {
                          if (!(await confirmerAbandon())) return;
                          ouvrirDocument({ classeur: m.creer(), chemin: null, nom: m.nom, type: 'goupil' });
                          setTiroir(null);
                        }}
                      >
                        Utiliser
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </aside>
          ) : null}
        </div>
      )}

      {notice ? (
        <div className={`notice${notice.erreur ? ' erreur' : ''}`} role="status" onClick={() => setNotice(null)}>
          {notice.texte}
        </div>
      ) : null}
    </div>
  );
}

function Accueil({ ouvrirTableur, ouvrir, missions, reussies }: { ouvrirTableur: () => void; ouvrir: () => void; missions: () => void; reussies: number }) {
  const premier = useRef<HTMLButtonElement>(null);
  useEffect(() => premier.current?.focus(), []);
  return (
    <main className="accueil">
      <div className="accueil-tete">
        <img src="renards/renard-assis.png" alt="" />
        <div>
          <h1>Goupil</h1>
          <p>Traitement de texte, tableur et présentation, avec des missions pour s’entraîner.</p>
        </div>
      </div>
      <div className="modules">
        <button type="button" ref={premier} className="module tableur" onClick={ouvrirTableur}>
          <span className="module-icone" aria-hidden="true">
            <svg viewBox="0 0 48 48" width="44" height="44">
              <rect x="6" y="8" width="36" height="32" rx="4" fill="none" stroke="currentColor" strokeWidth="3" />
              <path d="M6 18h36M6 29h36M19 8v32M31 8v32" stroke="currentColor" strokeWidth="2.5" />
            </svg>
          </span>
          <strong>Boulier</strong>
          <span>Tableur</span>
          <small>Formules, références, tri, filtre, graphiques</small>
        </button>
        <div className="module texte bientot" aria-disabled="true">
          <span className="module-icone" aria-hidden="true">
            <svg viewBox="0 0 48 48" width="44" height="44">
              <path d="M12 6h18l8 8v28H12z" fill="none" stroke="currentColor" strokeWidth="3" strokeLinejoin="round" />
              <path d="M18 22h14M18 29h14M18 36h9" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
            </svg>
          </span>
          <strong>Parchemin</strong>
          <span>Traitement de texte</span>
          <small>Prochaine version</small>
        </div>
        <div className="module presentation bientot" aria-disabled="true">
          <span className="module-icone" aria-hidden="true">
            <svg viewBox="0 0 48 48" width="44" height="44">
              <rect x="6" y="8" width="36" height="24" rx="3" fill="none" stroke="currentColor" strokeWidth="3" />
              <path d="M24 32v8M16 42h16M14 24l7-7 5 5 8-8" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
          <strong>Lanterne</strong>
          <span>Présentation</span>
          <small>Prochaine version</small>
        </div>
      </div>
      <div className="accueil-actions">
        <button type="button" onClick={ouvrir}>
          <IconeOuvrir /> Ouvrir un fichier (.goupil, .xlsx, .csv)
        </button>
        <button type="button" onClick={missions}>
          <IconeDefis /> Missions du tableur <span className="compteur">{reussies}/{MISSIONS.length}</span>
        </button>
      </div>
      <p className="discret accueil-pied">
        <IconeAccueil /> Les documents restent sur l’ordinateur. Aucun compte, aucune donnée envoyée.
      </p>
    </main>
=======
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
>>>>>>> 27bdd0da5afc343b2b4ed1e6a90e23f9a0938c9b
  );
}
