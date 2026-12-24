/*
 * Plan de l'admin : une seule liste, lue par le menu de gauche, les onglets de rubrique, la recherche Ctrl K
 * et le menu « Créer ». Chaque page n'apparaît qu'une fois. Calcul sans base, testé dans tests/admin-nav.test.ts.
 */

/** Pastilles possibles : copies à valider, réponses écrites, messages non lus, bugs nouveaux. */
export type AdminCountKey = "grades" | "corrections" | "messages" | "bugs";

export type AdminTab = {
  /** Adresse sous /admin, par exemple "/defis". */
  path: string;
  label: string;
  /** Nom plus long pour la recherche, quand le libellé de l'onglet ne suffit pas. */
  searchLabel?: string;
  count?: AdminCountKey;
  /** La classe de la barre du haut ne change rien sur cette page : le sélecteur est grisé. */
  noClassFilter?: boolean;
};

export type AdminSectionId = "eleves" | "direct" | "corriger" | "preparer" | "messagerie";

export type AdminSection = {
  id: AdminSectionId;
  label: string;
  hint: string;
  tabs: AdminTab[];
  /** Voyant vert quand une évaluation est ouverte. */
  live?: boolean;
};

export const ADMIN_SECTIONS: AdminSection[] = [
  {
    id: "eleves",
    label: "Élèves",
    hint: "classes, suivi, comptes",
    tabs: [
      { path: "/classes", label: "Classes", searchLabel: "Classes : moyennes et classement" },
      { path: "/eleves", label: "Liste et comptes", searchLabel: "Liste des élèves et comptes" },
      { path: "/activite", label: "Activité" },
      { path: "/code", label: "Codes réussis" },
      { path: "/parents", label: "Réunion parents" },
      // Toujours les élèves fictifs, quelle que soit la classe choisie.
      { path: "/vue-eleve", label: "Vue élève", searchLabel: "Vue élève : le site avec un compte fictif", noClassFilter: true },
    ],
  },
  {
    id: "direct",
    label: "En direct",
    hint: "évaluation en cours",
    live: true,
    tabs: [{ path: "/classe", label: "En direct", searchLabel: "En direct : suivi de l'évaluation ouverte" }],
  },
  {
    id: "corriger",
    label: "À corriger",
    hint: "copies et réponses",
    tabs: [
      { path: "/a-corriger", label: "Copies d'évaluation", count: "grades" },
      { path: "/corrections", label: "Réponses écrites", count: "corrections" },
      { path: "/notes", label: "Notes et copies papier", searchLabel: "Notes et copies papier : interros et DS" },
    ],
  },
  {
    id: "preparer",
    label: "Préparer",
    hint: "évaluations, défis, devoirs",
    tabs: [
      { path: "/preparer", label: "Semaine", searchLabel: "Semaine : tout ce qui est programmé" },
      { path: "/evaluations", label: "Évaluations" },
      { path: "/defis", label: "Défis du lundi" },
      { path: "/evaluations/ds", label: "Interros et DS", searchLabel: "Interros et DS : dates et corrections de DS" },
      { path: "/devoirs", label: "Devoirs" },
    ],
  },
  {
    id: "messagerie",
    label: "Messagerie",
    hint: "messages, annonces, visio",
    tabs: [
      { path: "/messages", label: "Messages", count: "messages" },
      { path: "/annonces", label: "Annonces" },
      { path: "/visio", label: "Visio" },
    ],
  },
];

/** Pages rares, dans le groupe replié « Plus ». */
export const ADMIN_MORE: AdminTab[] = [
  { path: "/nouvel-an", label: "New Year Advent of Code" },
  // Les classes de la chasse sont celles de tout le lycée : la galerie garde son propre filtre.
  { path: "/renarts", label: "Chasse aux Ren'Arts", noClassFilter: true },
  { path: "/bugs", label: "Bugs signalés", count: "bugs", noClassFilter: true },
  { path: "/programme-iai", label: "Aperçu IA et informatique", searchLabel: "Aperçu du futur programme de Seconde (IA et informatique)", noClassFilter: true },
];

/** Pastille d'une rubrique : la somme de celles de ses onglets. */
export function sectionCountKeys(section: AdminSection): AdminCountKey[] {
  return section.tabs.flatMap((tab) => (tab.count ? [tab.count] : []));
}

export type AdminPlace = {
  section: AdminSection | null;
  tab: AdminTab;
  /** La page fait partie du groupe « Plus ». */
  more: boolean;
  /** Page de détail sous l'onglet (fiche d'un élève, une évaluation, un défi). */
  detail: boolean;
};

const under = (path: string, href: string) => path === href || path.startsWith(`${href}/`);

/**
 * Rubrique et onglet d'une adresse : l'onglet dont l'adresse est le plus long préfixe
 * (« /evaluations/ds » l'emporte sur « /evaluations »). null hors du plan.
 */
export function adminPlaceOf(pathname: string, base = "/admin"): AdminPlace | null {
  const path = pathname.replace(/\/+$/, "") || "/";
  let best: AdminPlace | null = null;
  let length = -1;
  const consider = (section: AdminSection | null, tab: AdminTab) => {
    const href = `${base}${tab.path}`;
    if (under(path, href) && href.length > length) {
      length = href.length;
      best = { section, tab, more: section === null, detail: path !== href };
    }
  };
  for (const section of ADMIN_SECTIONS) for (const tab of section.tabs) consider(section, tab);
  for (const tab of ADMIN_MORE) consider(null, tab);
  return best;
}

/** Toutes les pages du plan, dans l'ordre du menu, pour la recherche : « Défis du lundi », rubrique « Préparer ». */
export function adminPages(): { path: string; label: string; section: string }[] {
  return [
    ...ADMIN_SECTIONS.flatMap((section) => section.tabs.map((tab) => ({ path: tab.path, label: tab.searchLabel ?? tab.label, section: section.label }))),
    ...ADMIN_MORE.map((tab) => ({ path: tab.path, label: tab.searchLabel ?? tab.label, section: "Plus" })),
  ];
}

/** Menu « Créer », rangé par rubrique. */
export const ADMIN_CREATE: { section: string; items: { label: string; path: string }[] }[] = [
  {
    section: "Préparer",
    items: [
      { label: "Évaluation", path: "/evaluations?nouveau=1" },
      { label: "Évaluation de révision", path: "/evaluations?revision=1" },
      { label: "Défi du lundi", path: "/defis?nouveau=1" },
      { label: "Date d'interro ou de DS", path: "/evaluations/ds#dates" },
      { label: "Correction de DS", path: "/evaluations/ds?nouveau=1" },
      { label: "Devoir de classe", path: "/devoirs#devoirs-classe" },
    ],
  },
  {
    section: "Messagerie",
    items: [
      { label: "Annonce", path: "/annonces#nouvelle" },
      { label: "Visio", path: "/visio" },
    ],
  },
  {
    section: "Élèves",
    items: [
      { label: "Élève", path: "/eleves?nouveau=1" },
      { label: "Élèves en lot", path: "/eleves?lot=1" },
    ],
  },
];

/**
 * Anciennes ancres de « Devoirs et dates » : les dates d'interros et de DS sont passées dans « Interros et DS »,
 * la visio dans la messagerie. Une ancre n'arrive pas au serveur : la redirection se fait dans le navigateur.
 */
export function legacyDevoirsAnchor(hash: string, base = "/admin"): string | null {
  const anchor = hash.replace(/^#/, "");
  if (anchor === "interros") return `${base}/evaluations/ds#dates`;
  if (anchor === "visio") return `${base}/visio`;
  return null;
}
