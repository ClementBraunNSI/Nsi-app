// Logiciels clients : requêtes HTTP du navigateur, relève POP3 et envoi SMTP du client de messagerie.

import type { Hote } from '../hote';
import { envoyerSmtp, lireJusquAuPoint } from './serveurs';

export type ReponseHttp = { statut: number; texteStatut: string; entetes: Record<string, string>; corps: string; binaire: boolean; url: string };

export type Url = { hote: string; port: number; chemin: string };

/** « http://www.exemple.fr:8080/page.html », « www.exemple.fr/page.html » ou « 192.168.0.10 ». */
export function lireUrl(texte: string): Url | null {
  const sansSchema = texte.trim().replace(/^http:\/\//i, '');
  if (!sansSchema || /^[a-z]+:\/\//i.test(sansSchema)) return null;
  const barre = sansSchema.indexOf('/');
  const autorite = barre < 0 ? sansSchema : sansSchema.slice(0, barre);
  const chemin = barre < 0 ? '/' : sansSchema.slice(barre);
  const [hote, port] = autorite.split(':');
  if (!hote) return null;
  return { hote, port: port ? Number(port) || 80 : 80, chemin };
}

export const ecrireUrl = (url: Url) => `http://${url.hote}${url.port === 80 ? '' : `:${url.port}`}${url.chemin}`;

/** Adresse d'un lien de la page (relatif ou absolu), à partir de l'adresse de la page. */
export function resoudreLien(base: Url, lien: string): Url | null {
  if (/^http:\/\//i.test(lien)) return lireUrl(lien);
  if (/^[a-z]+:/i.test(lien)) return null;
  if (lien.startsWith('//')) return lireUrl(lien.slice(2));
  const [cheminLien, requete] = lien.split('?');
  let chemin: string;
  if (cheminLien.startsWith('/')) chemin = cheminLien;
  else {
    const dossier = base.chemin.split('?')[0].replace(/[^/]*$/, '');
    chemin = `${dossier}${cheminLien}`;
  }
  const parties: string[] = [];
  for (const p of chemin.split('/')) {
    if (p === '..') parties.pop();
    else if (p !== '.' && p !== '') parties.push(p);
  }
  const final = `/${parties.join('/')}${chemin.endsWith('/') && parties.length ? '/' : ''}${requete !== undefined ? `?${requete}` : ''}`;
  return { ...base, chemin: final };
}

export async function requeteHttp(hote: Hote, url: Url, methode: 'GET' | 'POST' = 'GET', corps = ''): Promise<ReponseHttp> {
  const ip = await hote.resoudre(url.hote);
  const connexion = await hote.tcp.connecter(ip, url.port);
  try {
    const lignes = [`${methode} ${encodeURI(decodeURI(url.chemin))} HTTP/1.1`, `Host: ${url.hote}`, 'User-Agent: Terrier', 'Connection: close'];
    if (methode === 'POST') lignes.push('Content-Type: application/x-www-form-urlencoded', `Content-Length: ${corps.length}`);
    await connexion.envoyer(`${lignes.join('\r\n')}\r\n\r\n${methode === 'POST' ? corps : ''}`);
    const statut = await connexion.lireLigne(20_000);
    if (!statut) throw new Error('Le serveur a fermé la connexion sans répondre.');
    const [, code = '0', ...texte] = statut.split(' ');
    const entetes: Record<string, string> = {};
    for (;;) {
      const ligne = await connexion.lireLigne(20_000);
      if (ligne === null || ligne === '') break;
      const i = ligne.indexOf(':');
      if (i > 0) entetes[ligne.slice(0, i).trim().toLowerCase()] = ligne.slice(i + 1).trim();
    }
    const longueur = Number(entetes['content-length']);
    let contenu = '';
    if (Number.isFinite(longueur)) contenu = await connexion.lireOctets(longueur, 60_000);
    else
      for (;;) {
        const morceau = await connexion.recevoir(20_000).catch(() => null);
        if (morceau === null) break;
        contenu += morceau;
      }
    return {
      statut: Number(code),
      texteStatut: texte.join(' '),
      entetes,
      corps: contenu,
      binaire: entetes['content-transfer-encoding'] === 'base64',
      url: ecrireUrl(url),
    };
  } finally {
    await connexion.fermer();
  }
}

// --- Messagerie ----------------------------------------------------------------------------------------------

export type CompteClient = {
  nom: string;
  adresse: string;
  serveurPop3: string;
  portPop3: number;
  serveurSmtp: string;
  portSmtp: number;
  utilisateur: string;
  motDePasse: string;
};

export type Courriel = { de: string; pour: string; copie: string; objet: string; date: string; corps: string };

/** Message au format texte (en-têtes, ligne vide, corps). */
export function composer(c: Courriel): string {
  const entetes = [`From: ${c.de}`, `To: ${c.pour}`];
  if (c.copie.trim()) entetes.push(`Cc: ${c.copie}`);
  entetes.push(`Subject: ${c.objet}`, `Date: ${c.date}`);
  return `${entetes.join('\n')}\n\n${c.corps}`;
}

export function analyser(brut: string): Courriel {
  const texte = brut.replace(/\r\n/g, '\n');
  const coupure = texte.indexOf('\n\n');
  const tete = coupure < 0 ? texte : texte.slice(0, coupure);
  const corps = coupure < 0 ? '' : texte.slice(coupure + 2);
  const champs: Record<string, string> = {};
  for (const ligne of tete.split('\n')) {
    const i = ligne.indexOf(':');
    if (i > 0) champs[ligne.slice(0, i).trim().toLowerCase()] = ligne.slice(i + 1).trim();
  }
  return { de: champs.from ?? '', pour: champs.to ?? '', copie: champs.cc ?? '', objet: champs.subject ?? '(sans objet)', date: champs.date ?? '', corps };
}

export const adressesDe = (liste: string) =>
  liste
    .split(/[,;]/)
    .map((a) => a.trim())
    .filter(Boolean);

export async function envoyerCourriel(hote: Hote, compte: CompteClient, c: Courriel, copieCachee: string) {
  const destinataires = [...adressesDe(c.pour), ...adressesDe(c.copie), ...adressesDe(copieCachee)];
  if (!destinataires.length) throw new Error('Aucun destinataire.');
  await envoyerSmtp(hote, compte.serveurSmtp, compte.adresse, destinataires, composer(c));
}

/** Relève la boîte (POP3) : messages récupérés puis effacés du serveur. */
export async function releverCourriels(hote: Hote, compte: CompteClient): Promise<string[]> {
  const ip = await hote.resoudre(compte.serveurPop3);
  const connexion = await hote.tcp.connecter(ip, Number(compte.portPop3) || 110);
  const commande = async (texte: string) => {
    await connexion.envoyer(`${texte}\r\n`);
    const ligne = await connexion.lireLigne(15_000);
    if (!ligne?.startsWith('+OK')) throw new Error(ligne?.replace(/^-ERR\s*/, '') || 'Pas de réponse du serveur POP3.');
    return ligne;
  };
  try {
    const accueil = await connexion.lireLigne(15_000);
    if (!accueil?.startsWith('+OK')) throw new Error('Le serveur POP3 ne répond pas.');
    await commande(`USER ${compte.utilisateur}`);
    await commande(`PASS ${compte.motDePasse}`);
    const stat = await commande('STAT');
    const nombre = Number(stat.split(' ')[1]) || 0;
    const messages: string[] = [];
    for (let i = 1; i <= nombre; i += 1) {
      await commande(`RETR ${i}`);
      messages.push(await lireJusquAuPoint(connexion));
      await commande(`DELE ${i}`);
    }
    await commande('QUIT');
    return messages;
  } finally {
    await connexion.fermer();
  }
}
