import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Aide } from './Aide';
import { ACTIVITES, type Activite } from './apprendre/activites';
import { BandeauActivite, PanneauApprendre, type ActiviteEnCours, type OngletApprendre } from './apprendre/Apprendre';
import type { Fiche } from './apprendre/tutoriel';
import type { Verdict } from './apprendre/essai';
import type { Reponses } from './apprendre/outils';
import { api, depuisBase64 } from './api';
import { ICONES_NOEUDS, iconeLogiciel } from './composants';
import { COULEURS_CARTES, Plan, imagePlan, type CarteReliee, type Cible, type Mode, type Outil, type Selection } from './conception/Plan';
import { Reglages, ReglagesCable } from './conception/Reglages';
import { Bureau } from './fenetres/Bureau';
import { Echanges, type OngletEchanges } from './fenetres/Echanges';
import { Dialogue, Fenetre, type Cadre } from './fenetres/Fenetre';
import { FenetreModem, FenetreRouteur, TableSat } from './fenetres/Machines';
import {
  IconeAide,
  IconeBloc,
  IconeCable,
  IconeConception,
  IconeDocumentation,
  IconeEnregistrer,
  IconeGuide,
  IconeImage,
  IconeLievre,
  IconeLune,
  IconeNouveau,
  IconeOuvrir,
  IconeRapport,
  IconeSimulation,
  IconeSoleil,
  IconeTexte,
  IconeTortue,
} from './icons';
import { importerFls } from './import/filius';
import { LogicielExplorateur, LogicielEditeur, LogicielImages, LogicielPairAPair, Installation } from './logiciels/Fichiers';
import { LigneDeCommande } from './logiciels/LigneDeCommande';
import { LogicielClientMail, LogicielServeurMail } from './logiciels/Messagerie';
import { Navigateur } from './logiciels/Navigateur';
import { LogicielParefeu } from './logiciels/Parefeu';
import { LogicielClient, LogicielServeurDns, LogicielServeurEcho, LogicielServeurWeb } from './logiciels/Serveurs';
import { CATALOGUE, infos, type PropsLogiciel } from './logiciels/types';
import type { Trame } from './sim/paquets';
import {
  INTERFACES_MAX,
  NOMS_TYPES,
  cableDe,
  carteLibre,
  estPoste,
  estRouteur,
  nomAffiche,
  nomCarte,
  normaliser,
  nouveauNoeud,
  nouvelId,
  projetVide,
  type IdLogiciel,
  type Noeud,
  type Projet,
  type TypeNoeud,
} from './sim/projet';
import { Simulation } from './sim/simulation';
import { version as VERSION } from '../../src-tauri/tauri.conf.json';

type Theme = 'clair' | 'sombre';
type Doc = { path: string | null; name: string };
type TypeFenetre = 'bureau' | 'logiciel' | 'installation' | 'echanges' | 'sat' | 'routeur' | 'modem';
type FenetreOuverte = { id: string; type: TypeFenetre; noeud: string; logiciel?: IdLogiciel; parametre?: string; cadre: Cadre; z: number };

const CLE_BROUILLON = 'terrier.brouillon';
const CLE_THEME = 'terrier.theme';
const CLE_VITESSE = 'terrier.vitesse';
const CLE_ACTIVITES = 'terrier.activites';
const CLE_ACTIVITE = 'terrier.activite';
const CLE_DERNIERE = 'terrier.derniere-activite';
/** Travail gardé de chaque activité commencée : son réseau et les réponses écrites (une clé par activité). */
const cleTravail = (id: string) => `terrier.travail.${id}`;
type Travail = { projet: unknown; reponses?: Reponses };

const COMPOSANTS: TypeNoeud[] = ['ordinateur', 'portable', 'switch', 'domestique', 'routeur', 'modem'];
const COULEURS = ['#fef3c7', '#dbeafe', '#dcfce7', '#fce7f3', '#ede9fe', '#ffedd5', '#e5e7eb', '#14110e', '#c2410c'];
const SELECTION_VIDE: Selection = { noeuds: [], cable: null, annotation: null };

const LOGICIELS: Record<IdLogiciel, (props: PropsLogiciel) => React.ReactElement> = {
  terminal: LigneDeCommande,
  navigateur: Navigateur,
  serveurWeb: LogicielServeurWeb,
  clientMail: LogicielClientMail,
  serveurMail: LogicielServeurMail,
  serveurDns: LogicielServeurDns,
  serveurEcho: LogicielServeurEcho,
  client: LogicielClient,
  parefeu: LogicielParefeu,
  explorateur: LogicielExplorateur,
  editeur: LogicielEditeur,
  images: LogicielImages,
  pairAPair: LogicielPairAPair,
};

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

function oublier(cle: string) {
  try {
    localStorage.removeItem(cle);
  } catch {
    // Stockage indisponible : rien n'était gardé.
  }
}

const activiteNeuve = (id: string, reponses: Reponses = {}): ActiviteEnCours => ({ id, reponses, verdict: null, verification: false, indice: false, replie: false });

/** Curseur de vitesse (1 à 100 %, comme Filius) → millisecondes simulées par milliseconde réelle. */
const facteurVitesse = (v: number) => 10 ** ((v - 100) / 49.5);

const nomProjet = (nom: string) => nom.replace(/\.(fls|terrier)$/i, '') + '.terrier';

const echapper = (t: string) => t.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

export function App() {
  const depart = useMemo(() => {
    const stocke = lire<{ doc?: Doc; projet?: unknown; modifie?: boolean } | null>(CLE_BROUILLON, null);
    try {
      if (stocke?.projet) return { doc: stocke.doc ?? { path: null, name: 'sans titre.terrier' }, projet: normaliser(stocke.projet), modifie: Boolean(stocke.modifie) };
    } catch {
      // Brouillon illisible : projet vide.
    }
    return { doc: { path: null, name: 'sans titre.terrier' }, projet: projetVide(), modifie: false };
  }, []);
  const [projet, setProjet] = useState<Projet>(depart.projet);
  const [doc, setDoc] = useState<Doc>(depart.doc);
  const [modifie, setModifie] = useState(depart.modifie);
  const [version, setVersion] = useState(0);
  const [mode, setMode] = useState<Mode>('conception');
  const [outil, setOutil] = useState<Outil>(null);
  const [couleur, setCouleur] = useState(COULEURS[1]);
  const [selection, setSelection] = useState<Selection>(SELECTION_VIDE);
  const [sim, setSim] = useState<Simulation | null>(null);
  const [vitesse, setVitesse] = useState(() => Math.min(100, Math.max(1, Number(lire(CLE_VITESSE, 85)) || 85)));
  const [theme, setTheme] = useState<Theme>(() => (lire<string>(CLE_THEME, 'clair') === 'sombre' ? 'sombre' : 'clair'));
  const [fenetres, setFenetres] = useState<FenetreOuverte[]>([]);
  const [ongletsEchanges, setOngletsEchanges] = useState<OngletEchanges[]>([]);
  const [ongletEchanges, setOngletEchanges] = useState(0);
  const [menu, setMenu] = useState<{ x: number; y: number; cible: Cible } | null>(null);
  const [routeurEnAttente, setRouteurEnAttente] = useState<{ x: number; y: number; interfaces: number } | null>(null);
  const [aide, setAide] = useState(false);
  const [notice, setNotice] = useState<{ texte: string; erreur: boolean } | null>(null);
  const [glisse, setGlisse] = useState<{ type: TypeNoeud; x: number; y: number } | null>(null);
  const [carteOuverte, setCarteOuverte] = useState<string | null>(null);
  const [apprendre, setApprendre] = useState<OngletApprendre | null>(null);
  const [notion, setNotion] = useState<string | null>(null);
  const [reussies, setReussies] = useState<string[]>(() => lire<string[]>(CLE_ACTIVITES, []));
  // Activité en cours : gardée d'un lancement à l'autre, avec son réseau (le brouillon).
  const [activite, setActivite] = useState<ActiviteEnCours | null>(() => {
    const id = lire<string | null>(CLE_ACTIVITE, null);
    return id && ACTIVITES.some((a) => a.id === id) ? activiteNeuve(id, lire<Travail | null>(cleTravail(id), null)?.reponses) : null;
  });
  const [derniere, setDerniere] = useState<string | null>(() => lire<string | null>(CLE_DERNIERE, null));
  const [entamees, setEntamees] = useState<string[]>(() => ACTIVITES.map((a) => a.id).filter((id) => lire<Travail | null>(cleTravail(id), null) !== null));
  const espace = useRef<HTMLDivElement>(null);
  const depot = useRef<((type: TypeNoeud, point: { x: number; y: number } | null) => boolean) | null>(null);
  const zMax = useRef(10);
  const questionsRef = useRef(false);
  questionsRef.current = Boolean(ACTIVITES.find((a) => a.id === activite?.id)?.questions);
  const projetRef = useRef(projet);
  projetRef.current = projet;

  const afficher = useCallback((texte: string, erreur = false) => setNotice({ texte, erreur }), []);
  useEffect(() => {
    if (!notice) return;
    const minuterie = setTimeout(() => setNotice(null), notice.erreur ? 7000 : 4000);
    return () => clearTimeout(minuterie);
  }, [notice]);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    ecrire(CLE_THEME, theme);
  }, [theme]);

  useEffect(() => {
    api.setState(`${doc.name}${modifie ? ' •' : ''} — Terrier`, modifie);
  }, [doc.name, modifie]);

  useEffect(() => ecrire(CLE_ACTIVITES, reussies), [reussies]);
  useEffect(() => {
    ecrire(CLE_ACTIVITE, activite?.id ?? null);
    if (activite) {
      setDerniere(activite.id);
      ecrire(CLE_DERNIERE, activite.id);
    }
  }, [activite?.id]);

  /** Garde le réseau et les réponses de l'activité en cours, dès que l'élève a changé quelque chose. */
  const garderTravail = useCallback(() => {
    if (!activite) return;
    const { id, reponses } = activite;
    if (!modifie && !entamees.includes(id) && !Object.values(reponses).some((r) => r.trim())) return;
    ecrire(cleTravail(id), { projet: projetRef.current, reponses } satisfies Travail);
    setEntamees((liste) => (liste.includes(id) ? liste : [...liste, id]));
  }, [activite, modifie, entamees]);

  // Brouillon gardé dans l'application, un instant après chaque modification.
  useEffect(() => {
    const minuterie = setTimeout(() => {
      ecrire(CLE_BROUILLON, { doc, projet, modifie });
      garderTravail();
    }, 600);
    return () => clearTimeout(minuterie);
  }, [doc, projet, modifie, version, garderTravail]);

  /** Modification du projet (mode conception ou documentation, logiciels pendant la simulation). */
  const modifier = useCallback((fn: (p: Projet) => void) => {
    fn(projetRef.current);
    setVersion((v) => v + 1);
    setModifie(true);
  }, []);
  const persister = useCallback(() => {
    setVersion((v) => v + 1);
    setModifie(true);
  }, []);

  // --- Simulation ---------------------------------------------------------------------------------------------

  useEffect(() => {
    if (!sim) return;
    let image = 0;
    const arret = sim.abonner(() => {
      if (image) return;
      image = requestAnimationFrame(() => {
        image = 0;
        setVersion((v) => v + 1);
      });
    });
    const arretMessages = sim.surMessage((m) => afficher(m));
    const arretModem = api.modem.ecouterEvenements(
      (id, trame) => {
        try {
          sim.modems.get(id)?.arrivee(JSON.parse(trame) as Trame);
        } catch {
          // Trame illisible : ignorée.
        }
      },
      (id, etat, message) => {
        const modem = sim.modems.get(id);
        if (!modem) return;
        modem.etat = etat;
        modem.message = message;
        if (etat === 'deconnecte') modem.liaison = null;
        sim.notifier();
      },
    );
    return () => {
      arret();
      arretMessages();
      arretModem();
      cancelAnimationFrame(image);
    };
  }, [sim, afficher]);

  useEffect(() => {
    if (sim) sim.horloge.vitesse = facteurVitesse(vitesse);
    ecrire(CLE_VITESSE, vitesse);
  }, [sim, vitesse]);

  const changerMode = useCallback(
    (nouveau: Mode) => {
      if (nouveau === mode) return;
      setMenu(null);
      setOutil(null);
      if (nouveau === 'simulation') {
        const s = new Simulation(projetRef.current);
        s.horloge.vitesse = facteurVitesse(vitesse);
        s.demarrer();
        setSim(s);
        setSelection(SELECTION_VIDE);
      } else if (sim) {
        for (const m of sim.modems.values()) if (m.liaison) void api.modem.fermer(m.id);
        sim.arreter();
        setSim(null);
        setFenetres([]);
        setOngletsEchanges([]);
      }
      setMode(nouveau);
    },
    [mode, sim, vitesse],
  );

  // --- Fenêtres -----------------------------------------------------------------------------------------------

  const ouvrirFenetre = useCallback((f: Omit<FenetreOuverte, 'id' | 'z' | 'cadre'> & { taille?: [number, number] }) => {
    zMax.current += 1;
    const z = zMax.current;
    setFenetres((liste) => {
      const existante = liste.find((x) => x.type === f.type && x.noeud === f.noeud && x.logiciel === f.logiciel && (f.type !== 'logiciel' || x.parametre === f.parametre || !f.parametre));
      if (existante) return liste.map((x) => (x === existante ? { ...x, z, parametre: f.parametre ?? x.parametre } : x));
      const rect = espace.current?.getBoundingClientRect();
      const [l, h] = f.taille ?? [620, 440];
      const decalage = (liste.length % 8) * 28;
      const largeur = Math.min(l, (rect?.width ?? 1200) - 40);
      const hauteur = Math.min(h, (rect?.height ?? 800) - 40);
      const centre = ((rect?.width ?? 1200) - largeur) / 2 - 120 + decalage;
      // Activité avec des questions : la fenêtre laisse libre, si possible, la colonne des réponses (à droite).
      const x = questionsRef.current ? Math.min(centre, (rect?.width ?? 1200) - largeur - 550) : centre;
      const cadre = { x: Math.max(10, x), y: Math.max(10, 30 + decalage), l: largeur, h: hauteur };
      return [...liste, { id: nouvelId('f'), type: f.type, noeud: f.noeud, logiciel: f.logiciel, parametre: f.parametre, cadre, z }];
    });
  }, []);

  const fermerFenetre = (id: string) => setFenetres((liste) => liste.filter((f) => f.id !== id));
  const premierPlan = (id: string) => {
    zMax.current += 1;
    const z = zMax.current;
    setFenetres((liste) => liste.map((f) => (f.id === id ? { ...f, z } : f)));
  };

  const ouvrirEchanges = useCallback(
    (noeud: string, carte: string) => {
      setOngletsEchanges((liste) => {
        const i = liste.findIndex((o) => o.noeud === noeud && o.carte === carte);
        if (i >= 0) {
          setOngletEchanges(i);
          return liste;
        }
        setOngletEchanges(liste.length);
        return [...liste, { noeud, carte }];
      });
      ouvrirFenetre({ type: 'echanges', noeud: 'echanges', taille: [900, 560] });
    },
    [ouvrirFenetre],
  );

  const ouvrirMachine = useCallback(
    (noeud: Noeud) => {
      if (estPoste(noeud.type)) ouvrirFenetre({ type: 'bureau', noeud: noeud.id, taille: [640, 430] });
      else if (noeud.type === 'switch') ouvrirFenetre({ type: 'sat', noeud: noeud.id, taille: [520, 380] });
      else if (estRouteur(noeud.type)) ouvrirFenetre({ type: 'routeur', noeud: noeud.id, taille: [700, 460] });
      else ouvrirFenetre({ type: 'modem', noeud: noeud.id, taille: [520, 320] });
    },
    [ouvrirFenetre],
  );

  // --- Fichiers -----------------------------------------------------------------------------------------------

  const charger = useCallback(
    (nouveau: Projet, nouveauDoc: Doc, modif = false) => {
      if (sim) {
        sim.arreter();
        setSim(null);
      }
      setMode('conception');
      setFenetres([]);
      setOngletsEchanges([]);
      setSelection(SELECTION_VIDE);
      setProjet(nouveau);
      setDoc(nouveauDoc);
      setModifie(modif);
      setVersion((v) => v + 1);
      setActivite(null);
    },
    [sim],
  );

  const confirmerAbandon = useCallback(async () => !modifie || api.confirm('Les dernières modifications ne sont pas enregistrées. Continuer quand même ?', 'Continuer'), [modifie]);

  const ouvrirFichier = useCallback(
    (fichier: Awaited<ReturnType<typeof api.ouvrir>>) => {
      if (!fichier) return;
      try {
        if (fichier.kind === 'fls') {
          const resultat = importerFls(depuisBase64(fichier.base64 ?? ''));
          charger(resultat.projet, { path: null, name: nomProjet(fichier.name) }, true);
          const reste = resultat.avertissements.length ? ` ${resultat.avertissements.length} élément(s) non repris : ${resultat.avertissements.slice(0, 3).join(' ')}` : '';
          afficher(`Projet Filius importé (version ${resultat.version}). L’enregistrer au format .terrier.${reste}`, resultat.avertissements.length > 0);
        } else {
          charger(normaliser(JSON.parse(fichier.text ?? '')), { path: fichier.path, name: fichier.name });
        }
      } catch (erreur) {
        afficher((erreur as Error).message || 'Fichier illisible.', true);
      }
    },
    [charger, afficher],
  );

  useEffect(() => {
    void api.initial().then((f) => f && ouvrirFichier(f));
    return api.onIncomingFile(
      (f) => void confirmerAbandon().then((ok) => ok && ouvrirFichier(f)),
      (m) => afficher(m, true),
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const nouveau = async () => {
    if (!(await confirmerAbandon())) return;
    charger(projetVide(), { path: null, name: 'sans titre.terrier' });
  };

  const ouvrir = async () => {
    if (!(await confirmerAbandon())) return;
    try {
      ouvrirFichier(await api.ouvrir());
    } catch (erreur) {
      afficher(String(erreur), true);
    }
  };

  const enregistrer = async (sous = false) => {
    try {
      const resultat = await api.enregistrer(sous ? null : doc.path, doc.name, JSON.stringify(projetRef.current));
      if (!resultat) return;
      setDoc({ path: resultat.path || null, name: resultat.name });
      setModifie(false);
      afficher(`Projet enregistré : ${resultat.name}`);
    } catch (erreur) {
      afficher(String(erreur), true);
    }
  };

  const exporterImage = async () => {
    const blob = await imagePlan(projetRef.current, theme === 'sombre');
    await api.exporter(doc.name.replace(/\.terrier$/, '.png'), new Uint8Array(await blob.arrayBuffer()), 'Image PNG', ['png']);
  };

  /** Rapport : le plan et la configuration de chaque machine, dans une page à imprimer ou garder. */
  const exporterRapport = async () => {
    const p = projetRef.current;
    const blob = await imagePlan(p, false);
    const image = await new Promise<string>((resolve) => {
      const lecteur = new FileReader();
      lecteur.onload = () => resolve(String(lecteur.result));
      lecteur.readAsDataURL(blob);
    });
    const machines = p.noeuds
      .map((n) => {
        const cartes = n.type === 'switch' ? '' : n.cartes.map((c, i) => `<tr><td>${n.cartes.length > 1 ? `Carte ${i + 1}` : 'Carte réseau'}</td><td>${echapper(n.dhcp && i === 0 && !estRouteur(n.type) ? 'DHCP' : `${c.ip} / ${c.masque}`)}</td><td>${c.mac}</td></tr>`).join('');
        const logiciels = CATALOGUE.filter((l) => n.logiciels[l.id]).map((l) => l.nom).join(', ');
        return `<section><h2>${echapper(n.nom)} <small>${NOMS_TYPES[n.type]}</small></h2><table>${cartes}${n.passerelle ? `<tr><td>Passerelle</td><td colspan="2">${n.passerelle}</td></tr>` : ''}${n.dns ? `<tr><td>Serveur DNS</td><td colspan="2">${n.dns}</td></tr>` : ''}${n.serveurDhcp?.actif ? `<tr><td>Serveur DHCP</td><td colspan="2">${n.serveurDhcp.debut} à ${n.serveurDhcp.fin}</td></tr>` : ''}${n.routage.routes.map((r) => `<tr><td>Route</td><td colspan="2">${r.destination} / ${r.masque} → ${r.passerelle} (${r.interface})</td></tr>`).join('')}${logiciels ? `<tr><td>Logiciels</td><td colspan="2">${logiciels}</td></tr>` : ''}</table></section>`;
      })
      .join('');
    const notes = p.annotations.filter((a) => a.texte.trim()).map((a) => `<li>${echapper(a.texte)}</li>`).join('');
    const html = `<!doctype html><html lang="fr"><meta charset="utf-8"><title>Rapport — ${echapper(doc.name)}</title><style>body{font-family:system-ui,sans-serif;color:#14110e;max-width:960px;margin:24px auto;padding:0 16px}h1{color:#c2410c}img{max-width:100%;border:1px solid #ddd;border-radius:8px}section{break-inside:avoid;margin:18px 0}h2{font-size:16px;margin:0 0 6px}h2 small{color:#5c564e;font-weight:400}table{border-collapse:collapse;font-size:13px}td{border:1px solid #e5e0d8;padding:4px 8px}</style><h1>${echapper(doc.name.replace(/\.terrier$/, ''))}</h1><p>Rapport de Terrier, ${new Date().toLocaleString('fr-FR')}.</p><img src="${image}" alt="Plan du réseau">${notes ? `<h2>Notes</h2><ul>${notes}</ul>` : ''}${machines}</html>`;
    await api.exporter(doc.name.replace(/\.terrier$/, '-rapport.html'), new TextEncoder().encode(html), 'Page web', ['html']);
  };

  // --- Activités ---------------------------------------------------------------------------------------------

  const activiteCourante = activite ? ACTIVITES.find((a) => a.id === activite.id) ?? null : null;

  /** Ouvre une activité : son réseau de départ, ou le travail déjà commencé. */
  const commencerActivite = async (a: Activite) => {
    // Le travail de l'activité quittée est gardé : rien à confirmer.
    if (activite) garderTravail();
    else if (!(await confirmerAbandon())) return;
    const travail = lire<Travail | null>(cleTravail(a.id), null);
    let projetActivite: Projet | null = null;
    try {
      if (travail?.projet) projetActivite = normaliser(travail.projet);
    } catch {
      // Travail illisible : réseau de départ.
    }
    charger(projetActivite ?? a.depart(), { path: null, name: `${a.titre}.terrier` });
    setActivite(activiteNeuve(a.id, (projetActivite && travail?.reponses) || {}));
    setApprendre(null);
    if (projetActivite) afficher('Activité reprise là où elle en était. « Recommencer » remet le réseau de départ.');
  };

  // Panneau Apprendre ouvert (largeurs de styles.css, .tiroir-apprendre) : le plan cadre le réseau à côté de lui.
  const apprendreRef = useRef(apprendre);
  apprendreRef.current = apprendre;
  const margeGauche = useCallback((largeur: number) => {
    const onglet = apprendreRef.current;
    if (!onglet) return 0;
    return onglet === 'tutoriel' ? Math.min(520, largeur * 0.56) : Math.min(440, largeur * 0.48);
  }, []);

  /** Réseau d'exemple d'une fiche du tutoriel : le panneau reste ouvert, pour suivre les étapes de l'essai. */
  const ouvrirExemple = async (f: Fiche) => {
    if (!f.exemple) return;
    if (activite) garderTravail();
    else if (!(await confirmerAbandon())) return;
    charger(f.exemple(), { path: null, name: `Exemple — ${f.nom}.terrier` });
    afficher(`Réseau d’exemple « ${f.nom} » ouvert : suivre les étapes de l’essai.`);
  };

  const verifierActivite = async () => {
    const a = activiteCourante;
    if (!a) return;
    setActivite((e) => e && { ...e, verification: true, verdict: null });
    let verdict: Verdict;
    try {
      verdict = await a.verifier(projetRef.current, activite?.reponses ?? {});
    } catch (erreur) {
      verdict = { ok: false, message: `La vérification n'a pas abouti : ${(erreur as Error).message}` };
    }
    setActivite((e) => (e && e.id === a.id ? { ...e, verification: false, verdict } : e));
    if (verdict.ok) setReussies((liste) => (liste.includes(a.id) ? liste : [...liste, a.id]));
  };

  const recommencerActivite = async () => {
    const a = activiteCourante;
    if (!a || !(await api.confirm('Remettre le réseau de départ de l’activité ? Les modifications seront perdues.', 'Recommencer'))) return;
    charger(a.depart(), { path: null, name: `${a.titre}.terrier` });
    setActivite(activiteNeuve(a.id));
    oublier(cleTravail(a.id));
    setEntamees((liste) => liste.filter((id) => id !== a.id));
  };

  const effacerProgression = async () => {
    if (!(await api.confirm('Effacer la progression des activités, et le travail gardé de chacune ?', 'Effacer'))) return;
    for (const a of ACTIVITES) if (a.id !== activite?.id) oublier(cleTravail(a.id));
    setReussies([]);
    setEntamees((liste) => liste.filter((id) => id === activite?.id));
    setDerniere(activite?.id ?? null);
    ecrire(CLE_DERNIERE, activite?.id ?? null);
  };

  const indexActivite = activiteCourante ? ACTIVITES.indexOf(activiteCourante) : -1;
  const activiteSuivante = indexActivite >= 0 ? ACTIVITES[indexActivite + 1] ?? null : null;

  // --- Conception ---------------------------------------------------------------------------------------------

  const poser = (type: TypeNoeud, x: number, y: number, interfaces = 2) => {
    let id = '';
    modifier((p) => {
      const n = nouveauNoeud(p, type, x, y, interfaces);
      id = n.id;
      p.noeuds.push(n);
    });
    setSelection({ noeuds: [id], cable: null, annotation: null });
  };

  const deposer = (type: TypeNoeud, x: number, y: number) => {
    if (mode !== 'conception') return;
    if (type === 'routeur') setRouteurEnAttente({ x, y, interfaces: 2 });
    else poser(type, x, y);
  };

  /** Composant pris dans la palette : suivi du pointeur jusqu'au plan ; un simple clic le pose au centre de la vue. */
  const prendreComposant = (event: React.PointerEvent, type: TypeNoeud) => {
    if (event.button !== 0) return;
    event.preventDefault();
    setOutil(null);
    const depart = { x: event.clientX, y: event.clientY };
    let bouge = false;
    const suivre = (e: PointerEvent) => {
      if (!bouge && Math.hypot(e.clientX - depart.x, e.clientY - depart.y) < 5) return;
      bouge = true;
      setGlisse({ type, x: e.clientX, y: e.clientY });
    };
    const arreter = () => {
      window.removeEventListener('pointermove', suivre);
      window.removeEventListener('pointerup', lacher);
      window.removeEventListener('pointercancel', arreter);
      setGlisse(null);
    };
    const lacher = (e: PointerEvent) => {
      arreter();
      depot.current?.(type, bouge ? { x: e.clientX, y: e.clientY } : null);
    };
    window.addEventListener('pointermove', suivre);
    window.addEventListener('pointerup', lacher);
    window.addEventListener('pointercancel', arreter);
  };

  const cabler = (a: string, b: string) => {
    const p = projetRef.current;
    const na = p.noeuds.find((n) => n.id === a);
    const nb = p.noeuds.find((n) => n.id === b);
    if (!na || !nb) return;
    const libre = (n: Noeud) => {
      const copie = { ...n, cartes: [...n.cartes] };
      return carteLibre(p, copie) ? null : n;
    };
    const plein = libre(na) ?? libre(nb);
    if (plein) {
      afficher(
        plein.type === 'routeur'
          ? `${plein.nom} n'a plus d'interface libre : en ajouter une (« Gérer les connexions »).`
          : plein.type === 'switch'
            ? `${plein.nom} n'a plus de port libre (24 au plus).`
            : `${plein.nom} n'a qu'une carte réseau, déjà reliée.`,
        true,
      );
      return;
    }
    const branchements: string[] = [];
    modifier((pr) => {
      const x = pr.noeuds.find((n) => n.id === a)!;
      const y = pr.noeuds.find((n) => n.id === b)!;
      const ca = carteLibre(pr, x, y)!;
      const cb = carteLibre(pr, y, x, ca)!;
      pr.cables.push({ id: nouvelId('k'), a: { noeud: x.id, carte: ca.id }, b: { noeud: y.id, carte: cb.id } });
      if (x.sansFil && estPoste(x.type)) x.sansFil = false;
      if (y.sansFil && estPoste(y.type)) y.sansFil = false;
      for (const [n, c] of [[x, ca], [y, cb]] as const) {
        if (n.type === 'domestique') branchements.push(`côté ${nomCarte(n, n.cartes.indexOf(c))} de ${n.nom}`);
      }
    });
    // Le côté d'un routeur domestique compte (NAT, DHCP) : on dit lequel a été pris, et où le changer.
    if (branchements.length) afficher(`Câble branché ${branchements.join(' et ')}. Pour changer, cliquer sur le câble.`);
  };

  const supprimerSelection = useCallback(() => {
    const s = selection;
    if (!s.noeuds.length && !s.cable && !s.annotation) return;
    modifier((p) => {
      if (s.noeuds.length) {
        p.noeuds = p.noeuds.filter((n) => !s.noeuds.includes(n.id));
        p.cables = p.cables.filter((c) => !s.noeuds.includes(c.a.noeud) && !s.noeuds.includes(c.b.noeud));
      }
      if (s.cable) p.cables = p.cables.filter((c) => c.id !== s.cable);
      if (s.annotation) p.annotations = p.annotations.filter((a) => a.id !== s.annotation);
    });
    setSelection(SELECTION_VIDE);
  }, [selection, modifier]);

  const supprimerCables = (id: string) =>
    modifier((p) => {
      p.cables = p.cables.filter((c) => c.a.noeud !== id && c.b.noeud !== id);
    });

  // --- Raccourcis clavier -------------------------------------------------------------------------------------

  useEffect(() => {
    const touche = (e: KeyboardEvent) => {
      const cible = e.target as HTMLElement;
      const saisie = cible.closest('input, textarea, select, [contenteditable="true"]');
      const commande = e.ctrlKey || e.metaKey;
      if (commande && e.key.toLowerCase() === 's') {
        e.preventDefault();
        void enregistrer(e.shiftKey);
      } else if (commande && e.key.toLowerCase() === 'o') {
        e.preventDefault();
        void ouvrir();
      } else if (commande && e.key.toLowerCase() === 'n') {
        e.preventDefault();
        void nouveau();
      } else if (commande && e.key.toLowerCase() === 'd') {
        e.preventDefault();
        changerMode('conception');
      } else if (commande && e.key.toLowerCase() === 'r') {
        e.preventDefault();
        changerMode('simulation');
      } else if (!saisie && (e.key === 'Delete' || e.key === 'Backspace') && mode !== 'simulation') {
        e.preventDefault();
        supprimerSelection();
      } else if (e.key === 'Escape') {
        setMenu(null);
        setOutil(null);
      }
    };
    window.addEventListener('keydown', touche);
    return () => window.removeEventListener('keydown', touche);
  });

  // --- Menu contextuel ----------------------------------------------------------------------------------------

  const elementsMenu = (cible: Cible): Array<{ texte: string; action: () => void } | 'separation'> => {
    if (cible.type === 'cable' && mode === 'conception') {
      return [
        { texte: 'Réglages du câble (branchement, débit, pertes)', action: () => setSelection({ noeuds: [], cable: cible.id, annotation: null }) },
        'separation',
        { texte: 'Supprimer le câble', action: () => modifier((p) => void (p.cables = p.cables.filter((c) => c.id !== cible.id))) },
      ];
    }
    if (cible.type === 'cable' && mode === 'simulation' && sim) {
      const coupe = sim.coupes.has(cible.id);
      return [{ texte: coupe ? 'Rebrancher le câble' : 'Couper le câble (panne)', action: () => sim.couper(cible.id, !coupe) }];
    }
    if (cible.type === 'annotation') {
      const a = projet.annotations.find((x) => x.id === cible.id);
      if (!a) return [];
      const elements: Array<{ texte: string; action: () => void } | 'separation'> = [
        { texte: 'Appliquer la couleur choisie', action: () => modifier(() => void (a.couleur = couleur)) },
      ];
      if (a.type === 'texte') {
        elements.push(
          { texte: a.gras ? 'Texte normal' : 'Texte en gras', action: () => modifier(() => void (a.gras = !a.gras)) },
          { texte: 'Texte plus grand', action: () => modifier(() => void (a.taille = Math.min(48, a.taille + 2))) },
          { texte: 'Texte plus petit', action: () => modifier(() => void (a.taille = Math.max(9, a.taille - 2))) },
        );
      }
      elements.push(
        { texte: 'Mettre au premier plan', action: () => modifier((p) => void (p.annotations = [...p.annotations.filter((x) => x !== a), a])) },
        { texte: 'Mettre à l’arrière-plan', action: () => modifier((p) => void (p.annotations = [a, ...p.annotations.filter((x) => x !== a)])) },
        'separation',
        { texte: 'Supprimer', action: () => modifier((p) => void (p.annotations = p.annotations.filter((x) => x.id !== a.id))) },
      );
      return elements;
    }
    if (cible.type !== 'noeud') return [];
    const n = projet.noeuds.find((x) => x.id === cible.id);
    if (!n) return [];
    if (mode === 'conception') {
      const aDesCables = projet.cables.some((c) => c.a.noeud === n.id || c.b.noeud === n.id);
      return [
        { texte: 'Configurer', action: () => setSelection({ noeuds: [n.id], cable: null, annotation: null }) },
        ...(aDesCables ? [{ texte: n.cartes.length > 1 ? 'Supprimer tous les câbles' : 'Supprimer le câble', action: () => supprimerCables(n.id) }] : []),
        'separation' as const,
        { texte: selection.noeuds.length > 1 && selection.noeuds.includes(n.id) ? `Supprimer les ${selection.noeuds.length} machines` : 'Supprimer', action: supprimerSelection },
      ];
    }
    if (mode !== 'simulation' || !sim) return [];
    const elements: Array<{ texte: string; action: () => void } | 'separation'> = [];
    if (estPoste(n.type)) elements.push({ texte: 'Afficher le bureau', action: () => ouvrirMachine(n) });
    if (estRouteur(n.type)) elements.push({ texte: 'Ouvrir le routeur', action: () => ouvrirMachine(n) });
    if (n.type === 'switch') elements.push({ texte: 'Table SAT', action: () => ouvrirMachine(n) });
    if (n.type === 'modem') elements.push({ texte: 'Connexion du modem', action: () => ouvrirMachine(n) });
    const hote = sim.hotes.get(n.id);
    if (hote) {
      elements.push('separation');
      hote.interfaces.forEach((c, i) => {
        const nomCarte = n.type === 'domestique' ? (i === 0 ? ' WAN' : ' LAN') : '';
        elements.push({ texte: `Afficher les échanges de données (${c.ip}${nomCarte})`, action: () => ouvrirEchanges(n.id, c.id) });
      });
    }
    if (n.type !== 'modem') {
      const eteint = sim.eteints.has(n.id);
      elements.push('separation', { texte: eteint ? 'Rallumer' : 'Éteindre (panne)', action: () => sim.eteindre(n.id, !eteint) });
    }
    return elements;
  };

  // --- Rendu --------------------------------------------------------------------------------------------------

  const noeudChoisi = mode === 'conception' && selection.noeuds.length === 1 ? projet.noeuds.find((n) => n.id === selection.noeuds[0]) : undefined;
  const cableChoisi = mode === 'conception' && !noeudChoisi && selection.cable ? projet.cables.find((c) => c.id === selection.cable) : undefined;
  // Panneau de réglages ouvert : le bandeau de l'activité se replie pour laisser le plan visible, et se rouvre
  // quand le panneau se ferme (s'il n'avait pas été replié à la main).
  const reglagesOuverts = Boolean(noeudChoisi || cableChoisi);
  const replieAuto = useRef(false);
  useEffect(() => {
    if (reglagesOuverts) {
      setActivite((e) => {
        if (!e || e.replie) return e;
        replieAuto.current = true;
        return { ...e, replie: true };
      });
    } else if (replieAuto.current) {
      replieAuto.current = false;
      setActivite((e) => e && { ...e, replie: false });
    }
  }, [reglagesOuverts]);
  // Câble de la carte réseau dont l'onglet est ouvert dans les réglages du routeur.
  const cableSurbrillance = noeudChoisi && carteOuverte ? (cableDe(projet, noeudChoisi.id, carteOuverte)?.id ?? null) : null;
  // Routeur sélectionné : chaque carte reliée a sa couleur et son numéro sur le plan.
  const cartesReliees: CarteReliee[] =
    noeudChoisi && estRouteur(noeudChoisi.type)
      ? noeudChoisi.cartes.flatMap((carte, i) => {
          const cable = cableDe(projet, noeudChoisi.id, carte.id);
          if (!cable) return [];
          const autre = projet.noeuds.find((n) => n.id === (cable.a.noeud === noeudChoisi.id ? cable.b.noeud : cable.a.noeud));
          const nom = noeudChoisi.type === 'domestique' ? (i === 0 ? 'Internet (WAN)' : 'Réseau local (LAN)') : `Carte réseau ${i + 1}`;
          return [{
            cable: cable.id,
            routeur: noeudChoisi.id,
            etiquette: noeudChoisi.type === 'domestique' ? (i === 0 ? 'WAN' : 'LAN') : String(i + 1),
            couleur: COULEURS_CARTES[i % COULEURS_CARTES.length],
            titre: `${nom} (${carte.ip}) → ${autre ? nomAffiche(autre) : '?'}`,
          }];
        })
      : [];

  const contenuFenetre = (f: FenetreOuverte) => {
    if (!sim) return null;
    if (f.type === 'echanges') {
      return (
        <Echanges
          sim={sim}
          onglets={ongletsEchanges}
          actif={ongletEchanges}
          onActif={setOngletEchanges}
          onFermerOnglet={(i) => {
            const reste = ongletsEchanges.filter((_, j) => j !== i);
            setOngletsEchanges(reste);
            setOngletEchanges(Math.max(0, Math.min(ongletEchanges, reste.length - 1)));
            if (!reste.length) fermerFenetre(f.id);
          }}
        />
      );
    }
    const noeud = projet.noeuds.find((n) => n.id === f.noeud);
    if (!noeud) return null;
    if (f.type === 'sat') return <TableSat sim={sim} noeud={noeud} />;
    if (f.type === 'modem') {
      const modem = sim.modems.get(noeud.id);
      return modem ? <FenetreModem sim={sim} noeud={noeud} modem={modem} /> : null;
    }
    const hote = sim.hotes.get(noeud.id);
    if (!hote) return null;
    const props: PropsLogiciel = {
      noeud,
      hote,
      sim,
      persister,
      notice: afficher,
      ouvrir: (id, parametre) => {
        if (!noeud.logiciels[id]) {
          afficher(`${infos(id).nom} n'est pas installé sur ${noeud.nom} (« Installation de logiciels »).`, true);
          return;
        }
        ouvrirFenetre({ type: 'logiciel', noeud: noeud.id, logiciel: id, parametre, taille: infos(id).taille });
      },
      fermer: () => fermerFenetre(f.id),
      parametre: f.parametre,
    };
    if (f.type === 'bureau') {
      return (
        <Bureau
          noeud={noeud}
          hote={hote}
          ouvrir={(id) => (id === 'installation' ? ouvrirFenetre({ type: 'installation', noeud: noeud.id, taille: [600, 440] }) : props.ouvrir(id))}
        />
      );
    }
    if (f.type === 'installation') return <Installation {...props} />;
    if (f.type === 'routeur') return <FenetreRouteur {...props} />;
    if (f.type === 'logiciel' && f.logiciel) {
      const Composant = LOGICIELS[f.logiciel];
      return <Composant key={f.parametre ?? ''} {...props} />;
    }
    return null;
  };

  const titreFenetre = (f: FenetreOuverte): { titre: string; icone?: string } => {
    const n = projet.noeuds.find((x) => x.id === f.noeud);
    const nom = n ? nomAffiche(n, sim?.ipAffichee(n)) : '';
    switch (f.type) {
      case 'echanges':
        return { titre: 'Échanges de données', icone: iconeLogiciel('echanges') };
      case 'bureau':
        return { titre: `Bureau — ${nom}`, icone: n ? ICONES_NOEUDS[n.type] : undefined };
      case 'installation':
        return { titre: `Installation de logiciels — ${nom}`, icone: iconeLogiciel('installation') };
      case 'sat':
        return { titre: `Table SAT — ${nom}`, icone: n?.nuage ? '/icones/nuage.png' : ICONES_NOEUDS.switch };
      case 'routeur':
        return { titre: nom, icone: n ? ICONES_NOEUDS[n.type] : undefined };
      case 'modem':
        return { titre: `Modem — ${nom}`, icone: ICONES_NOEUDS.modem };
      default:
        return { titre: `${f.logiciel ? infos(f.logiciel).nom : ''} — ${nom}`, icone: f.logiciel ? iconeLogiciel(f.logiciel) : undefined };
    }
  };

  const zMaxFenetres = Math.max(0, ...fenetres.map((f) => f.z));

  return (
    <div className="app" onPointerDown={() => menu && setMenu(null)}>
      <header className={`barre mode-${mode}`}>
        <div className="marque">
          <img src="/terrier.png" alt="" />
          <div>
            <strong>Terrier</strong>
            <span>Simulateur de réseau</span>
          </div>
        </div>
        <div className="groupe">
          <button className="icone" onClick={() => void nouveau()} title="Nouveau projet (Ctrl+N)" aria-label="Nouveau projet">
            <IconeNouveau />
          </button>
          <button className="icone" onClick={() => void ouvrir()} title="Ouvrir un projet Terrier ou Filius (Ctrl+O)" aria-label="Ouvrir">
            <IconeOuvrir />
          </button>
          <button className="icone" onClick={() => void enregistrer()} title="Enregistrer (Ctrl+S) ; Maj+Ctrl+S : enregistrer sous" aria-label="Enregistrer">
            <IconeEnregistrer />
          </button>
        </div>
        <div className="fichier" title={doc.path ?? doc.name}>
          {doc.name}
          {modifie && <span className="pastille" title="Modifications non enregistrées" />}
        </div>
        {mode === 'simulation' && (
          <label className="vitesse" title={`Vitesse de la simulation : ${vitesse} %`}>
            <IconeTortue />
            <input type="range" min={1} max={100} value={vitesse} onChange={(e) => setVitesse(Number(e.target.value))} aria-label="Vitesse de la simulation" />
            <IconeLievre />
          </label>
        )}
        {mode === 'documentation' && (
          <div className="groupe">
            <button onClick={() => void exporterImage()} title="Enregistrer le plan en image PNG">
              <IconeImage /> Exporter comme image
            </button>
            <button onClick={() => void exporterRapport()} title="Plan et configuration de chaque machine, dans une page à imprimer">
              <IconeRapport /> Rapport
            </button>
          </div>
        )}
        <div className="modes" role="tablist" aria-label="Mode">
          <button className={mode === 'conception' ? 'actif' : ''} onClick={() => changerMode('conception')} title="Mode conception (Ctrl+D)">
            <IconeConception /> Conception
          </button>
          <button className={mode === 'simulation' ? 'actif' : ''} onClick={() => changerMode('simulation')} title="Mode simulation (Ctrl+R)">
            <IconeSimulation /> Simulation
          </button>
          <button className={mode === 'documentation' ? 'actif' : ''} onClick={() => changerMode('documentation')} title="Mode documentation">
            <IconeDocumentation /> Documentation
          </button>
        </div>
        <button className={apprendre ? 'actif' : ''} onClick={() => setApprendre(apprendre ? null : 'activites')} title="Activités guidées et notions de réseau">
          <IconeGuide /> <span className="libelle">Apprendre</span>
          {reussies.length > 0 && <span className="compteur">{reussies.length}/{ACTIVITES.length}</span>}
        </button>
        <div className="groupe">
          <button className="icone discret" onClick={() => setAide(true)} title="Aide" aria-label="Aide">
            <IconeAide />
          </button>
          <button className="icone discret" onClick={() => setTheme(theme === 'clair' ? 'sombre' : 'clair')} title={theme === 'clair' ? 'Thème sombre' : 'Thème clair'} aria-label="Changer de thème">
            {theme === 'clair' ? <IconeLune /> : <IconeSoleil />}
          </button>
        </div>
      </header>

      <main className="travail" ref={espace}>
        {mode === 'conception' && (
          <nav className="palette" aria-label="Composants">
            <div className="titre-palette">Composants</div>
            <button className={`outil cable-outil${outil === 'cable' ? ' actif' : ''}`} onClick={() => setOutil(outil === 'cable' ? null : 'cable')} title="Câble : cliquer sur deux machines">
              <IconeCable />
              Câble
            </button>
            {COMPOSANTS.map((type) => (
              <div
                key={type}
                className="outil"
                role="button"
                tabIndex={0}
                title={`Glisser sur le plan, ou cliquer : ${NOMS_TYPES[type].toLowerCase()}`}
                onPointerDown={(e) => prendreComposant(e, type)}
                onKeyDown={(e) => {
                  if (e.key !== 'Enter' && e.key !== ' ') return;
                  e.preventDefault();
                  depot.current?.(type, null);
                }}
              >
                <img src={ICONES_NOEUDS[type]} alt="" />
                {NOMS_TYPES[type]}
              </div>
            ))}
          </nav>
        )}
        {mode === 'documentation' && (
          <nav className="palette" aria-label="Documentation">
            <div className="titre-palette">Notes</div>
            <button className={outil === 'texte' ? 'actif' : ''} onClick={() => setOutil(outil === 'texte' ? null : 'texte')} title="Cliquer sur le plan pour poser un texte">
              <IconeTexte /> Texte
            </button>
            <button className={outil === 'cadre' ? 'actif' : ''} onClick={() => setOutil(outil === 'cadre' ? null : 'cadre')} title="Glisser sur le plan pour tracer un bloc">
              <IconeBloc /> Bloc structurel
            </button>
            <div className="titre-palette">Couleur</div>
            <div className="couleurs">
              {COULEURS.map((c) => (
                <button key={c} className={couleur === c ? 'actif' : ''} style={{ background: c }} onClick={() => {
                  setCouleur(c);
                  const a = projet.annotations.find((x) => x.id === selection.annotation);
                  if (a) modifier(() => void (a.couleur = c));
                }} aria-label={`Couleur ${c}`} />
              ))}
            </div>
          </nav>
        )}
        {mode === 'simulation' && (
          <nav className="palette" aria-label="Simulation">
            <div className="titre-palette">Simulation</div>
            <p className="aide-champ" style={{ textAlign: 'center' }}>
              Cliquer sur une machine pour l'ouvrir. Clic droit : échanges de données.
            </p>
            <img src="/icones/echanges.png" alt="" style={{ alignSelf: 'center', width: 64, height: 64 }} />
            <p className="aide-champ" style={{ textAlign: 'center' }}>{sim ? sim.heure().slice(0, 8) : ''}</p>
          </nav>
        )}
        <div style={{ gridColumn: 2, gridRow: 1, position: 'relative', minHeight: 0, display: 'grid', gridTemplateRows: 'auto minmax(0, 1fr)' }}>
          {/* Bandeau de l'activité au-dessus du plan, qui se recadre en dessous : le réseau reste visible. */}
          {activite && activiteCourante && (
            <BandeauActivite
              activite={activiteCourante}
              etat={activite}
              changer={(changement) => {
                if ('replie' in changement) replieAuto.current = false;
                setActivite((e) => e && { ...e, ...changement });
              }}
              verifier={() => void verifierActivite()}
              recommencer={() => void recommencerActivite()}
              suivante={activiteSuivante ? () => void commencerActivite(activiteSuivante) : null}
              quitter={() => setActivite(null)}
              voirNotion={() => {
                setNotion(activiteCourante.notion);
                setApprendre('notions');
              }}
            />
          )}
          <Plan
            margeGauche={margeGauche}
            projet={projet}
            version={version}
            mode={mode}
            outil={outil}
            couleur={couleur}
            selection={selection}
            sim={sim}
            onSelection={setSelection}
            onModifier={modifier}
            onDeposer={deposer}
            depot={depot}
            surbrillance={cableSurbrillance}
            cartesReliees={cartesReliees}
            onCable={cabler}
            onOuvrir={ouvrirMachine}
            onMenu={(x, y, cible) => {
              const elements = elementsMenu(cible);
              if (elements.length) setMenu({ x, y, cible });
            }}
            onOutilFini={() => setOutil((o) => (o === 'cable' ? o : null))}
            onQuitterOutil={() => setOutil(null)}
          />
          {apprendre && (
            <PanneauApprendre
              onglet={apprendre}
              setOnglet={setApprendre}
              notion={notion}
              setNotion={setNotion}
              reussies={reussies}
              entamees={entamees}
              enCours={activite?.id ?? null}
              derniere={derniere}
              commencer={(a) => void commencerActivite(a)}
              effacer={() => void effacerProgression()}
              ouvrirExemple={(f) => void ouvrirExemple(f)}
              onFermer={() => setApprendre(null)}
            />
          )}
          {fenetres.map((f) => {
            const { titre, icone } = titreFenetre(f);
            return (
              <Fenetre
                key={f.id}
                titre={titre}
                icone={icone}
                cadre={f.cadre}
                z={f.z}
                premierPlan={f.z === zMaxFenetres}
                onCadre={(cadre) => setFenetres((liste) => liste.map((x) => (x.id === f.id ? { ...x, cadre } : x)))}
                onFocus={() => f.z !== zMaxFenetres && premierPlan(f.id)}
                onFermer={() => {
                  fermerFenetre(f.id);
                  if (f.type === 'echanges') setOngletsEchanges([]);
                }}
              >
                {contenuFenetre(f)}
              </Fenetre>
            );
          })}
        </div>
        {noeudChoisi && <Reglages key={noeudChoisi.id} projet={projet} noeud={noeudChoisi} modifier={modifier} onFermer={() => setSelection(SELECTION_VIDE)} notice={afficher} onCarte={setCarteOuverte} />}
        {cableChoisi && <ReglagesCable key={cableChoisi.id} projet={projet} cable={cableChoisi} modifier={modifier} onFermer={() => setSelection(SELECTION_VIDE)} />}
      </main>

      <footer className="etat">
        <span>
          {mode === 'conception' && (outil === 'cable' ? 'Câble : cliquer sur une machine, puis sur une autre. Échap ou clic droit pour arrêter.' : `${projet.noeuds.length} machine(s), ${projet.cables.length} câble(s). Glisser un composant sur le plan, ou cliquer dessus.`)}
          {mode === 'simulation' && 'Simulation en cours. Clic droit sur un câble pour le couper, sur une machine pour l’éteindre. Revenir en mode conception pour modifier le réseau.'}
          {mode === 'documentation' && (outil ? (outil === 'texte' ? 'Cliquer sur le plan pour poser le texte.' : 'Glisser sur le plan pour tracer le bloc.') : 'Double-cliquer sur un texte pour le modifier ; clic droit pour la couleur et la taille.')}
        </span>
        <span>Terrier {VERSION}</span>
      </footer>

      {menu && (
        <div className="menu-contextuel" style={{ left: Math.min(menu.x, window.innerWidth - 260), top: Math.min(menu.y, window.innerHeight - 240) }} onPointerDown={(e) => e.stopPropagation()} role="menu">
          {elementsMenu(menu.cible).map((el, i) =>
            el === 'separation' ? (
              <hr key={i} />
            ) : (
              <button key={i} role="menuitem" onClick={() => {
                setMenu(null);
                el.action();
              }}>
                {el.texte}
              </button>
            ),
          )}
        </div>
      )}

      {routeurEnAttente && (
        <Dialogue
          titre="Nouveau routeur"
          largeur="etroit"
          onFermer={() => setRouteurEnAttente(null)}
          pied={
            <>
              <button onClick={() => setRouteurEnAttente(null)}>Annuler</button>
              <button className="primaire" onClick={() => {
                poser('routeur', routeurEnAttente.x, routeurEnAttente.y, routeurEnAttente.interfaces);
                setRouteurEnAttente(null);
              }}>
                OK
              </button>
            </>
          }
        >
          <label className="champ">
            Sélectionner le nombre d'interfaces du routeur.
            <select autoFocus value={routeurEnAttente.interfaces} onChange={(e) => setRouteurEnAttente({ ...routeurEnAttente, interfaces: Number(e.target.value) })}>
              {Array.from({ length: INTERFACES_MAX - 1 }, (_, i) => i + 2).map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </label>
        </Dialogue>
      )}

      {aide && <Aide version={VERSION} onFermer={() => setAide(false)} />}

      {glisse && <img className="fantome" src={ICONES_NOEUDS[glisse.type]} alt="" style={{ left: glisse.x, top: glisse.y }} />}
      {notice && (
        <div className={`notice${notice.erreur ? ' erreur' : ''}`} role="status" onClick={() => setNotice(null)}>
          {notice.texte}
        </div>
      )}
    </div>
  );
}

