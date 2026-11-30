// Appels au cœur Rust de Pelage (fichiers, boîtes de dialogue, liens). Dans un navigateur (aperçu de l'interface
// avec `npm run pelage:ui:dev`), des équivalents du navigateur prennent le relais : téléchargement, choix de fichier.
import { convertFileSrc, invoke } from '@tauri-apps/api/core';
import { listen } from '@tauri-apps/api/event';
import { getCurrentWebview } from '@tauri-apps/api/webview';

export const IN_APP = typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;

/** Page ouverte : `path` et `folder` restent vides tant qu'elle n'est pas enregistrée (ou dans un navigateur). */
export type Page = { path: string | null; name: string; folder: string | null; content: string };
type Saved = { path: string; name: string; folder: string };
export type Feuille = { rel: string; content: string };

function telecharger(nom: string, contenu: string, type: string) {
  const url = URL.createObjectURL(new Blob([contenu], { type }));
  const lien = Object.assign(document.createElement('a'), { href: url, download: nom });
  lien.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const lireFichier = async (fichier: File): Promise<Page> => ({
  path: null,
  folder: null,
  name: fichier.name,
  content: (await fichier.text()).replace(/^﻿/, '').replace(/\r\n/g, '\n'),
});

function choisirFichier(): Promise<Page | null> {
  return new Promise((resolve) => {
    const champ = Object.assign(document.createElement('input'), { type: 'file', accept: '.html,.htm' });
    champ.onchange = async () => {
      const fichier = champ.files?.[0];
      resolve(fichier ? await lireFichier(fichier) : null);
    };
    champ.click();
  });
}

export const api = {
  open: (): Promise<Page | null> => (IN_APP ? invoke<Page | null>('open_page') : choisirFichier()),

  initial: (): Promise<Page | null> => (IN_APP ? invoke<Page | null>('initial_page') : Promise.resolve(null)),

  /** Brouillon repris au lancement : la page enregistrée retrouve son dossier. */
  resume: (path: string): Promise<boolean> => (IN_APP ? invoke<boolean>('resume_page', { path }) : Promise.resolve(false)),

  /** Feuille de style du dossier de la page ; `null` si le fichier n'existe pas encore. */
  readStylesheet: (rel: string): Promise<string | null> => (IN_APP ? invoke<string | null>('read_stylesheet', { rel }) : Promise.resolve(null)),

  /** Autre page du site, suivie depuis un lien de l'aperçu. */
  openLinked: (rel: string): Promise<Page> =>
    IN_APP ? invoke<Page>('open_linked_page', { rel }) : Promise.reject(new Error('Dans le navigateur, ouvrir cette page avec « Ouvrir ».')),

  async save(page: Page, styles: Feuille[], saveAs: boolean): Promise<Saved | null> {
    if (!IN_APP) {
      telecharger(page.name, page.content, 'text/html;charset=utf-8');
      for (const feuille of styles) telecharger(feuille.rel.split('/').pop()!, feuille.content, 'text/css;charset=utf-8');
      return { path: '', name: page.name, folder: '' };
    }
    return invoke<Saved | null>('save_page', { path: saveAs ? null : page.path, suggested: page.name, html: page.content, styles });
  },

  async exportPage(nom: string, html: string): Promise<string | null> {
    if (!IN_APP) {
      telecharger(nom, html, 'text/html;charset=utf-8');
      return nom;
    }
    return invoke<string | null>('export_page', { suggested: nom, html });
  },

  /** La page enregistrée, dans le navigateur de l'ordinateur ; hors de l'application, `page` s'ouvre dans un onglet. */
  async openInBrowser(page: string): Promise<void> {
    if (IN_APP) return invoke('open_in_browser');
    const url = URL.createObjectURL(new Blob([page], { type: 'text/html;charset=utf-8' }));
    window.open(url, '_blank', 'noopener');
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
  },

  /** Question oui / non. Dans l'application, `window.confirm` n'attend pas la réponse (voir `confirm` côté Rust). */
  confirm(message: string, ok: string): Promise<boolean> {
    return IN_APP ? invoke<boolean>('confirm', { message, ok }).catch(() => false) : Promise.resolve(window.confirm(message));
  },

  setState(title: string, modified: boolean) {
    if (IN_APP) void invoke('set_document_state', { title, modified }).catch(() => {});
    else document.title = title;
  },

  openLink(url: string) {
    if (IN_APP) void invoke('open_link', { url }).catch(() => {});
    else window.open(url, '_blank', 'noopener');
  },

  /** Fichier glissé sur la fenêtre, ou ouvert depuis le Finder pendant que Pelage tourne (macOS). */
  onIncomingFile(open: (page: Page) => void, fail: (message: string) => void): () => void {
    if (!IN_APP) {
      const survol = (event: DragEvent) => event.preventDefault();
      const depot = async (event: DragEvent) => {
        event.preventDefault();
        const fichier = event.dataTransfer?.files?.[0];
        if (!fichier) return;
        if (/\.html?$/i.test(fichier.name)) open(await lireFichier(fichier));
        else fail('Pelage ouvre les pages web : fichiers .html et .htm.');
      };
      window.addEventListener('dragover', survol);
      window.addEventListener('drop', depot);
      return () => {
        window.removeEventListener('dragover', survol);
        window.removeEventListener('drop', depot);
      };
    }
    const ouvrir = (path: string) => invoke<Page>('open_path', { path }).then(open).catch((erreur) => fail(String(erreur)));
    const arrets = [
      getCurrentWebview().onDragDropEvent((event) => {
        if (event.payload.type === 'drop' && event.payload.paths[0]) ouvrir(event.payload.paths[0]);
      }),
      listen<string>('ouvrir-fichier', (event) => ouvrir(event.payload)),
    ];
    return () => arrets.forEach((arret) => void arret.then((fin) => fin()));
  },

  /**
   * Adresse de base de l'aperçu : les chemins relatifs de la page (images, polices, fonds) se lisent dans son
   * dossier. Barres obliques « / » partout, y compris sous Windows : le cœur Rust compare des chemins normalisés.
   */
  baseUrl(folder: string | null): string | null {
    if (!IN_APP || !folder) return null;
    return `${convertFileSrc(folder.replace(/\\/g, '/').replace(/\/$/, ''))}/`;
  },
};
