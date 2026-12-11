// Appels au cœur Rust de Goupil (boîtes de dialogue, lecture et écriture du fichier choisi, impression, liens). Dans un
// navigateur (aperçu de l'interface avec `npm run goupil:ui:dev`), des équivalents prennent le relais : choix de
// fichier et téléchargement.
import { invoke } from '@tauri-apps/api/core';
import { listen } from '@tauri-apps/api/event';
import { getCurrentWebview } from '@tauri-apps/api/webview';

export const IN_APP = typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;
export const WINDOWS = typeof navigator !== 'undefined' && /Windows/.test(navigator.userAgent);

/** Fichier ouvert : `chemin` reste vide tant qu'il n'est pas enregistré (ou dans un navigateur). */
export type Fichier = { chemin: string | null; nom: string };
export type FichierLu = Fichier & { octets: Uint8Array };
export type TypeFichier = 'goupil' | 'xlsx' | 'csv' | 'docx' | 'pptx' | 'md' | 'html';

const TYPES_MIME: Record<TypeFichier, string> = {
  goupil: 'application/x-goupil',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  csv: 'text/csv;charset=utf-8',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  md: 'text/markdown;charset=utf-8',
  html: 'text/html;charset=utf-8',
};

function telecharger(nom: string, octets: Uint8Array | string, type: string) {
  const url = URL.createObjectURL(new Blob([octets as BlobPart], { type }));
  const lien = Object.assign(document.createElement('a'), { href: url, download: nom });
  lien.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function choisirDansLeNavigateur(): Promise<FichierLu | null> {
  return new Promise((resolve) => {
    const champ = Object.assign(document.createElement('input'), { type: 'file', accept: '.goupil,.xlsx,.csv,.docx,.pptx,.md,.txt' });
    champ.onchange = async () => {
      const fichier = champ.files?.[0];
      resolve(fichier ? { chemin: null, nom: fichier.name, octets: new Uint8Array(await fichier.arrayBuffer()) } : null);
    };
    champ.click();
  });
}

async function lire(fichier: Fichier | null): Promise<FichierLu | null> {
  if (!fichier?.chemin) return null;
  const tampon = await invoke<ArrayBuffer>('lire_fichier', { chemin: fichier.chemin });
  return { ...fichier, octets: new Uint8Array(tampon) };
}

export const api = {
  ouvrir: async (): Promise<FichierLu | null> => (IN_APP ? lire(await invoke<Fichier | null>('choisir_fichier')) : choisirDansLeNavigateur()),

  initial: async (): Promise<FichierLu | null> => (IN_APP ? lire(await invoke<Fichier | null>('fichier_initial')) : null),

  /** Enregistre à `chemin` (fichier déjà ouvert ou enregistré), ou demande où avec la boîte du système. */
  async enregistrer(octets: Uint8Array, nom: string, type: TypeFichier, chemin: string | null): Promise<Fichier | null> {
    if (!IN_APP) {
      telecharger(nom, octets, TYPES_MIME[type]);
      return { chemin: null, nom };
    }
    return invoke<Fichier | null>('enregistrer', octets, {
      headers: { 'x-nom': encodeURIComponent(nom), 'x-type': type, ...(chemin ? { 'x-chemin': encodeURIComponent(chemin) } : {}) },
    });
  },

  /**
   * Page à imprimer ou à enregistrer en PDF. Sous Windows, la boîte d'impression de l'application (WebView2) propose
   * « Enregistrer au format PDF » ; ailleurs, la page s'ouvre dans le navigateur de l'ordinateur, comme dans Plume.
   */
  async imprimer(nom: string, html: string): Promise<void> {
    if (IN_APP && !WINDOWS) return invoke('imprimer', { nom, html });
    const cadre = Object.assign(document.createElement('iframe'), { srcdoc: html, title: 'Impression' });
    Object.assign(cadre.style, { position: 'fixed', width: '0', height: '0', border: '0', right: '0', bottom: '0' });
    document.body.append(cadre);
    await new Promise<void>((resolve) => cadre.addEventListener('load', () => resolve(), { once: true }));
    cadre.contentWindow?.focus();
    cadre.contentWindow?.print();
    setTimeout(() => cadre.remove(), 1000);
  },

  /** Question oui / non. Dans l'application, `window.confirm` n'attend pas la réponse (voir `confirmer` côté Rust). */
  confirmer(message: string, ok: string): Promise<boolean> {
    return IN_APP ? invoke<boolean>('confirmer', { message, ok }).catch(() => false) : Promise.resolve(window.confirm(message));
  },

  etat(titre: string, modifie: boolean) {
    if (IN_APP) void invoke('etat_document', { titre, modifie }).catch(() => {});
    else document.title = titre;
  },

  lien(url: string) {
    if (IN_APP) void invoke('ouvrir_lien', { url }).catch(() => {});
    else window.open(url, '_blank', 'noopener');
  },

  /** Fichier glissé sur la fenêtre, ou ouvert depuis le Finder pendant que Goupil tourne (macOS). */
  fichiersEntrants(ouvrir: (fichier: FichierLu) => void, echec: (message: string) => void): () => void {
    if (!IN_APP) {
      const survol = (event: DragEvent) => event.preventDefault();
      const depot = async (event: DragEvent) => {
        event.preventDefault();
        const fichier = event.dataTransfer?.files?.[0];
        if (fichier) ouvrir({ chemin: null, nom: fichier.name, octets: new Uint8Array(await fichier.arrayBuffer()) });
      };
      window.addEventListener('dragover', survol);
      window.addEventListener('drop', depot);
      return () => {
        window.removeEventListener('dragover', survol);
        window.removeEventListener('drop', depot);
      };
    }
    const recevoir = (chemin: string) =>
      invoke<Fichier>('ouvrir_chemin', { chemin })
        .then(lire)
        .then((lu) => lu && ouvrir(lu))
        .catch((erreur) => echec(String(erreur)));
    const arrets = [
      getCurrentWebview().onDragDropEvent((event) => {
        if (event.payload.type === 'drop' && event.payload.paths[0]) recevoir(event.payload.paths[0]);
      }),
      listen<string>('ouvrir-fichier', (event) => recevoir(event.payload)),
    ];
    return () => arrets.forEach((arret) => void arret.then((fin) => fin()));
  },
};
