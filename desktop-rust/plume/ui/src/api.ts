// Appels au cœur Rust de Plume (fichiers, boîtes de dialogue, liens). Dans un navigateur (aperçu de l'interface
// avec `npm run plume:ui:dev`), des équivalents du navigateur prennent le relais : téléchargement, choix de fichier.
import { convertFileSrc, invoke } from '@tauri-apps/api/core';
import { listen } from '@tauri-apps/api/event';
import { getCurrentWebview } from '@tauri-apps/api/webview';

export const IN_APP = typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;

/** Document ouvert : `path` et `folder` restent vides tant qu'il n'est pas enregistré (ou dans un navigateur). */
export type Doc = { path: string | null; name: string; folder: string | null; content: string };
type Saved = { path: string; name: string; folder: string };

function telecharger(nom: string, contenu: string, type: string) {
  const url = URL.createObjectURL(new Blob([contenu], { type }));
  const lien = Object.assign(document.createElement('a'), { href: url, download: nom });
  lien.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function choisirFichier(): Promise<Doc | null> {
  return new Promise((resolve) => {
    const champ = Object.assign(document.createElement('input'), { type: 'file', accept: '.md,.markdown,.txt' });
    champ.onchange = async () => {
      const fichier = champ.files?.[0];
      resolve(fichier ? { path: null, folder: null, name: fichier.name, content: (await fichier.text()).replace(/\r\n/g, '\n') } : null);
    };
    champ.click();
  });
}

export const api = {
  open: (): Promise<Doc | null> => (IN_APP ? invoke<Doc | null>('open_document') : choisirFichier()),

  initial: (): Promise<Doc | null> => (IN_APP ? invoke<Doc | null>('initial_document') : Promise.resolve(null)),

  async save(doc: Doc, saveAs: boolean): Promise<Saved | null> {
    if (!IN_APP) {
      telecharger(doc.name, doc.content, 'text/markdown;charset=utf-8');
      return { path: '', name: doc.name, folder: '' };
    }
    return invoke<Saved | null>('save_document', { path: saveAs ? null : doc.path, suggested: doc.name, content: doc.content });
  },

  async exportHtml(nom: string, html: string): Promise<string | null> {
    if (!IN_APP) {
      telecharger(nom, html, 'text/html;charset=utf-8');
      return nom;
    }
    return invoke<string | null>('export_html', { suggested: nom, html });
  },

  /** Page à imprimer : ouverte dans le navigateur de l'ordinateur, qui propose aussi l'enregistrement en PDF. */
  async print(nom: string, html: string): Promise<void> {
    if (IN_APP) return invoke('print_html', { name: nom, html });
    const url = URL.createObjectURL(new Blob([html], { type: 'text/html;charset=utf-8' }));
    window.open(url, '_blank');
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

  /** Presse-papiers : par le cœur Rust dans l'application (la page n'y a pas accès), par le navigateur sinon. */
  clipboardRead: (): Promise<string> => (IN_APP ? invoke<string>('clipboard_read') : navigator.clipboard.readText()),
  clipboardWrite: (text: string): Promise<void> => (IN_APP ? invoke<void>('clipboard_write', { text }) : navigator.clipboard.writeText(text)),

  openLink(url: string) {
    if (IN_APP) void invoke('open_link', { url }).catch(() => {});
    else window.open(url, '_blank', 'noopener');
  },

  /** Fichier glissé sur la fenêtre, ou ouvert depuis le Finder pendant que Plume tourne (macOS). */
  onIncomingFile(open: (doc: Doc) => void, fail: (message: string) => void): () => void {
    if (!IN_APP) {
      const survol = (event: DragEvent) => event.preventDefault();
      const depot = async (event: DragEvent) => {
        event.preventDefault();
        const fichier = event.dataTransfer?.files?.[0];
        if (fichier) open({ path: null, folder: null, name: fichier.name, content: (await fichier.text()).replace(/\r\n/g, '\n') });
      };
      window.addEventListener('dragover', survol);
      window.addEventListener('drop', depot);
      return () => {
        window.removeEventListener('dragover', survol);
        window.removeEventListener('drop', depot);
      };
    }
    const ouvrir = (path: string) => invoke<Doc>('open_path', { path }).then(open).catch((erreur) => fail(String(erreur)));
    const arrets = [
      getCurrentWebview().onDragDropEvent((event) => {
        if (event.payload.type === 'drop' && event.payload.paths[0]) ouvrir(event.payload.paths[0]);
      }),
      listen<string>('ouvrir-fichier', (event) => ouvrir(event.payload)),
    ];
    return () => arrets.forEach((arret) => void arret.then((fin) => fin()));
  },

  /** Image du document : un chemin relatif se lit dans le dossier du fichier ouvert. */
  imageSource(folder: string | null, src: string): string {
    if (!IN_APP || !folder || /^[a-z][a-z0-9+.-]*:|^\/\/|^#/i.test(src) || src.startsWith('/')) return src;
    const separateur = folder.includes('\\') ? '\\' : '/';
    let chemin: string;
    try {
      chemin = decodeURI(src);
    } catch {
      chemin = src;
    }
    return convertFileSrc(`${folder}${separateur}${chemin.replace(/[\\/]/g, separateur)}`);
  },
};
