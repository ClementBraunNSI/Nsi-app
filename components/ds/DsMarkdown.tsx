import ReactMarkdown, { type Options } from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import rehypeHighlight from "rehype-highlight";
import { keepPunctuation, wrapStatementCode } from "../../lib/exercise-sheet";

type Plugins = NonNullable<Options["rehypePlugins"]>;

const REMARK: Plugins = [remarkGfm, remarkMath];
const REHYPE: Plugins = [rehypeKatex, [rehypeHighlight, { detect: false, plainText: ["txt", "text", "console"] }]];
const IN_SHEET: Plugins = [...REHYPE, [wrapStatementCode, { whole: true }], [keepPunctuation, { whole: true }]];

/**
 * Markdown d'un DS (sujet ou correction), avec le rendu des cours : tableaux, formules, blocs de code colorés.
 * Le HTML brut écrit dans le texte n'est pas interprété (comportement par défaut de react-markdown).
 * Utilisable côté serveur (page élève) comme côté navigateur (aperçu de l'admin).
 * `inSheet` : dans l'énoncé d'une fiche (.fiche-corps.ds-prose), sans cadre ; les longues lignes de code y reprennent
 * en retrait.
 */
export function DsMarkdown({ source, inSheet = false }: { source: string; inSheet?: boolean }) {
  const text = <ReactMarkdown remarkPlugins={REMARK} rehypePlugins={inSheet ? IN_SHEET : REHYPE}>{source}</ReactMarkdown>;
  return inSheet ? text : <article className="prose prose-slate max-w-none course-prose ds-prose">{text}</article>;
}
