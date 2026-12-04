// Appels au cœur Rust de Terrier (fichiers, boîtes de dialogue, modem). Dans un navigateur (aperçu de l'interface
// avec `npm run terrier:ui:dev`), des équivalents du navigateur prennent le relais : téléchargement, choix de fichier.
import { invoke } from '@tauri-apps/api/core';
import { listen } from '@tauri-apps/api/event';
import { getCurrentWebview } from '@tauri-apps/api/webview';

export const IN_APP = typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;

/** Fichier de projet ouvert : texte (.terrier) ou octets en base64 (.fls de Filius). */
export type FichierOuvert = { path: string | null; name: string; kind: 'terrier' | 'fls'; text: string | null; base64: string | null };

function telecharger(nom: string, contenu: Blob) {
  const url = URL.createObjectURL(contenu);
  const lien = Object.assign(document.createElement('a'), { href: url, download: nom });
  lien.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function versBase64(octets: Uint8Array): string {
  let binaire = '';
  for (let i = 0; i < octets.length; i += 0x8000) binaire += String.fromCharCode(...octets.subarray(i, i + 0x8000));
  return btoa(binaire);
}

export function depuisBase64(texte: string): Uint8Array {
  const binaire = atob(texte);
  const octets = new Uint8Array(binaire.length);
  for (let i = 0; i < binaire.length; i += 1) octets[i] = binaire.charCodeAt(i);
  return octets;
}

async function lireFichierNavigateur(fichier: File): Promise<FichierOuvert> {
  const fls = /\.fls$/i.test(fichier.name);
  if (fls) return { path: null, name: fichier.name, kind: 'fls', text: null, base64: versBase64(new Uint8Array(await fichier.arrayBuffer())) };
  return { path: null, name: fichier.name, kind: 'terrier', text: await fichier.text(), base64: null };
}

function choisirFichier(accept: string): Promise<File | null> {
  return new Promise((resolve) => {
    const champ = Object.assign(document.createElement('input'), { type: 'file', accept });
    champ.onchange = () => resolve(champ.files?.[0] ?? null);
    champ.click();
  });
}

export const api = {
  /** Ouvrir un projet Terrier ou importer un projet Filius. */
  async ouvrir(): Promise<FichierOuvert | null> {
    if (IN_APP) return invoke<FichierOuvert | null>('open_project');
    const fichier = await choisirFichier('.terrier,.fls');
    return fichier ? lireFichierNavigateur(fichier) : null;
  },

  initial: (): Promise<FichierOuvert | null> => (IN_APP ? invoke<FichierOuvert | null>('initial_project') : Promise.resolve(null)),

  /** Enregistre le projet ; sans chemin, le système demande où. Renvoie le chemin et le nom choisis. */
  async enregistrer(chemin: string | null, nom: string, contenu: string): Promise<{ path: string; name: string } | null> {
    if (!IN_APP) {
      telecharger(nom, new Blob([contenu], { type: 'application/json' }));
      return { path: '', name: nom };
    }
    return invoke<{ path: string; name: string } | null>('save_project', { path: chemin, suggested: nom, contents: contenu });
  },

  /** Fichier à garder sur l'ordinateur (export d'un fichier simulé, image du réseau, rapport). */
  async exporter(nom: string, octets: Uint8Array, filtre: string, extensions: string[]): Promise<string | null> {
    if (!IN_APP) {
      telecharger(nom, new Blob([octets as BlobPart]));
      return nom;
    }
    return invoke<string | null>('export_file', { suggested: nom, base64: versBase64(octets), filter: filtre, extensions });
  },

  /** Fichier de l'ordinateur à copier dans une machine simulée (texte ou image). */
  async importer(): Promise<{ name: string; base64: string } | null> {
    const fichier = await choisirFichier('*/*');
    if (!fichier) return null;
    if (fichier.size > 5 * 1024 * 1024) throw new Error('Fichier trop volumineux (5 Mo au plus).');
    return { name: fichier.name, base64: versBase64(new Uint8Array(await fichier.arrayBuffer())) };
  },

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

  /** Fichier glissé sur la fenêtre, ou ouvert depuis le Finder pendant que Terrier tourne (macOS). */
  onIncomingFile(open: (fichier: FichierOuvert) => void, fail: (message: string) => void): () => void {
    if (!IN_APP) {
      const survol = (event: DragEvent) => event.preventDefault();
      const depot = async (event: DragEvent) => {
        event.preventDefault();
        const fichier = event.dataTransfer?.files?.[0];
        if (!fichier) return;
        if (/\.(terrier|fls)$/i.test(fichier.name)) open(await lireFichierNavigateur(fichier));
        else fail('Terrier ouvre les projets .terrier et importe les projets Filius (.fls).');
      };
      window.addEventListener('dragover', survol);
      window.addEventListener('drop', depot);
      return () => {
        window.removeEventListener('dragover', survol);
        window.removeEventListener('drop', depot);
      };
    }
    const ouvrir = (path: string) => invoke<FichierOuvert>('open_path', { path }).then(open).catch((erreur) => fail(String(erreur)));
    const arrets = [
      getCurrentWebview().onDragDropEvent((event) => {
        if (event.payload.type === 'drop' && event.payload.paths[0]) ouvrir(event.payload.paths[0]);
      }),
      listen<string>('ouvrir-fichier', (event) => ouvrir(event.payload)),
    ];
    return () => arrets.forEach((arret) => void arret.then((fin) => fin()));
  },

  // --- Modem : liaison TCP entre deux Terrier (cœur Rust) -------------------------------------------------------

  modem: {
    disponible: IN_APP,
    ecouter: (id: string, port: number) => invoke<void>('modem_listen', { id, port }),
    connecter: (id: string, adresse: string, port: number) => invoke<void>('modem_connect', { id, address: adresse, port }),
    envoyer: (id: string, trame: string) => invoke<void>('modem_send', { id, frame: trame }).catch(() => {}),
    fermer: (id: string) => invoke<void>('modem_close', { id }).catch(() => {}),
    /** Trames reçues et changements d'état, pour tous les modems. */
    ecouterEvenements(
      surTrame: (id: string, trame: string) => void,
      surEtat: (id: string, etat: 'attente' | 'connecte' | 'deconnecte', message: string) => void,
    ): () => void {
      if (!IN_APP) return () => {};
      const arrets = [
        listen<{ id: string; frame: string }>('modem-trame', (e) => surTrame(e.payload.id, e.payload.frame)),
        listen<{ id: string; state: 'attente' | 'connecte' | 'deconnecte'; message: string }>('modem-etat', (e) => surEtat(e.payload.id, e.payload.state, e.payload.message)),
      ];
      return () => arrets.forEach((arret) => void arret.then((fin) => fin()));
    },
  },
};
