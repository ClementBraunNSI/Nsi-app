// Navigateur web : demande les pages au serveur simulé (HTTP sur TCP), puis les images et feuilles de style
// qu'elles citent. La page s'affiche sans aucun JavaScript (règle « script-src 'none' » en tête, comme Pelage) ;
// les liens et les formulaires sont suivis par le navigateur simulé.

import { useEffect, useRef, useState } from 'react';
import { IconeActualiser, IconeAvance, IconeRetour } from '../icons';
import { ecrireUrl, lireUrl, requeteHttp, resoudreLien, type ReponseHttp, type Url } from '../sim/applis/clients';
import type { PropsLogiciel } from './types';

const echapper = (t: string) => t.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

function pageMessage(titre: string, texte: string) {
  return `<!doctype html><meta charset="utf-8"><style>body{font-family:system-ui,sans-serif;color:#14110e;background:#fffcf8;margin:40px;}h1{font-size:20px;color:#c2410c}</style><h1>${echapper(titre)}</h1><p>${echapper(texte)}</p>`;
}

/** Règle de sécurité placée avant tout le reste : aucun script ne s'exécute. */
function proteger(html: string): string {
  const regle = `<meta http-equiv="Content-Security-Policy" content="script-src 'none'; object-src 'none'; base-uri 'none'">`;
  const doctype = /^\s*<!doctype[^>]*>/i.exec(html);
  return doctype ? `${doctype[0]}${regle}${html.slice(doctype[0].length)}` : `${regle}${html}`;
}

type Affichage = { url: string; html: string; etat: string };

export function Navigateur({ hote, sim, noeud, persister }: PropsLogiciel) {
  const config = (noeud.logiciels.navigateur ??= {}) as { accueil?: string };
  const [adresse, setAdresse] = useState(config.accueil ?? '');
  const [affichage, setAffichage] = useState<Affichage | null>(null);
  const [chargement, setChargement] = useState(false);
  const historique = useRef<{ liste: string[]; position: number }>({ liste: [], position: -1 });
  const cadre = useRef<HTMLIFrameElement>(null);
  const requete = useRef(0);

  async function ressource(base: Url, lien: string): Promise<ReponseHttp | null> {
    const url = resoudreLien(base, lien);
    if (!url) return null;
    try {
      return await requeteHttp(hote, url);
    } catch {
      return null;
    }
  }

  /** Les images et feuilles de style de la page, demandées une à une au serveur puis intégrées. */
  async function completer(html: string, base: Url): Promise<string> {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    for (const lien of [...doc.querySelectorAll<HTMLLinkElement>('link[rel~="stylesheet"][href]')]) {
      const r = await ressource(base, lien.getAttribute('href')!);
      if (r && r.statut === 200) {
        const style = doc.createElement('style');
        style.textContent = r.corps;
        lien.replaceWith(style);
      }
    }
    for (const img of [...doc.querySelectorAll<HTMLImageElement>('img[src]')]) {
      const src = img.getAttribute('src')!;
      if (src.startsWith('data:')) continue;
      const r = await ressource(base, src);
      if (r && r.statut === 200) img.setAttribute('src', r.binaire ? `data:${r.entetes['content-type'] ?? 'image/png'};base64,${r.corps}` : `data:image/svg+xml;charset=utf-8,${encodeURIComponent(r.corps)}`);
      else img.removeAttribute('src');
    }
    const doctype = /^\s*<!doctype[^>]*>/i.test(html) ? '<!doctype html>' : '';
    return `${doctype}${doc.documentElement.outerHTML}`;
  }

  async function aller(texte: string, options: { methode?: 'GET' | 'POST'; corps?: string; ajout?: boolean } = {}) {
    const url = lireUrl(texte);
    if (!url) {
      setAffichage({ url: texte, html: pageMessage('Adresse incorrecte', 'Écrire une adresse comme http://www.exemple.fr/ ou une adresse IP.'), etat: 'Adresse incorrecte' });
      return;
    }
    const numero = (requete.current += 1);
    const complete = ecrireUrl(url);
    setAdresse(complete);
    setChargement(true);
    if (options.ajout !== false) {
      const h = historique.current;
      h.liste = [...h.liste.slice(0, h.position + 1), complete];
      h.position = h.liste.length - 1;
    }
    let resultat: Affichage;
    try {
      const reponse = await requeteHttp(hote, url, options.methode ?? 'GET', options.corps ?? '');
      const type = reponse.entetes['content-type'] ?? 'text/html';
      let html: string;
      if (reponse.binaire && type.startsWith('image/')) html = `<!doctype html><body style="margin:0;display:grid;place-items:center;min-height:100vh;background:#222"><img src="data:${type};base64,${reponse.corps}"></body>`;
      else if (type.startsWith('text/html')) html = await completer(reponse.corps, url);
      else html = `<!doctype html><pre style="white-space:pre-wrap;font:13px ui-monospace,monospace;margin:16px">${echapper(reponse.corps)}</pre>`;
      resultat = { url: complete, html, etat: `${reponse.statut} ${reponse.texteStatut} — ${reponse.corps.length} octets` };
    } catch (erreur) {
      resultat = { url: complete, html: pageMessage('Impossible d’afficher la page', `${url.hote} : ${(erreur as Error).message}`), etat: 'Échec' };
    }
    if (numero !== requete.current) return;
    setChargement(false);
    setAffichage(resultat);
    config.accueil = complete;
    persister();
  }

  // Liens et formulaires de la page : suivis dans le navigateur simulé.
  useEffect(() => {
    const iframe = cadre.current;
    if (!iframe || !affichage) return;
    const brancher = () => {
      const doc = iframe.contentDocument;
      if (!doc) return;
      const base = lireUrl(affichage.url);
      doc.addEventListener('click', (e) => {
        const lien = (e.target as Element).closest?.('a[href]');
        if (!lien || !base) return;
        e.preventDefault();
        const href = lien.getAttribute('href')!;
        if (href.startsWith('#')) {
          doc.getElementById(href.slice(1))?.scrollIntoView();
          return;
        }
        const cible = resoudreLien(base, href);
        if (cible) void aller(ecrireUrl(cible));
      });
      doc.addEventListener('submit', (e) => {
        const formulaire = e.target as HTMLFormElement;
        e.preventDefault();
        if (!base) return;
        const donnees = new URLSearchParams(new FormData(formulaire) as unknown as Record<string, string>).toString();
        const action = resoudreLien(base, formulaire.getAttribute('action') || base.chemin.split('?')[0]);
        if (!action) return;
        if ((formulaire.getAttribute('method') ?? 'get').toLowerCase() === 'post') void aller(ecrireUrl(action), { methode: 'POST', corps: donnees });
        else void aller(`${ecrireUrl({ ...action, chemin: action.chemin.split('?')[0] })}?${donnees}`);
      });
    };
    iframe.addEventListener('load', brancher);
    return () => iframe.removeEventListener('load', brancher);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [affichage]);

  const naviguer = (pas: number) => {
    const h = historique.current;
    const p = h.position + pas;
    if (p < 0 || p >= h.liste.length) return;
    h.position = p;
    void aller(h.liste[p], { ajout: false });
  };

  return (
    <div className="logiciel sans-marge">
      <form
        className="navigateur-barre"
        onSubmit={(e) => {
          e.preventDefault();
          void aller(adresse);
        }}
      >
        <button type="button" className="icone" onClick={() => naviguer(-1)} disabled={historique.current.position <= 0} aria-label="Précédente">
          <IconeRetour />
        </button>
        <button type="button" className="icone" onClick={() => naviguer(1)} disabled={historique.current.position >= historique.current.liste.length - 1} aria-label="Suivante">
          <IconeAvance />
        </button>
        <button type="button" className="icone" onClick={() => affichage && void aller(affichage.url, { ajout: false })} disabled={!affichage} aria-label="Actualiser">
          <IconeActualiser />
        </button>
        <input className="texte" value={adresse} onChange={(e) => setAdresse(e.target.value)} placeholder="http://www.exemple.fr/" aria-label="Adresse" spellCheck={false} />
        <button type="submit" className="primaire" disabled={!sim.demarree}>
          Afficher
        </button>
      </form>
      <div className="navigateur-page">
        {affichage ? (
          <iframe ref={cadre} title="Page" sandbox="allow-same-origin allow-scripts" srcDoc={proteger(affichage.html)} />
        ) : (
          <div className="message">Écrire l'adresse d'un serveur web (son nom ou son adresse IP), puis « Afficher ».</div>
        )}
      </div>
      <div className="navigateur-etat">{chargement ? `Chargement de ${adresse}…` : (affichage?.etat ?? 'Prêt')}</div>
    </div>
  );
}
