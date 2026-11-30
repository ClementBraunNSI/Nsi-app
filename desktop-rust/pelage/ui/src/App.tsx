import { useCallback, useDeferredValue, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ACTIONS_CSS, ACTIONS_HTML, RACCOURCIS } from './actions';
import { analyserPage, type Gravite, type Probleme } from './analyse';
import { api, IN_APP, type Page } from './api';
import { Apercu } from './apercu';
import { verifier, type Verdict } from './check';
import { AIDE_MEMOIRE, DEFIS, LECONS, MODELES, NOUVELLE_PAGE, PAGE_DE_DEPART, type Defi, type Lecon, type Projet } from './content';
import type { EditorHandle, Fichier } from './editor';
import {
  IconeCoche,
  IconeDefis,
  IconeEnregistrer,
  IconeExporter,
  IconeFermer,
  IconeGuide,
  IconeLune,
  IconeModeles,
  IconeNavigateur,
  IconeNouveau,
  IconeOrdinateur,
  IconeOuvrir,
  IconeProblemes,
  IconeSoleil,
  IconeTablette,
  IconeTelephone,
} from './icons';
import { cheminLocal, ligneDe, nomsDesFeuilles, pageApercu, pageUnique, titrePage } from './projet';

// L'éditeur (Monaco, l'essentiel du poids de l'interface) se charge à part, dès maintenant : la fenêtre montre
// aussitôt le code et la page, l'éditeur prend la place du code un instant plus tard.
const chargementEditeur = import('./editor');

type Theme = 'clair' | 'sombre';
type Tiroir = 'guide' | 'defis' | 'modeles' | null;
/** Le code d'une page : le HTML et le contenu de chaque feuille de style connue (chemin → contenu). */
type Fichiers = { html: string; feuilles: Record<string, string> };
type Doc = { path: string | null; name: string; folder: string | null };
/** `enregistre` : ce que contient le disque, pour savoir ce qui a changé. `cle` change à chaque nouvelle page. */
type Brouillon = { doc: Doc; fichiers: Fichiers; enregistre: Fichiers; cle: string };
type DefiEnCours = { id: string; fichiers: Fichiers; verdict: Verdict | null; indice: boolean; verification: boolean; cle: string };

/** Identifiant de la page dans l'éditeur et dans l'analyse ; les feuilles sont désignées par leur chemin. */
const PAGE = 'page';
const ECRANS = [
  { id: 'ordinateur', label: 'Ordinateur', largeur: null, icone: <IconeOrdinateur /> },
  { id: 'tablette', label: 'Tablette (768 pixels)', largeur: 768, icone: <IconeTablette /> },
  { id: 'telephone', label: 'Téléphone (390 pixels)', largeur: 390, icone: <IconeTelephone /> },
] as const;

const CLE_BROUILLON = 'pelage.brouillon';
const CLE_THEME = 'pelage.theme';
const CLE_TAILLE = 'pelage.taille';
const CLE_DEFIS = 'pelage.defis';
const CLE_SUGGESTIONS = 'pelage.suggestions';

let compteur = 0;
const nouvelleCle = () => `p${Date.now().toString(36)}${(compteur += 1)}`;

function lire<T>(cle: string, defaut: T): T {
  try {
    const brut = localStorage.getItem(cle);
    return brut === null ? defaut : (JSON.parse(brut) as T);
  } catch {
    return defaut;
  }
}

function ecrire(cle: string, valeur: unknown) {
  try {
    localStorage.setItem(cle, JSON.stringify(valeur));
  } catch {
    // Stockage plein ou indisponible : le brouillon n'est simplement pas gardé.
  }
}

const fichiersDe = (projet: Projet): Fichiers => ({ html: projet.html, feuilles: { ...projet.feuilles } });

function brouillonDe(projet: Projet, enregistre: Fichiers | null): Brouillon {
  const fichiers = fichiersDe(projet);
  return { doc: { path: null, folder: null, name: projet.nom }, fichiers, enregistre: enregistre ?? fichiers, cle: nouvelleCle() };
}

/** Dernier état de la page, gardé dans l'application : rien n'est perdu si la fenêtre se ferme. */
function brouillonDepart(): Brouillon {
  const stocke = lire<Partial<Brouillon> | null>(CLE_BROUILLON, null);
  if (stocke?.doc && typeof stocke.fichiers?.html === 'string' && stocke.enregistre) {
    return { doc: stocke.doc, fichiers: stocke.fichiers, enregistre: stocke.enregistre, cle: nouvelleCle() };
  }
  return brouillonDe(PAGE_DE_DEPART, null);
}

const nomSansExtension = (nom: string) => nom.replace(/\.html?$/i, '');

/** Ajoute à une page le lien vers une feuille de style, à la fin de <head> (ou au début de la page). */
function relier(html: string, rel: string): string {
  const balise = `<link rel="stylesheet" href="${rel}">`;
  const fin = /([ \t]*)<\/head\s*>/i.exec(html);
  if (fin) return `${html.slice(0, fin.index)}${fin[1]}  ${balise}\n${html.slice(fin.index)}`;
  return `${balise}\n${html}`;
}

/** Le code tel qu'il apparaîtra dans l'éditeur, le temps que Monaco se charge. */
function EditeurEnAttente({ texte, taille }: { texte: string; taille: number }) {
  return (
    <pre className="editeur-hote editeur-attente" style={{ fontSize: taille, lineHeight: `${Math.round(taille * 1.6)}px` }}>
      {texte}
    </pre>
  );
}

const NOMS_GRAVITE: Record<Gravite, [string, string]> = {
  erreur: ['erreur', 'erreurs'],
  attention: ['attention', 'attentions'],
  conseil: ['conseil', 'conseils'],
};

export function App() {
  const depart = useMemo(brouillonDepart, []);
  const [brouillon, setBrouillon] = useState<Brouillon>(depart);
  const [theme, setTheme] = useState<Theme>(() => (lire<string>(CLE_THEME, 'clair') === 'sombre' ? 'sombre' : 'clair'));
  const [taille, setTaille] = useState(() => Math.min(22, Math.max(12, Number(lire<number>(CLE_TAILLE, 15)) || 15)));
  const [suggestions, setSuggestions] = useState(() => lire<boolean>(CLE_SUGGESTIONS, true) !== false);
  const [tiroir, setTiroir] = useState<Tiroir>(null);
  const [lecon, setLecon] = useState<string | null>(LECONS[1].id);
  const [defi, setDefi] = useState<DefiEnCours | null>(null);
  const [reussis, setReussis] = useState<string[]>(() => lire<string[]>(CLE_DEFIS, []));
  const [onglet, setOnglet] = useState<string>(PAGE);
  const [ecran, setEcran] = useState<(typeof ECRANS)[number]['id']>('ordinateur');
  const [listeProblemes, setListeProblemes] = useState(false);
  const [notice, setNotice] = useState<{ texte: string; erreur: boolean } | null>(null);
  const editeur = useRef<EditorHandle>(null);
  const [Editor, setEditor] = useState<typeof import('./editor').Editor | null>(null);
  useEffect(() => {
    void chargementEditeur.then((module) => setEditor(() => module.Editor));
  }, []);

  const { doc } = brouillon;
  const defiCourant = defi ? (DEFIS.find((item) => item.id === defi.id) ?? null) : null;
  const courant = defi ? defi.fichiers : brouillon.fichiers;
  const cleProjet = defi ? defi.cle : brouillon.cle;

  // Feuilles reliées par la page : un onglet chacune.
  const signatureLiens = nomsDesFeuilles(courant.html).join('\n');
  const liens = useMemo(() => (signatureLiens ? signatureLiens.split('\n') : []), [signatureLiens]);
  const ongletAffiche = onglet === PAGE || liens.includes(onglet) ? onglet : PAGE;

  const modifies = useMemo(() => {
    const { fichiers, enregistre } = brouillon;
    const sortie = new Set<string>();
    if (fichiers.html !== enregistre.html) sortie.add(PAGE);
    for (const rel of liens) if ((fichiers.feuilles[rel] ?? '') !== enregistre.feuilles[rel]) sortie.add(rel);
    return sortie;
  }, [brouillon, liens]);
  const modifie = modifies.size > 0;

  const montrer = useCallback((texteNotice: string, erreur = false) => setNotice({ texte: texteNotice, erreur }), []);
  useEffect(() => {
    if (!notice) return;
    const minuterie = window.setTimeout(() => setNotice(null), notice.erreur ? 7000 : 3500);
    return () => window.clearTimeout(minuterie);
  }, [notice]);

  useEffect(() => api.setState(`${doc.name}${modifie ? ' •' : ''} — Pelage`, modifie), [doc.name, modifie]);

  useEffect(() => {
    const minuterie = window.setTimeout(() => ecrire(CLE_BROUILLON, { doc: brouillon.doc, fichiers: brouillon.fichiers, enregistre: brouillon.enregistre }), 400);
    return () => window.clearTimeout(minuterie);
  }, [brouillon]);

  // Avant le premier affichage : pas d'éclair clair au lancement en thème sombre.
  useLayoutEffect(() => {
    document.documentElement.dataset.theme = theme;
    ecrire(CLE_THEME, theme);
  }, [theme]);
  useEffect(() => ecrire(CLE_TAILLE, taille), [taille]);
  useEffect(() => ecrire(CLE_SUGGESTIONS, suggestions), [suggestions]);
  useEffect(() => ecrire(CLE_DEFIS, reussis), [reussis]);

  /** Change le code affiché (page ou défi en cours). */
  const changerFichiers = useCallback(
    (changer: (fichiers: Fichiers) => Fichiers) => {
      if (defi) {
        setDefi((avant) => {
          if (!avant) return avant;
          const fichiers = changer(avant.fichiers);
          return fichiers === avant.fichiers ? avant : { ...avant, fichiers, verdict: null };
        });
      } else {
        setBrouillon((avant) => {
          const fichiers = changer(avant.fichiers);
          return fichiers === avant.fichiers ? avant : { ...avant, fichiers };
        });
      }
    },
    [defi],
  );

  const changerFichier = useCallback(
    (id: string, valeur: string) =>
      changerFichiers((fichiers) => {
        if (id === PAGE) return fichiers.html === valeur ? fichiers : { ...fichiers, html: valeur };
        return fichiers.feuilles[id] === valeur ? fichiers : { ...fichiers, feuilles: { ...fichiers.feuilles, [id]: valeur } };
      }),
    [changerFichiers],
  );

  /** Page ouverte depuis le disque : ses feuilles de style sont lues avant l'affichage. */
  const chargerPage = useCallback(async (page: Page) => {
    const rels = nomsDesFeuilles(page.content);
    const contenus = await Promise.all(rels.map((rel) => (page.path ? api.readStylesheet(rel).catch(() => null) : Promise.resolve(null))));
    const feuilles: Record<string, string> = {};
    const surDisque: Record<string, string> = {};
    rels.forEach((rel, i) => {
      feuilles[rel] = contenus[i] ?? '';
      if (contenus[i] !== null) surDisque[rel] = contenus[i]!;
    });
    setDefi(null);
    setOnglet(PAGE);
    setBrouillon({
      doc: { path: page.path, folder: page.folder, name: page.name },
      fichiers: { html: page.content, feuilles },
      enregistre: { html: page.path ? page.content : '', feuilles: surDisque },
      cle: nouvelleCle(),
    });
  }, []);

  const remplacer = useCallback((projet: Projet, enregistre: Fichiers | null) => {
    setDefi(null);
    setOnglet(PAGE);
    setBrouillon(brouillonDe(projet, enregistre));
  }, []);

  // Brouillon repris : la page enregistrée retrouve son dossier. Puis fichier reçu au lancement (« Ouvrir avec »).
  useEffect(() => {
    void (depart.doc.path ? api.resume(depart.doc.path) : Promise.resolve(false))
      .then(() => api.initial())
      .then((recu) => recu && chargerPage(recu))
      .catch(() => {});
  }, [depart, chargerPage]);

  // Feuille reliée en cours d'écriture : son contenu est lu sur le disque s'il existe, sinon elle est créée vide.
  const lectures = useRef(new Set<string>());
  useEffect(() => {
    if (defi) return;
    const manquantes = liens.filter((rel) => brouillon.fichiers.feuilles[rel] === undefined && !lectures.current.has(rel));
    if (!manquantes.length) return;
    const minuterie = window.setTimeout(() => {
      for (const rel of manquantes) {
        lectures.current.add(rel);
        void (doc.path ? api.readStylesheet(rel).catch(() => null) : Promise.resolve(null)).then((contenu) => {
          lectures.current.delete(rel);
          setBrouillon((avant) => {
            if (avant.fichiers.feuilles[rel] !== undefined) return avant;
            const fichiers = { ...avant.fichiers, feuilles: { ...avant.fichiers.feuilles, [rel]: contenu ?? '' } };
            const enregistre = contenu === null ? avant.enregistre : { ...avant.enregistre, feuilles: { ...avant.enregistre.feuilles, [rel]: contenu } };
            return { ...avant, fichiers, enregistre };
          });
        });
      }
    }, 350);
    return () => window.clearTimeout(minuterie);
  }, [liens, brouillon.fichiers.feuilles, doc.path, defi]);

  const modifieRef = useRef(modifie);
  modifieRef.current = modifie;
  const confirmerPerte = useCallback(
    async () => !modifieRef.current || api.confirm('La page en cours n’est pas enregistrée. Continuer sans l’enregistrer ?', 'Continuer sans enregistrer'),
    [],
  );

  // Fichier glissé sur la fenêtre.
  useEffect(
    () =>
      api.onIncomingFile(
        (recu) => {
          void confirmerPerte().then((ok) => {
            if (ok) void chargerPage(recu);
          });
        },
        (message) => montrer(message, true),
      ),
    [confirmerPerte, chargerPage, montrer],
  );

  const nouveau = async () => {
    if (await confirmerPerte()) remplacer(NOUVELLE_PAGE, null);
  };

  const ouvrir = async () => {
    if (!(await confirmerPerte())) return;
    try {
      const recu = await api.open();
      if (recu) await chargerPage(recu);
    } catch (erreur) {
      montrer(String(erreur), true);
    }
  };

  const enregistrer = async (sous = false): Promise<boolean> => {
    if (defi) return false;
    const { fichiers } = brouillon;
    const nouvellePlace = sous || !doc.path;
    const styles = liens
      .filter((rel) => nouvellePlace || modifies.has(rel))
      .map((rel) => ({ rel, content: fichiers.feuilles[rel] ?? '' }));
    try {
      const resultat = await api.save({ ...doc, content: fichiers.html }, styles, nouvellePlace);
      if (!resultat) return false;
      setBrouillon((avant) => ({
        ...avant,
        doc: { name: resultat.name, path: resultat.path || avant.doc.path, folder: resultat.folder || avant.doc.folder },
        enregistre: {
          html: fichiers.html,
          feuilles: { ...avant.enregistre.feuilles, ...Object.fromEntries(styles.map((style) => [style.rel, style.content])) },
        },
      }));
      montrer(IN_APP ? `Enregistré : ${[resultat.name, ...styles.map((style) => style.rel)].join(', ')}.` : 'Fichiers téléchargés.');
      return true;
    } catch (erreur) {
      montrer(String(erreur), true);
      return false;
    }
  };

  const feuillesCourantes = useMemo(() => new Map(liens.map((rel) => [rel, courant.feuilles[rel] ?? ''])), [liens, courant.feuilles]);

  const exporter = async () => {
    const nom = defiCourant ? `defi-${defiCourant.id}` : nomSansExtension(doc.name);
    try {
      const chemin = await api.exportPage(`${nom} (un seul fichier).html`, pageUnique(courant.html, feuillesCourantes));
      if (chemin) montrer(IN_APP ? 'Page enregistrée en un seul fichier.' : 'Page téléchargée.');
    } catch (erreur) {
      montrer(String(erreur), true);
    }
  };

  const voirDansLeNavigateur = async () => {
    if (!IN_APP || defi) {
      void api.openInBrowser(pageUnique(courant.html, feuillesCourantes));
      return;
    }
    if (modifie || !doc.path) {
      if (!doc.path) montrer('Le navigateur ouvre le fichier enregistré : choisir d’abord où enregistrer la page.');
      if (!(await enregistrer())) return;
    }
    try {
      await api.openInBrowser('');
    } catch (erreur) {
      montrer(String(erreur), true);
    }
  };

  const utiliserModele = async (id: string) => {
    const modele = MODELES.find((item) => item.id === id);
    if (!modele || !(await confirmerPerte())) return;
    remplacer(modele.projet, { html: '', feuilles: {} });
    setTiroir(null);
  };

  const commencerDefi = (item: Defi) => {
    setDefi({ id: item.id, fichiers: fichiersDe(item.depart), verdict: null, indice: false, verification: false, cle: nouvelleCle() });
    setOnglet(PAGE);
    setTiroir(null);
  };

  const verifierDefi = async () => {
    if (!defi || !defiCourant) return;
    setDefi({ ...defi, verification: true });
    let verdict: Verdict;
    try {
      verdict = await verifier(defiCourant.cible, { nom: 'index.html', ...defi.fichiers }, defiCourant.proprietes);
    } catch (erreur) {
      verdict = { ok: false, message: `Vérification impossible : ${erreur instanceof Error ? erreur.message : String(erreur)}` };
    }
    setDefi((avant) => (avant && avant.id === defi.id ? { ...avant, verdict, verification: false } : avant));
    if (verdict.ok) setReussis((avant) => (avant.includes(defi.id) ? avant : [...avant, defi.id]));
  };

  const defiSuivant = () => {
    const index = DEFIS.findIndex((item) => item.id === defi?.id);
    const suivant = DEFIS.slice(index + 1).find((item) => !reussis.includes(item.id)) ?? DEFIS[index + 1];
    if (suivant) commencerDefi(suivant);
    else {
      setDefi(null);
      montrer('Tous les défis sont terminés.');
    }
  };

  /** « Essayer » du guide : le HTML à la place du curseur, les règles CSS à la fin de la feuille de style. */
  const essayer = (item: Lecon) => {
    setOnglet(PAGE);
    editeur.current?.show(PAGE);
    editeur.current?.insert(item.html);
    if (!item.css) return;
    const css = item.css;
    const rel = liens[0] ?? 'style.css';
    changerFichiers((fichiers) => {
      const avant = fichiers.feuilles[rel] ?? '';
      const separation = avant.trim() ? (avant.endsWith('\n') ? '\n' : '\n\n') : '';
      return {
        html: liens.length ? fichiers.html : relier(fichiers.html, rel),
        feuilles: { ...fichiers.feuilles, [rel]: `${avant}${separation}${css}\n` },
      };
    });
    montrer(liens.length ? `Règles CSS ajoutées à la fin de ${rel}.` : `Feuille de style ${rel} reliée à la page, avec les règles CSS de l’exemple.`);
  };

  // Liens de l'aperçu : Internet dans le navigateur de l'ordinateur, autre page du site dans Pelage.
  const suivreLien = async (href: string) => {
    if (/^(https?:|mailto:)/i.test(href)) {
      api.openLink(href);
      return;
    }
    const rel = cheminLocal(href);
    if (!rel || !/\.html?$/i.test(rel)) {
      montrer(`Lien « ${href} » : seuls les liens vers Internet (https://…), vers une partie de la page (#…) et vers une autre page .html du dossier sont suivis.`);
      return;
    }
    if (defi) {
      montrer(`Lien vers ${rel} : les liens entre pages ne sont pas suivis pendant un défi.`);
      return;
    }
    if (!doc.path) {
      montrer(`Lien vers ${rel} : enregistrer d’abord la page, dans le dossier du site, pour suivre les liens vers ses autres pages.`);
      return;
    }
    if (!(await confirmerPerte())) return;
    try {
      await chargerPage(await api.openLinked(rel));
      montrer(`Page ${rel} ouverte.`);
    } catch (erreur) {
      montrer(`${rel} : ${String(erreur)}`, true);
    }
  };

  const raccourcis = {
    save: () => void enregistrer(),
    open: () => void ouvrir(),
    new: () => void nouveau(),
    bold: () => editeur.current && ongletAffiche === PAGE && RACCOURCIS.gras.lancer(editeur.current),
    italic: () => editeur.current && ongletAffiche === PAGE && RACCOURCIS.italique.lancer(editeur.current),
  };
  const raccourcisRef = useRef(raccourcis);
  raccourcisRef.current = raccourcis;
  useEffect(() => {
    const touche = (event: KeyboardEvent) => {
      if (!(event.ctrlKey || event.metaKey)) return;
      const cle = event.key.toLowerCase();
      const action = cle === 's' ? 'save' : cle === 'o' ? 'open' : cle === 'n' ? 'new' : null;
      if (!action) return;
      event.preventDefault();
      raccourcisRef.current[action]();
    };
    window.addEventListener('keydown', touche);
    return () => window.removeEventListener('keydown', touche);
  }, []);

  // Fichiers de l'éditeur et analyse (sur une version légèrement différée : la frappe reste prioritaire).
  const fichiersEditeur = useMemo<Fichier[]>(
    () => [{ id: PAGE, langage: 'html', contenu: courant.html }, ...liens.map((rel) => ({ id: rel, langage: 'css' as const, contenu: courant.feuilles[rel] ?? '' }))],
    [courant, liens],
  );
  const aAnalyser = useDeferredValue(fichiersEditeur);
  const problemes = useMemo(
    () => analyserPage(PAGE, aAnalyser[0].contenu, aAnalyser.slice(1).map((fichier) => ({ rel: fichier.id, css: fichier.contenu }))),
    [aAnalyser],
  );
  const textes = useMemo(() => new Map(aAnalyser.map((fichier) => [fichier.id, fichier.contenu])), [aAnalyser]);
  const nombres = useMemo(() => {
    const sortie: Record<Gravite, number> = { erreur: 0, attention: 0, conseil: 0 };
    for (const probleme of problemes) sortie[probleme.gravite] += 1;
    return sortie;
  }, [problemes]);
  const problemesParFichier = useMemo(() => {
    const sortie = new Map<string, Gravite>();
    for (const probleme of problemes) {
      const avant = sortie.get(probleme.fichier);
      if (!avant || probleme.gravite === 'erreur' || (probleme.gravite === 'attention' && avant === 'conseil')) sortie.set(probleme.fichier, probleme.gravite);
    }
    return sortie;
  }, [problemes]);
  const nomFichier = (id: string) => (id === PAGE ? (defi ? 'index.html' : doc.name) : id);

  const allerAuProbleme = (probleme: Probleme) => {
    setOnglet(probleme.fichier);
    editeur.current?.reveal(probleme.fichier, probleme.debut, probleme.fin);
  };

  const base = defi ? null : api.baseUrl(doc.folder);
  const pageAffichee = useMemo(() => pageApercu(courant.html, feuillesCourantes, base), [courant.html, feuillesCourantes, base]);
  const titre = useMemo(() => titrePage(courant.html), [courant.html]);
  const pageAttendue = useMemo(
    () => (defiCourant ? pageApercu(defiCourant.cible.html, new Map(Object.entries(defiCourant.cible.feuilles)), null) : ''),
    [defiCourant],
  );
  const largeur = ECRANS.find((item) => item.id === ecran)?.largeur ?? null;

  const basculer = (cible: Exclude<Tiroir, null>) => setTiroir((avant) => (avant === cible ? null : cible));
  const indexDefi = defiCourant ? DEFIS.indexOf(defiCourant) : -1;
  const actions = ongletAffiche === PAGE ? ACTIONS_HTML : ACTIONS_CSS;
  const totalProblemes = nombres.erreur + nombres.attention + nombres.conseil;
  const texteAttente = ongletAffiche === PAGE ? courant.html : (courant.feuilles[ongletAffiche] ?? '');

  return (
    <div className="app">
      <header className="barre">
        <div className="marque">
          <img src="/pelage.png" alt="" />
          <div>
            <strong>Pelage</strong>
            <span>Écrire une page web</span>
          </div>
        </div>
        <div className="fichier" title={doc.path ?? undefined}>
          {defiCourant ? (
            <>Défi : {defiCourant.titre}</>
          ) : (
            <>
              {doc.name}
              {modifie ? <span className="pastille" aria-label="modifications non enregistrées" /> : null}
            </>
          )}
        </div>
        <div className="groupe">
          <button type="button" onClick={() => void nouveau()} title="Nouvelle page (Ctrl+N)">
            <IconeNouveau /> Nouveau
          </button>
          <button type="button" onClick={() => void ouvrir()} title="Ouvrir une page .html (Ctrl+O)">
            <IconeOuvrir /> Ouvrir
          </button>
          <button type="button" onClick={() => void enregistrer()} disabled={Boolean(defi)} title="Enregistrer la page et ses feuilles de style (Ctrl+S)">
            <IconeEnregistrer /> Enregistrer
          </button>
          <button type="button" onClick={() => void exporter()} title="Enregistrer la page en un seul fichier .html, feuilles de style comprises">
            <IconeExporter /> Exporter
          </button>
          <button type="button" onClick={() => void voirDansLeNavigateur()} title="Ouvrir la page enregistrée dans le navigateur de l’ordinateur">
            <IconeNavigateur /> Navigateur
          </button>
        </div>
        <div className="groupe apprendre">
          <button type="button" className={tiroir === 'guide' ? 'actif' : undefined} onClick={() => basculer('guide')}>
            <IconeGuide /> Guide
          </button>
          <button type="button" className={tiroir === 'defis' ? 'actif' : undefined} onClick={() => basculer('defis')}>
            <IconeDefis /> Défis <span className="compteur">{reussis.length}/{DEFIS.length}</span>
          </button>
          <button type="button" className={tiroir === 'modeles' ? 'actif' : undefined} onClick={() => basculer('modeles')}>
            <IconeModeles /> Modèles
          </button>
        </div>
        <button
          type="button"
          className="icone"
          onClick={() => setTheme((avant) => (avant === 'clair' ? 'sombre' : 'clair'))}
          title={theme === 'clair' ? 'Thème sombre' : 'Thème clair'}
        >
          {theme === 'clair' ? <IconeLune /> : <IconeSoleil />}
        </button>
      </header>

      <div className="outils" role="toolbar" aria-label={ongletAffiche === PAGE ? 'Balises HTML' : 'Propriétés CSS'}>
        {actions.map((groupe, index) => (
          <div className="outils-groupe" key={`${ongletAffiche === PAGE}-${index}`}>
            {groupe.map((action) => (
              <button
                type="button"
                key={action.id}
                title={`${action.label} : ${action.syntaxe}`}
                aria-label={action.label}
                onClick={() => editeur.current && action.lancer(editeur.current)}
              >
                {action.icone}
              </button>
            ))}
          </div>
        ))}
        <div className="outils-fin">
          <label className="interrupteur" title="Propositions de balises et de propriétés pendant la frappe">
            <input type="checkbox" checked={suggestions} onChange={(event) => setSuggestions(event.target.checked)} /> Suggestions
          </label>
          <span className="discret">Taille du texte</span>
          <button type="button" onClick={() => setTaille((t) => Math.max(12, t - 1))} aria-label="Texte plus petit">
            A−
          </button>
          <button type="button" onClick={() => setTaille((t) => Math.min(22, t + 1))} aria-label="Texte plus grand">
            A+
          </button>
        </div>
      </div>

      {defi && defiCourant ? (
        <div className="defi-bandeau">
          <div className="defi-texte">
            <div className="surtitre">
              Défi {indexDefi + 1} sur {DEFIS.length} · {defiCourant.titre}
            </div>
            <p>{defiCourant.consigne}</p>
            {defi.indice ? <p className="indice">Indice : {defiCourant.indice}</p> : null}
            {defi.verdict ? (
              defi.verdict.ok ? (
                <div className="verdict reussi">
                  <img src="/renards/renard-saut.png" alt="" />
                  <span>Défi réussi : la page correspond.</span>
                  <button type="button" className="primaire" onClick={defiSuivant}>
                    Défi suivant
                  </button>
                </div>
              ) : (
                <div className="verdict rate" role="alert">
                  {defi.verdict.message}
                </div>
              )
            ) : null}
          </div>
          <div className="defi-actions">
            <button type="button" className="primaire" onClick={() => void verifierDefi()} disabled={defi.verification}>
              {defi.verification ? 'Vérification…' : 'Vérifier'}
            </button>
            <button type="button" onClick={() => setDefi({ ...defi, indice: !defi.indice })}>
              {defi.indice ? 'Masquer l’indice' : 'Indice'}
            </button>
            <button type="button" onClick={() => setDefi({ ...defi, fichiers: fichiersDe(defiCourant.depart), verdict: null, cle: nouvelleCle() })}>
              Recommencer
            </button>
            <button type="button" className="discret" onClick={() => setDefi(null)}>
              Quitter le défi
            </button>
          </div>
        </div>
      ) : null}

      <main className="plan">
        {tiroir ? (
          <aside className="tiroir" aria-label={tiroir === 'guide' ? 'Guide' : tiroir === 'defis' ? 'Défis' : 'Modèles'}>
            <div className="tiroir-tete">
              <h2>{tiroir === 'guide' ? 'Guide du HTML et du CSS' : tiroir === 'defis' ? 'Défis' : 'Modèles de pages'}</h2>
              <button type="button" className="icone" onClick={() => setTiroir(null)} aria-label="Fermer">
                <IconeFermer />
              </button>
            </div>
            {tiroir === 'guide' ? <Guide ouverte={lecon} ouvrir={(id) => setLecon((avant) => (avant === id ? null : id))} essayer={essayer} /> : null}
            {tiroir === 'defis' ? (
              <ListeDefis reussis={reussis} enCours={defi?.id ?? null} commencer={commencerDefi} remettre={() => setReussis([])} />
            ) : null}
            {tiroir === 'modeles' ? <Modeles utiliser={(id) => void utiliserModele(id)} /> : null}
          </aside>
        ) : null}

        <section className="volet ecriture">
          <div className="onglets" role="tablist" aria-label="Fichiers de la page">
            {fichiersEditeur.map((fichier) => {
              const gravite = problemesParFichier.get(fichier.id);
              const nouveauFichier = !defi && fichier.id !== PAGE && Boolean(doc.path) && brouillon.enregistre.feuilles[fichier.id] === undefined;
              return (
                <button
                  type="button"
                  role="tab"
                  key={fichier.id}
                  aria-selected={ongletAffiche === fichier.id}
                  className={`onglet ${fichier.langage}${ongletAffiche === fichier.id ? ' actif' : ''}`}
                  onClick={() => setOnglet(fichier.id)}
                  title={nouveauFichier ? `${fichier.id} n’existe pas encore : il sera créé à l’enregistrement.` : undefined}
                >
                  <span className="langage">{fichier.langage.toUpperCase()}</span>
                  {nomFichier(fichier.id)}
                  {nouveauFichier ? <span className="nouveau">nouveau</span> : null}
                  {gravite ? <span className={`marque-probleme ${gravite}`} aria-label={NOMS_GRAVITE[gravite][0]} /> : null}
                  {!defi && modifies.has(fichier.id) ? <span className="pastille" aria-label="non enregistré" /> : null}
                </button>
              );
            })}
            {liens.length === 0 ? (
              <span className="onglets-aide" title="Ajouter dans <head> : <link rel=&quot;stylesheet&quot; href=&quot;style.css&quot;>">
                Pas de feuille de style reliée
              </span>
            ) : null}
          </div>
          {Editor ? (
            <Editor
              ref={editeur}
              projectKey={cleProjet}
              files={fichiersEditeur}
              active={ongletAffiche}
              onChange={changerFichier}
              problems={problemes}
              fontSize={taille}
              theme={theme}
              suggestions={suggestions}
              shortcuts={raccourcis}
            />
          ) : (
            <EditeurEnAttente texte={texteAttente} taille={taille} />
          )}
          {listeProblemes ? (
            <div className="problemes" role="region" aria-label="Problèmes du code">
              <div className="problemes-tete">
                <strong>Problèmes</strong>
                <span className="discret">Cliquer sur un problème pour aller à l’endroit du code.</span>
                <button type="button" className="icone" onClick={() => setListeProblemes(false)} aria-label="Fermer la liste">
                  <IconeFermer />
                </button>
              </div>
              {problemes.length ? (
                <ul>
                  {problemes.map((probleme, index) => (
                    <li key={`${probleme.fichier}-${probleme.debut}-${index}`}>
                      <button type="button" onClick={() => allerAuProbleme(probleme)}>
                        <span className={`gravite ${probleme.gravite}`}>{NOMS_GRAVITE[probleme.gravite][0]}</span>
                        <span className="lieu">
                          {nomFichier(probleme.fichier)}, ligne {ligneDe(textes.get(probleme.fichier) ?? '', probleme.debut)}
                        </span>
                        <span className="message">{probleme.message}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="aucun">Aucun problème repéré dans le code.</p>
              )}
            </div>
          ) : null}
        </section>

        <section className="volet rendu">
          {defiCourant ? (
            <div className="rendu-defi">
              <div className="volet-titre">Page attendue</div>
              <Apercu key={defiCourant.id} page={pageAttendue} className="cible" />
              <div className="volet-titre">Page obtenue</div>
              <Apercu page={pageAffichee} onLink={(href) => void suivreLien(href)} />
            </div>
          ) : (
            <>
              <div className="volet-titre rendu-titre">
                <span>Page</span>
                {titre ? (
                  <span className="titre-onglet" title="Titre de la page (<title>), affiché dans l’onglet du navigateur">
                    {titre}
                  </span>
                ) : null}
                <div className="ecrans" role="group" aria-label="Largeur de l’écran">
                  {ECRANS.map((item) => (
                    <button
                      type="button"
                      key={item.id}
                      className={ecran === item.id ? 'actif' : undefined}
                      onClick={() => setEcran(item.id)}
                      title={item.label}
                      aria-label={item.label}
                      aria-pressed={ecran === item.id}
                    >
                      {item.icone}
                    </button>
                  ))}
                </div>
              </div>
              <Apercu page={pageAffichee} onLink={(href) => void suivreLien(href)} largeur={largeur} />
            </>
          )}
        </section>
      </main>

      <footer className="etat">
        <button type="button" className={`resume-problemes${listeProblemes ? ' actif' : ''}`} onClick={() => setListeProblemes((avant) => !avant)}>
          <IconeProblemes />
          {totalProblemes === 0
            ? 'Aucun problème'
            : (['erreur', 'attention', 'conseil'] as Gravite[])
                .filter((gravite) => nombres[gravite])
                .map((gravite) => `${nombres[gravite]} ${NOMS_GRAVITE[gravite][nombres[gravite] > 1 ? 1 : 0]}`)
                .join(' · ')}
        </button>
        <span>
          {defiCourant
            ? 'Défi en cours : la page est mise de côté'
            : modifie
              ? 'Modifications non enregistrées'
              : doc.path
                ? 'Enregistré'
                : 'Nouvelle page'}
        </span>
      </footer>

      {notice ? (
        <div className={`notice${notice.erreur ? ' erreur' : ''}`} role="status">
          {notice.texte}
        </div>
      ) : null}
    </div>
  );
}

/** Exemple du guide, dans une petite page à part. */
function pageExemple(item: Lecon): string {
  if (item.lectureSeule) return item.html;
  return `<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><style>body { font-family: system-ui, sans-serif; margin: 12px; }</style><style>${item.css ?? ''}</style></head><body>${item.html}</body></html>`;
}

function Guide({ ouverte, ouvrir, essayer }: { ouverte: string | null; ouvrir: (id: string) => void; essayer: (lecon: Lecon) => void }) {
  return (
    <div className="tiroir-corps">
      <p className="discret">Chaque notion avec son exemple. « Essayer » ajoute le HTML à l’endroit du curseur, et les règles CSS à la fin de la feuille de style.</p>
      <details className="aide-memoire">
        <summary>Aide-mémoire</summary>
        <table>
          <tbody>
            {AIDE_MEMOIRE.map((ligne) => (
              <tr key={ligne.syntaxe}>
                <td>
                  <code>{ligne.syntaxe}</code>
                </td>
                <td>{ligne.rendu}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
      {(['HTML', 'CSS'] as const).map((partie) => (
        <div key={partie}>
          <h3 className="partie">{partie === 'HTML' ? 'HTML : la structure' : 'CSS : l’apparence'}</h3>
          {LECONS.filter((item) => item.partie === partie).map((item) => (
            <div className={`lecon${ouverte === item.id ? ' ouverte' : ''}`} key={item.id}>
              <button type="button" className="lecon-titre" onClick={() => ouvrir(item.id)} aria-expanded={ouverte === item.id}>
                {item.titre}
              </button>
              {ouverte === item.id ? (
                <div className="lecon-corps">
                  <p>{item.texte}</p>
                  <pre className="source html">{item.html}</pre>
                  {item.css ? <pre className="source css">{item.css}</pre> : null}
                  <Apercu page={pageExemple(item)} className="mini" delai={0} />
                  {item.lectureSeule ? null : (
                    <button type="button" className="primaire" onClick={() => essayer(item)}>
                      Essayer dans l’éditeur
                    </button>
                  )}
                </div>
              ) : null}
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

function ListeDefis({
  reussis,
  enCours,
  commencer,
  remettre,
}: {
  reussis: string[];
  enCours: string | null;
  commencer: (defi: Defi) => void;
  remettre: () => void;
}) {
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
      <p className="discret">Reproduire la page attendue en écrivant le HTML et le CSS, puis « Vérifier ». La page en cours est mise de côté le temps du défi.</p>
      <ol className="defis">
        {DEFIS.map((item) => (
          <li key={item.id}>
            <button type="button" className={enCours === item.id ? 'actif' : undefined} onClick={() => commencer(item)}>
              <span className={`etat-defi${reussis.includes(item.id) ? ' fait' : ''}`}>{reussis.includes(item.id) ? <IconeCoche /> : null}</span>
              <span>
                <strong>
                  {item.titre} <span className="genre">{Object.keys(item.cible.feuilles).length ? 'CSS' : 'HTML'}</span>
                </strong>
                <small>{item.consigne}</small>
              </span>
            </button>
          </li>
        ))}
      </ol>
      {reussis.length ? (
        <button type="button" className="discret lien" onClick={() => void api.confirm('Effacer la progression des défis ?', 'Effacer').then((ok) => ok && remettre())}>
          Effacer la progression
        </button>
      ) : null}
    </div>
  );
}

function Modeles({ utiliser }: { utiliser: (id: string) => void }) {
  return (
    <div className="tiroir-corps">
      <p className="discret">Un modèle ouvre une nouvelle page et sa feuille de style, prêtes à compléter.</p>
      {MODELES.map((modele) => (
        <div className="modele" key={modele.id}>
          <div>
            <strong>{modele.titre}</strong>
            <p>{modele.description}</p>
          </div>
          <button type="button" className="primaire" onClick={() => utiliser(modele.id)}>
            Utiliser
          </button>
        </div>
      ))}
    </div>
  );
}
