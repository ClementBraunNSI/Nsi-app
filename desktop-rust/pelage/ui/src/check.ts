// Vérification des défis : la page écrite et la page attendue sont rendues dans deux cadres cachés (sans
// JavaScript), puis comparées balise par balise : nature de la balise, texte, attributs utiles (adresse d'un lien,
// image, classes), puis valeur calculée par le navigateur des propriétés CSS du défi. Peu importe comment la page
// est écrite (« #ea580c » ou « rgb(234, 88, 12) », règle sur h1 ou sur une classe) : seul le résultat compte.
// Le premier écart trouvé est expliqué, avec ce qu'il faut écrire.
import type { Projet } from './content';
import { pageApercu } from './projet';

export type Verdict = { ok: true } | { ok: false; message: string };

const IGNOREES = new Set(['SCRIPT', 'STYLE', 'LINK', 'META', 'TITLE', 'TEMPLATE', 'NOSCRIPT', 'BASE']);

/** Raccourcis développés en propriétés simples, seules lisibles dans le style calculé. */
const DETAIL: Record<string, string[]> = {
  margin: ['margin-top', 'margin-right', 'margin-bottom', 'margin-left'],
  padding: ['padding-top', 'padding-right', 'padding-bottom', 'padding-left'],
  border: ['border-top-width', 'border-top-style', 'border-top-color', 'border-bottom-width', 'border-left-width', 'border-right-width'],
  'border-radius': ['border-top-left-radius', 'border-top-right-radius', 'border-bottom-right-radius', 'border-bottom-left-radius'],
  gap: ['row-gap', 'column-gap'],
  background: ['background-color'],
};

function rendre(projet: Projet): Promise<{ doc: Document; fin: () => void }> {
  return new Promise((resolve, reject) => {
    const cadre = document.createElement('iframe');
    cadre.setAttribute('sandbox', 'allow-same-origin');
    cadre.setAttribute('aria-hidden', 'true');
    cadre.tabIndex = -1;
    // Hors de l'écran mais mis en page : les largeurs calculées sont celles d'une vraie fenêtre.
    Object.assign(cadre.style, { position: 'fixed', left: '-12000px', top: '0', width: '900px', height: '2400px', border: '0', visibility: 'hidden' });
    const minuterie = window.setTimeout(() => {
      cadre.remove();
      reject(new Error('La page met trop de temps à s’afficher.'));
    }, 8000);
    // Le cadre charge d'abord une page vide (about:blank) : seule la page écrite compte.
    cadre.onload = () => {
      if (cadre.contentDocument?.URL !== 'about:srcdoc') return;
      window.clearTimeout(minuterie);
      resolve({ doc: cadre.contentDocument, fin: () => cadre.remove() });
    };
    cadre.srcdoc = pageApercu(projet.html, new Map(Object.entries(projet.feuilles)), null);
    document.body.appendChild(cadre);
  });
}

const propre = (texte: string) => texte.replace(/[  ]/g, ' ').replace(/[’‘]/g, "'").replace(/\s+/g, ' ').trim();

function enfants(element: Element): Element[] {
  return Array.from(element.children).filter((enfant) => !IGNOREES.has(enfant.tagName));
}

function extrait(element: Element): string {
  const texte = propre(element.textContent ?? '');
  return texte.length > 38 ? `${texte.slice(0, 36)}…` : texte;
}

function decrire(element: Element): string {
  const nom = element.tagName.toLowerCase();
  const t = extrait(element);
  const cite = t ? ` « ${t} »` : '';
  if (/^h[1-6]$/.test(nom)) return `le titre <${nom}>${cite}`;
  switch (nom) {
    case 'body':
      return 'la page (<body>)';
    case 'p':
      return `le paragraphe${cite}`;
    case 'ul':
      return 'la liste à puces <ul>';
    case 'ol':
      return 'la liste numérotée <ol>';
    case 'li':
      return `l’élément de liste <li>${cite}`;
    case 'a':
      return `le lien${cite}`;
    case 'img':
      return `l’image « ${element.getAttribute('alt') ?? element.getAttribute('src') ?? ''} »`;
    case 'table':
      return 'le tableau';
    case 'tr':
      return `la ligne de tableau <tr>${cite}`;
    case 'th':
      return `la case d’en-tête <th>${cite}`;
    case 'td':
      return `la case <td>${cite}`;
    case 'strong':
      return `le texte important <strong>${cite}`;
    case 'em':
      return `le texte mis en relief <em>${cite}`;
    default: {
      // Un conteneur se désigne par sa classe plutôt que par tout son texte.
      const classe = element.getAttribute('class');
      if (classe && element.children.length) return `la balise <${nom} class="${classe}">`;
      return `la balise <${nom}>${element.children.length ? '' : cite}`;
    }
  }
}

const majuscule = (texte: string) => texte.charAt(0).toUpperCase() + texte.slice(1);
const dans = (parent: Element) => (parent.tagName === 'BODY' ? '' : ` dans ${decrire(parent)}`);

/** Structure : balises, texte et attributs utiles. */
function comparerStructure(attendu: Element, ecrit: Element): string | null {
  if (attendu.tagName !== ecrit.tagName) {
    return `Ici, il faut ${decrire(attendu)}, et non ${decrire(ecrit)}.`;
  }
  const a = enfants(attendu);
  const e = enfants(ecrit);
  for (let i = 0; i < Math.max(a.length, e.length); i += 1) {
    if (!e[i]) {
      const avant = i > 0 ? `, après ${decrire(a[i - 1])}` : '';
      return `Il manque ${decrire(a[i])}${dans(attendu)}${avant}.`;
    }
    if (!a[i]) return `${majuscule(decrire(e[i]))} est en trop${dans(attendu)}.`;
    if (a[i].tagName !== e[i].tagName) {
      // Une balise oubliée décale les suivantes : le dire plutôt que de comparer les mauvaises paires.
      if (e[i + 1]?.tagName === a[i].tagName && a.length < e.length) return `${majuscule(decrire(e[i]))} est en trop${dans(attendu)}.`;
      if (a[i + 1]?.tagName === e[i].tagName && a.length > e.length) {
        const avant = i > 0 ? `, après ${decrire(a[i - 1])}` : '';
        return `Il manque ${decrire(a[i])}${dans(attendu)}${avant}.`;
      }
    }
    const ecart = comparerStructure(a[i], e[i]);
    if (ecart) return ecart;
  }
  const texteAttendu = propre(attendu.textContent ?? '');
  const texteEcrit = propre(ecrit.textContent ?? '');
  if (texteAttendu !== texteEcrit) {
    return texteEcrit
      ? `${majuscule(decrire(attendu).replace(/ « .*$/, ''))} doit contenir le texte « ${texteAttendu} » ; la page affiche « ${texteEcrit} ».`
      : `${majuscule(decrire(attendu))} est vide : écrire « ${texteAttendu} » entre ses balises.`;
  }
  const nom = attendu.tagName.toLowerCase();
  const attribut = (cle: string, phrase: (valeur: string) => string): string | null => {
    const valeur = attendu.getAttribute(cle);
    if (valeur === null || propre(valeur) === propre(ecrit.getAttribute(cle) ?? '')) return null;
    return phrase(valeur);
  };
  const ecart =
    (nom === 'a' && attribut('href', (href) => `${majuscule(decrire(ecrit))} doit mener à ${href} : href="${href}".`)) ||
    (nom === 'img' && attribut('src', (src) => `${majuscule(decrire(ecrit))} doit afficher le fichier ${src} : src="${src}".`)) ||
    (nom === 'img' && attribut('alt', (alt) => `L’image doit être décrite par « ${alt} » : alt="${alt}".`)) ||
    attribut('id', (id) => `${majuscule(decrire(ecrit))} doit avoir l’identifiant « ${id} » : id="${id}".`);
  if (ecart) return ecart;
  for (const classe of Array.from(attendu.classList)) {
    if (!ecrit.classList.contains(classe)) return `${majuscule(decrire(ecrit))} doit avoir la classe « ${classe} » : class="${classe}".`;
  }
  return null;
}

/** Couleurs en code hexadécimal, comme dans les consignes. */
function lisible(valeur: string): string {
  return valeur
    .replace(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/g, (tout, r, g, b, a) => {
      if (a !== undefined && Number(a) === 0) return 'transparent';
      if (a !== undefined && Number(a) !== 1) return tout;
      return `#${[r, g, b].map((v) => Number(v).toString(16).padStart(2, '0')).join('')}`;
    })
    .trim();
}

/** Règle de la page attendue qui donne la propriété à cette balise : son sélecteur et la valeur écrite. */
function regleSource(element: Element, propriete: string): { selecteur: string; valeur: string } | null {
  let trouvee: { selecteur: string; valeur: string } | null = null;
  for (const feuille of Array.from(element.ownerDocument.styleSheets)) {
    let regles: CSSRuleList;
    try {
      regles = feuille.cssRules;
    } catch {
      continue;
    }
    for (const regle of Array.from(regles)) {
      if (!(regle instanceof element.ownerDocument.defaultView!.CSSStyleRule)) continue;
      const valeur = regle.style.getPropertyValue(propriete);
      if (valeur && element.matches(regle.selectorText)) trouvee = { selecteur: regle.selectorText, valeur };
    }
  }
  return trouvee;
}

function selecteurPour(element: Element): string {
  if (element.id) return `#${element.id}`;
  if (element.classList.length) return `.${element.classList[0]}`;
  return element.tagName.toLowerCase();
}

/** Propriétés CSS : valeurs calculées par le navigateur, balise par balise, dans l'ordre de la page. */
function comparerStyles(attendu: Element, ecrit: Element, proprietes: string[]): string | null {
  const vueA = attendu.ownerDocument.defaultView!;
  const vueE = ecrit.ownerDocument.defaultView!;
  const styleA = vueA.getComputedStyle(attendu);
  const styleE = vueE.getComputedStyle(ecrit);
  for (const propriete of proprietes) {
    const details = DETAIL[propriete] ?? [propriete];
    const different = details.find((detail) => styleA.getPropertyValue(detail) !== styleE.getPropertyValue(detail));
    if (!different) continue;
    const nom = attendu.tagName.toLowerCase();
    if (nom === 'img' && propriete === 'width' && attendu.hasAttribute('width')) {
      return `L’image doit être large de ${attendu.getAttribute('width')} pixels : width="${attendu.getAttribute('width')}".`;
    }
    const source = regleSource(attendu, propriete);
    const valeur = lisible(source?.valeur ?? (details.length === 1 ? styleA.getPropertyValue(propriete) : details.map((d) => styleA.getPropertyValue(d)).join(' ')));
    const actuelle = lisible(styleE.getPropertyValue(different));
    const selecteur = source?.selecteur ?? selecteurPour(attendu);
    const detail = different !== propriete ? ` (${different} vaut ${actuelle})` : ` (valeur actuelle : ${actuelle})`;
    return `${majuscule(decrire(ecrit))} : ${propriete} doit valoir ${valeur}${detail}. Par exemple : ${selecteur} { ${propriete}: ${valeur}; }`;
  }
  const a = enfants(attendu);
  const e = enfants(ecrit);
  for (let i = 0; i < a.length; i += 1) {
    const ecart = comparerStyles(a[i], e[i], proprietes);
    if (ecart) return ecart;
  }
  return null;
}

export async function verifier(cible: Projet, ecrit: Projet, proprietes: string[] = []): Promise<Verdict> {
  const [a, e] = await Promise.all([rendre(cible), rendre(ecrit)]);
  try {
    const ecart = comparerStructure(a.doc.body, e.doc.body) ?? (proprietes.length ? comparerStyles(a.doc.body, e.doc.body, proprietes) : null);
    return ecart ? { ok: false, message: ecart } : { ok: true };
  } finally {
    a.fin();
    e.fin();
  }
}
