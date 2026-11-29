// Rendu du Markdown : marked (syntaxe de GitHub : tableaux, cases à cocher, texte barré), puis DOMPurify, qui
// retire scripts, styles et gestionnaires d'événements. Les images relatives sont lues dans le dossier du document.
import DOMPurify from 'dompurify';
import { marked } from 'marked';

marked.setOptions({ gfm: true, breaks: false });

const INTERDITS = ['style', 'script', 'iframe', 'object', 'embed', 'form', 'button', 'textarea', 'select', 'link', 'meta', 'base'];

export function renderMarkdown(source: string, image?: (src: string) => string): string {
  const html = marked.parse(source, { async: false }) as string;
  const propre = DOMPurify.sanitize(html, { USE_PROFILES: { html: true }, FORBID_TAGS: INTERDITS });
  if (!image) return propre;
  const modele = document.createElement('template');
  modele.innerHTML = propre;
  for (const img of modele.content.querySelectorAll('img')) {
    const src = img.getAttribute('src');
    if (src) img.setAttribute('src', image(src));
    img.setAttribute('loading', 'lazy');
  }
  // Cases à cocher du rendu : affichées, pas cliquables.
  for (const caseACocher of modele.content.querySelectorAll('input')) caseACocher.setAttribute('disabled', '');
  return modele.innerHTML;
}

/** Statistiques du texte, affichées sous l'éditeur. */
export function stats(source: string) {
  const texte = source.trim();
  return {
    mots: texte ? texte.split(/\s+/).length : 0,
    caracteres: source.length,
    lignes: source ? source.split('\n').length : 1,
  };
}

const STYLE_EXPORT = `
:root { color-scheme: light; }
body { margin: 0; background: #f7f4ef; color: #14110e; font: 16px/1.65 "Segoe UI", system-ui, -apple-system, sans-serif; }
main { max-width: 760px; margin: 0 auto; padding: 48px 28px 80px; background: #fffcf8; min-height: 100vh; box-sizing: border-box; }
h1, h2, h3, h4 { line-height: 1.25; margin: 1.6em 0 0.6em; }
h1 { font-size: 2.1em; margin-top: 0; }
h2 { font-size: 1.5em; padding-bottom: 0.3em; border-bottom: 2px solid rgba(234, 88, 12, 0.35); }
a { color: #c2410c; }
code { font-family: "Cascadia Code", Consolas, Menlo, monospace; font-size: 0.92em; background: #f1ece4; padding: 0.12em 0.35em; border-radius: 6px; }
pre { background: #f1ece4; padding: 14px 16px; border-radius: 10px; overflow-x: auto; }
pre code { background: none; padding: 0; }
blockquote { margin: 1em 0; padding: 0.2em 1em; border-left: 4px solid #ea580c; color: #5c564e; background: rgba(234, 88, 12, 0.06); }
table { border-collapse: collapse; margin: 1em 0; }
th, td { border: 1px solid rgba(20, 17, 14, 0.18); padding: 6px 12px; }
th { background: #f1ece4; }
img { max-width: 100%; }
hr { border: 0; border-top: 1px solid rgba(20, 17, 14, 0.2); margin: 2em 0; }
li input[type="checkbox"] { accent-color: #ea580c; margin-right: 0.4em; }
`;

function echapper(texte: string): string {
  return texte.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c] ?? c);
}

/** Page HTML autonome : le rendu et ses styles, sans aucun script. */
export function pageHtml(titre: string, source: string): string {
  return `<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="generator" content="Plume">
<title>${echapper(titre)}</title>
<style>${STYLE_EXPORT}</style>
</head>
<body>
<main>
${renderMarkdown(source)}
</main>
</body>
</html>
`;
}
