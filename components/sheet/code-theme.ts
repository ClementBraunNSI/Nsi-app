/**
 * Couleurs du code dans une fiche d'exercices : une couleur par nature de mot, et un fond accordé à la page.
 * Le langage et les thèmes portent leur propre nom : l'éditeur des évaluations et des défis garde les siens.
 */

export const SHEET_PYTHON = "python-fiche";
export const sheetTheme = (dark: boolean) => (dark ? "fiche-sombre" : "fiche-claire");

const KEYWORDS = (
  "and as assert async await break class continue def del elif else except finally for from global if import in is lambda "
  + "nonlocal not or pass raise return try while with yield"
).split(" ");
const CONSTANTS = ["True", "False", "None"];

/** Un nom Python, accents compris. */
const NAME = /[a-zA-Z_\u00C0-\u00FF][\w\u00C0-\u00FF]*/;

type PythonGrammar = { language: any; conf: any };

/**
 * La grammaire Python de Monaco range print, len ou self parmi les mots-clés. Ici, seuls les vrais mots-clés le sont,
 * et un nom suivi d'une parenthèse est une fonction.
 */
export function sheetGrammar(language: any): any {
  const root = (language.tokenizer.root as any[]).filter((rule) => !(Array.isArray(rule) && rule[1]?.cases));
  return {
    ...language,
    keywords: KEYWORDS,
    constants: CONSTANTS,
    tokenizer: {
      ...language.tokenizer,
      root: [
        ...root,
        [new RegExp(`(class)(\\s+)(${NAME.source})`), ["keyword", "white", "function"]],
        [new RegExp(`${NAME.source}(?=\\s*\\()`), { cases: { "@keywords": "keyword", "@constants": "constant", "@default": "function" } }],
        [NAME, { cases: { "@keywords": "keyword", "@constants": "constant", "@default": "identifier" } }],
      ],
    },
  };
}

const WORD_COLORS = [
  { token: "", foreground: "F4F4F5" },
  { token: "keyword", foreground: "F97316", fontStyle: "bold" },
  { token: "operator.sql", foreground: "F97316", fontStyle: "bold" },
  { token: "function", foreground: "9CCBE0" },
  { token: "predefined.sql", foreground: "9CCBE0" },
  { token: "string", foreground: "B9CF8F" },
  { token: "string.sql", foreground: "B9CF8F" },
  { token: "string.escape", foreground: "B9CF8F" },
  { token: "number", foreground: "F3C56B" },
  { token: "constant", foreground: "F3C56B" },
  { token: "comment", foreground: "A39A90", fontStyle: "italic" },
  { token: "tag", foreground: "9CCBE0" },
];

function defineTheme(monaco: any, name: string, background: string, raised: string) {
  monaco.editor.defineTheme(name, {
    base: "vs-dark",
    inherit: true,
    rules: WORD_COLORS,
    colors: {
      "editor.background": background,
      "editor.foreground": "#f4f4f5",
      "editorGutter.background": background,
      "editorCursor.foreground": "#fb923c",
      "editorLineNumber.foreground": "#7c746c",
      "editorLineNumber.activeForeground": "#d6cfc7",
      "editor.lineHighlightBackground": "#ffffff0b",
      "editor.lineHighlightBorder": "#00000000",
      "editor.selectionBackground": "#f9731647",
      "editor.inactiveSelectionBackground": "#f973162b",
      "editor.selectionHighlightBackground": "#ffffff14",
      "editor.wordHighlightBackground": "#ffffff14",
      "editor.wordHighlightStrongBackground": "#ffffff1f",
      "editor.foldBackground": "#00000000",
      "editorIndentGuide.background1": "#ffffff14",
      "editorIndentGuide.activeBackground1": "#ffffff2e",
      "editorBracketMatch.background": "#ffffff1a",
      "editorBracketMatch.border": "#ffffff33",
      "editorWidget.background": raised,
      "editorSuggestWidget.background": raised,
      "editorSuggestWidget.selectedBackground": "#ffffff1a",
      "editorHoverWidget.background": raised,
      "scrollbarSlider.background": "#ffffff1f",
      "scrollbarSlider.hoverBackground": "#ffffff33",
      "scrollbarSlider.activeBackground": "#ffffff40",
      "editorOverviewRuler.border": "#00000000",
    },
  });
}

let ready = false;

/** À appeler avant la création de l'éditeur (`beforeMount`). */
export function prepareMonaco(monaco: any) {
  if (ready) return;
  ready = true;
  defineTheme(monaco, "fiche-claire", "#211b17", "#2c2520");
  defineTheme(monaco, "fiche-sombre", "#1b1d22", "#25282e");
  monaco.languages.register({ id: SHEET_PYTHON });
  const python = monaco.languages.getLanguages().find((entry: { id: string }) => entry.id === "python");
  const load: Promise<PythonGrammar> = Promise.resolve(python?.loader?.());
  load
    .then((grammar) => {
      monaco.languages.setLanguageConfiguration(SHEET_PYTHON, grammar.conf);
      monaco.languages.setMonarchTokensProvider(SHEET_PYTHON, sheetGrammar(grammar.language));
    })
    .catch((error) => console.error("Couleurs du code indisponibles", error));
}

/** Partie à écrire : « ... », seul ou à la place d'une valeur, ou un corps réduit à « pass ». */
const TO_WRITE = /^(?!\s*#)(?:[^"'#]*[^."'\w])?\.\.\.(?![."'\w])|^\s+pass\s*$/;

/**
 * Classes et fonctions fournies par l'exercice, placées avant la partie à écrire et laissées telles quelles par
 * l'élève : l'éditeur les replie à l'ouverture. Numéros de ligne de Monaco (la première est 1), bornes comprises.
 * Sans « ... » ni « pass », les fonctions du départ sont à reprendre : seules les classes placées avant la dernière
 * définition sont repliées.
 */
export function providedBlocks(starter: string, code: string): { start: number; end: number }[] {
  const given = starter.replace(/\r\n/g, "\n").split("\n");
  const written = code.replace(/\r\n/g, "\n").split("\n");
  let limit = given.findIndex((line) => TO_WRITE.test(line));
  const provided = limit < 0 ? /^class / : /^(class|def) /;
  if (limit < 0) given.forEach((line, index) => { if (/^(class|def) /.test(line)) limit = index; });
  // Remonte au début de la classe ou de la fonction à compléter, par-dessus les lignes vides entre ses méthodes.
  while (limit > 0 && /^(\s|$)/.test(given[limit])) limit -= 1;

  const blocks: { start: number; end: number }[] = [];
  for (let from = 0; from < limit; from += 1) {
    if (!provided.test(given[from])) continue;
    let to = from + 1;
    while (to < limit && (given[to].trim() === "" || /^\s/.test(given[to]))) to += 1;
    while (given[to - 1].trim() === "") to -= 1;
    if (to - from > 4 && given.slice(from, to).every((line, k) => written[from + k] === line)) blocks.push({ start: from + 1, end: to });
    from = to - 1;
  }
  return blocks;
}

/** Début du programme qui tient dans des lignes repliées, au-dessus de l'éditeur tactile ; `null` s'il n'y en a pas. */
export function providedHead(starter: string, code: string): { titles: { line: number; text: string }[]; lines: number } | null {
  const blocks = providedBlocks(starter, code);
  const last = blocks[blocks.length - 1];
  if (!last) return null;
  const given = starter.replace(/\r\n/g, "\n").split("\n");
  const written = code.split("\n");
  let lines = last.end;
  while (lines < written.length - 1 && written[lines].trim() === "" && given[lines]?.trim() === "") lines += 1;
  const inBlock = (index: number) => blocks.some((block) => index >= block.start - 1 && index < block.end);
  // Une ligne en dehors des classes (un import, par exemple) resterait cachée : le programme s'affiche alors en entier.
  if (written.slice(0, lines).some((line, index) => line.trim() !== "" && !inBlock(index))) return null;
  return { titles: blocks.map(({ start }) => ({ line: start, text: given[start - 1] })), lines };
}
