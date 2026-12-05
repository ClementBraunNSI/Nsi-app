// Formules et schémas du rendu, dessinés après coup : le rendu (render.ts) ne contient que leur texte. KaTeX
// (270 Ko) et Mermaid (plusieurs Mo) ne se chargent que si le document en contient, comme Monaco pour les couleurs
// des blocs de code. Les éléments dessinés restent ceux du rendu : l'aperçu peut toujours les remplacer partie par
// partie. La page exportée (ou imprimée) reçoit les formules et schémas déjà dessinés, sans script.
import { pageHtml, renderMarkdown } from './render';

type Theme = 'clair' | 'sombre';

const chargerKatex = () => import('./formules').then((module) => module.katex);
const chargerMermaid = () => import('mermaid').then((module) => module.default);

/** Vrai si `racine` contient une formule pas encore dessinée ou un schéma. */
export const aDessiner = (racine: ParentNode) => racine.querySelector('.formule:not(.rendue), .schema') !== null;

// --- Formules -------------------------------------------------------------------------------------------------

function messageFormule(erreur: unknown): string {
  const texte = erreur instanceof Error ? erreur.message : String(erreur);
  const commande = /Undefined control sequence: (\\[^\s]+)/.exec(texte);
  if (commande) return `Formule illisible : la commande « ${commande[1]} » n’existe pas.`;
  if (/Expected '\}'/.test(texte)) return 'Formule illisible : il manque une accolade fermante « } ».';
  if (/Extra \}|Unexpected '\}'/i.test(texte)) return 'Formule illisible : accolade fermante « } » en trop.';
  if (/Double (superscript|subscript)/.test(texte)) {
    return 'Formule illisible : deux exposants ou deux indices de suite. Les regrouper entre accolades : « x^{2n} ».';
  }
  if (/Expected group after '[\^_]'/.test(texte)) return 'Formule illisible : rien après « ^ » ou « _ ».';
  if (/Expected '\\right'|Missing \\right/.test(texte)) return 'Formule illisible : un « \\left » sans « \\right ».';
  return 'Formule illisible : vérifier la syntaxe.';
}

/** Remplace le texte des formules de `racine` par leur dessin ; une formule illisible reste en texte, en rouge. */
export async function dessinerFormules(racine: ParentNode) {
  const formules = racine.querySelectorAll<HTMLElement>('.formule:not(.rendue)');
  if (!formules.length) return;
  const katex = await chargerKatex();
  for (const formule of formules) {
    const tex = formule.dataset.tex ?? formule.textContent ?? '';
    formule.dataset.tex = tex;
    const centree = formule.classList.contains('centree');
    try {
      formule.innerHTML = katex.renderToString(tex, { displayMode: centree, throwOnError: true, strict: 'ignore' });
      formule.classList.remove('erreur');
      formule.removeAttribute('title');
    } catch (erreur) {
      const message = messageFormule(erreur);
      formule.textContent = tex;
      formule.classList.add('erreur');
      formule.title = message;
      if (centree) formule.append(Object.assign(document.createElement('small'), { textContent: message }));
    }
    formule.classList.add('rendue');
  }
}

// Polices de KaTeX, intégrées à la page exportée quand elle contient une formule (300 Ko environ).
const POLICES = import.meta.glob<string>('../../../node_modules/katex/dist/fonts/*.woff2', { query: '?inline', import: 'default' });

async function stylesFormules(): Promise<string> {
  const [{ default: css }, polices] = await Promise.all([
    import('katex/dist/katex.min.css?raw'),
    Promise.all(Object.entries(POLICES).map(async ([chemin, charger]) => [chemin.slice(chemin.lastIndexOf('/') + 1), await charger()] as const)),
  ]);
  const donnees = new Map(polices);
  // Seule la police woff2 de chaque famille est gardée, en données dans la page.
  return css.replace(/src:url\(fonts\/([^)]+\.woff2)\)[^;}]*/g, (tout, nom: string) => {
    const donnee = donnees.get(nom);
    return donnee ? `src:url(${donnee}) format("woff2")` : tout;
  });
}

// --- Schémas --------------------------------------------------------------------------------------------------

type Dessin = { svg: string } | { erreur: string };

const dessins = new Map<string, Dessin>();
let file: Promise<unknown> = Promise.resolve();
let themeMermaid: Theme | null = null;
let numero = 0;

function messageSchema(erreur: unknown): string {
  const texte = erreur instanceof Error ? erreur.message : String(erreur);
  if (/No diagram type detected|UnknownDiagramError/i.test(texte)) {
    return 'Schéma illisible : la première ligne doit donner le type de schéma (« graph LR », « flowchart TD », « sequenceDiagram », « stateDiagram-v2 »…).';
  }
  const ligne = /on line (\d+)/i.exec(texte) ?? /line:? (\d+)/i.exec(texte);
  return ligne ? `Schéma illisible : vérifier la ligne ${ligne[1]} du schéma.` : 'Schéma illisible : vérifier la syntaxe.';
}

/** Dessin d'un schéma ; Mermaid dessine un schéma à la fois, avec le thème demandé. */
function dessiner(code: string, theme: Theme): Promise<Dessin> {
  const cle = `${theme}\u0000${code}`;
  const connu = dessins.get(cle);
  if (connu) return Promise.resolve(connu);
  const tache = file.then(async (): Promise<Dessin> => {
    const mermaid = await chargerMermaid();
    if (themeMermaid !== theme) {
      mermaid.initialize({
        startOnLoad: false,
        securityLevel: 'strict',
        theme: theme === 'sombre' ? 'dark' : 'default',
        fontFamily: '"Segoe UI", system-ui, -apple-system, sans-serif',
      });
      themeMermaid = theme;
    }
    const id = `plume-schema-${(numero += 1)}`;
    try {
      return { svg: (await mermaid.render(id, code)).svg };
    } catch (erreur) {
      return { erreur: messageSchema(erreur) };
    } finally {
      // Mermaid laisse parfois dans la page l'élément de travail du dessin, ou son message d'erreur.
      document.getElementById(id)?.remove();
      document.getElementById(`d${id}`)?.remove();
    }
  });
  file = tache.catch(() => {});
  return tache.then((dessin) => {
    if (dessins.size > 60) dessins.delete(dessins.keys().next().value!);
    dessins.set(cle, dessin);
    return dessin;
  });
}

/** Dessine les schémas de `racine` qui ne le sont pas encore avec ce thème. */
export async function dessinerSchemas(racine: ParentNode, theme: Theme) {
  const schemas = Array.from(racine.querySelectorAll<HTMLElement>('.schema')).filter((schema) => schema.dataset.theme !== theme);
  for (const schema of schemas) {
    const code = schema.dataset.code ?? (schema.querySelector('code')?.textContent ?? '').replace(/\n$/, '');
    schema.dataset.code = code;
    schema.dataset.theme = theme;
    const dessin = await dessiner(code, theme);
    // Thème changé pendant le dessin : un autre dessin est en route.
    if (schema.dataset.theme !== theme) continue;
    if ('svg' in dessin) {
      schema.innerHTML = dessin.svg;
      schema.classList.remove('erreur');
    } else {
      const bloc = document.createElement('pre');
      bloc.append(Object.assign(document.createElement('code'), { textContent: code }));
      schema.replaceChildren(bloc, Object.assign(document.createElement('p'), { className: 'message', textContent: dessin.erreur }));
      schema.classList.add('erreur');
    }
  }
}

export async function dessinerTout(racine: ParentNode, theme: Theme) {
  await Promise.all([dessinerFormules(racine), dessinerSchemas(racine, theme)]);
}

// --- Page autonome --------------------------------------------------------------------------------------------

// Page d'impression : la boîte d'impression du navigateur s'ouvre une fois les polices prêtes.
const IMPRIMER = "addEventListener('load', () => document.fonts.ready.then(() => setTimeout(() => print(), 150)));";

/** Page HTML du document, formules et schémas dessinés (thème clair). `impression` : la page s'imprime en s'ouvrant. */
export async function pageAutonome(titre: string, source: string, impression = false): Promise<string> {
  const modele = document.createElement('template');
  modele.innerHTML = renderMarkdown(source);
  const contenu = modele.content;
  const avecFormules = contenu.querySelector('.formule') !== null;
  await dessinerTout(contenu, 'clair');
  for (const element of contenu.querySelectorAll<HTMLElement>('.formule, .schema')) {
    for (const attribut of ['data-tex', 'data-code', 'data-theme']) element.removeAttribute(attribut);
    element.classList.remove('rendue');
  }
  return pageHtml(titre, modele.innerHTML, { styles: avecFormules ? await stylesFormules() : '', script: impression ? IMPRIMER : '' });
}
