// Lecture et écriture du XML des fichiers Office (.xlsx, .docx, .pptx). Ces fichiers sont produits par des logiciels,
// très réguliers : un petit lecteur suffit, sans DOMParser (les tests tournent sans navigateur).

export type Element = { nom: string; attrs: Record<string, string>; enfants: Element[]; texte: string };

const ENTITES: Record<string, string> = { lt: '<', gt: '>', amp: '&', quot: '"', apos: "'" };

export function decoder(texte: string): string {
  return texte.replace(/&(#x[0-9a-fA-F]+|#\d+|\w+);/g, (tout, e: string) => {
    if (e[0] === '#') return String.fromCodePoint(e[1] === 'x' ? parseInt(e.slice(2), 16) : Number(e.slice(1)));
    return ENTITES[e] ?? tout;
  });
}

export const echapper = (texte: string) =>
  texte
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    // Caractères de contrôle interdits en XML 1.0.
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '');

/** Nom sans préfixe d'espace de noms : « x:c » → « c ». */
const local = (nom: string) => nom.slice(nom.indexOf(':') + 1);

export function lireXml(source: string): Element {
  const racine: Element = { nom: '#document', attrs: {}, enfants: [], texte: '' };
  const pile: Element[] = [racine];
  const balise = /<(\/?)([\w:.-]+)((?:\s+[\w:.-]+\s*=\s*(?:"[^"]*"|'[^']*'))*)\s*(\/?)>|<!\[CDATA\[([\s\S]*?)\]\]>|<!--[\s\S]*?-->|<\?[\s\S]*?\?>|<!DOCTYPE[^>]*>/g;
  let dernier = 0;
  let m: RegExpExecArray | null;
  while ((m = balise.exec(source))) {
    const haut = pile[pile.length - 1];
    if (m.index > dernier) haut.texte += decoder(source.slice(dernier, m.index));
    dernier = balise.lastIndex;
    if (m[5] !== undefined) {
      haut.texte += m[5];
      continue;
    }
    if (!m[2]) continue;
    if (m[1] === '/') {
      if (pile.length > 1) pile.pop();
      continue;
    }
    const attrs: Record<string, string> = {};
    const attr = /([\w:.-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g;
    let a: RegExpExecArray | null;
    while ((a = attr.exec(m[3]))) attrs[a[1]] = decoder(a[2] ?? a[3] ?? '');
    const element: Element = { nom: local(m[2]), attrs, enfants: [], texte: '' };
    haut.enfants.push(element);
    if (!m[4]) pile.push(element);
  }
  return racine;
}

/** Attribut sans tenir compte du préfixe (« r:id » se lit avec « id », « r:id » ou « id »). */
export function attr(e: Element | undefined, nom: string): string | undefined {
  if (!e) return undefined;
  if (nom in e.attrs) return e.attrs[nom];
  for (const [k, v] of Object.entries(e.attrs)) if (local(k) === nom) return v;
  return undefined;
}

export const enfant = (e: Element | undefined, nom: string) => e?.enfants.find((x) => x.nom === nom);
export const enfants = (e: Element | undefined, nom: string) => e?.enfants.filter((x) => x.nom === nom) ?? [];

/** Premier descendant portant ce nom (parcours en profondeur). */
export function cherche(e: Element | undefined, nom: string): Element | undefined {
  if (!e) return undefined;
  for (const x of e.enfants) {
    if (x.nom === nom) return x;
    const y = cherche(x, nom);
    if (y) return y;
  }
  return undefined;
}

export function tous(e: Element | undefined, nom: string, liste: Element[] = []): Element[] {
  if (!e) return liste;
  for (const x of e.enfants) {
    if (x.nom === nom) liste.push(x);
    tous(x, nom, liste);
  }
  return liste;
}

/** Texte de l'élément et de ses descendants. */
export function texteDe(e: Element | undefined): string {
  if (!e) return '';
  return e.texte + e.enfants.map(texteDe).join('');
}
