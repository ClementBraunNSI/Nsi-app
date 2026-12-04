// Énoncés : Markdown du site, rendu ici puis nettoyé (aucun script, aucun gestionnaire d'événement).
import DOMPurify from 'dompurify';
import { marked } from 'marked';

marked.setOptions({ gfm: true, breaks: false });

/** Un bloc de Markdown (énoncé, pense-bête, indice) : rendu, nettoyé, images du site. */
export function renderMarkdown(markdown: string, site: string): string {
  const html = marked.parse(markdown, { async: false }) as string;
  const clean = DOMPurify.sanitize(html, { USE_PROFILES: { html: true }, FORBID_TAGS: ['style', 'iframe', 'form', 'input'] });
  // Images de l'énoncé : chemins du site.
  return clean.replace(/(<img[^>]+src=")(\/[^"]*)"/g, (_m, start: string, src: string) => `${start}${new URL(src, site).toString()}"`);
}

/** Énoncé brut d'un site plus ancien, sans découpage : le premier titre reprend le nom de l'exercice, déjà affiché. */
export function renderStatement(markdown: string, site: string): string {
  const lines = markdown.split('\n');
  const first = lines.findIndex((line) => line.trim().length > 0);
  if (first >= 0 && lines[first].trim().startsWith('#')) lines.splice(first, 1);
  return renderMarkdown(lines.join('\n'), site);
}
