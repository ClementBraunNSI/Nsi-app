/**
 * Bibliothèque d'un projet (`bibliotheque: foxmon_regles` dans l'en-tête du cours).
 *
 * Chaque exercice Python d'un projet « fournit » les fonctions définies dans sa correction. Dans les exercices
 * suivants, ces fonctions ne sont plus recopiées dans l'éditeur : elles arrivent dans un fichier
 * `foxmon_regles.py`, écrit à côté du programme (comme un <Fichier>), et le code de départ commence par
 * `from foxmon_regles import *`. Pour un élève, le fichier est fait de SON code des exercices réussis ;
 * une fonction d'un exercice pas encore réussi est remplacée par un message qui renvoie vers cet exercice.
 *
 * Module JavaScript pur : utilisé par le site (lib/exercise-catalog.ts, lib/project-library-server.ts)
 * et par scripts/audit-exercises.mjs.
 */

const STRING_START = /^(?:[rRbBuUfF]{0,2})("""|'''|"|')/;

/**
 * Découpe un programme en instructions de premier niveau. Une instruction commence en colonne 0, hors d'une
 * chaîne, d'une parenthèse ouverte ou d'une ligne prolongée par `\`. Les décorateurs restent avec leur fonction.
 * @param {string} source
 * @returns {{ kind: 'def' | 'class' | 'import' | 'assign' | 'other', name: string, text: string, importsFrom?: string }[]}
 */
export function topLevelBlocks(source) {
  const lines = String(source || '').replace(/\r\n?/g, '\n').split('\n');
  /** @type {{ start: number, lines: string[] }[]} */
  const statements = [];
  let depth = 0;
  /** @type {string | null} */
  let openString = null;
  let continued = false;
  let pendingDecorators = /** @type {string[]} */ ([]);

  for (const line of lines) {
    const atTop = depth === 0 && openString === null && !continued;
    if (atTop && line.trim() !== '' && !/^\s/.test(line) && !line.startsWith('#')) {
      if (line.startsWith('@')) {
        pendingDecorators.push(line);
      } else {
        statements.push({ start: 0, lines: [...pendingDecorators, line] });
        pendingDecorators = [];
      }
    } else if (statements.length > 0 && pendingDecorators.length === 0) {
      statements[statements.length - 1].lines.push(line);
    }
    // Avance dans la ligne : chaînes, commentaires, parenthèses.
    let i = 0;
    continued = false;
    while (i < line.length) {
      if (openString !== null) {
        if (line[i] === '\\') { i += 2; continue; }
        if (line.startsWith(openString, i)) { i += openString.length; openString = null; continue; }
        i += 1;
        continue;
      }
      const ch = line[i];
      if (ch === '#') break;
      const rest = line.slice(i);
      // Un préfixe (f, r, b…) n'en est un qu'en début de mot : « elif "x" » n'a pas de préfixe.
      const match = i > 0 && /\w/.test(line[i - 1]) ? rest.match(/^("""|'''|"|')/) : rest.match(STRING_START);
      if (match) {
        const quote = match[1];
        i += match[0].length;
        openString = quote;
        // Une chaîne simple non fermée en fin de ligne s'arrête là (erreur de syntaxe de l'élève).
        continue;
      }
      if ('([{'.includes(ch)) depth += 1;
      else if (')]}'.includes(ch)) depth = Math.max(0, depth - 1);
      else if (ch === '\\' && i === line.length - 1) continued = true;
      i += 1;
    }
    if (openString === '"' || openString === "'") openString = null;
  }

  return statements.map(({ lines: body }) => {
    // Lignes vides et commentaires en colonne 0 après le bloc : ils annoncent la suite, pas ce bloc.
    while (body.length > 1 && (body[body.length - 1].trim() === '' || body[body.length - 1].startsWith('#'))) body.pop();
    const text = body.join('\n');
    const first = body.find((l) => !l.startsWith('@')) ?? '';
    let m = first.match(/^(?:async\s+)?def\s+([A-Za-z_]\w*)/);
    if (m) return { kind: 'def', name: m[1], text };
    m = first.match(/^class\s+([A-Za-z_]\w*)/);
    if (m) return { kind: 'class', name: m[1], text };
    m = first.match(/^from\s+([\w.]+)\s+import\b/);
    if (m) return { kind: 'import', name: '', text, importsFrom: m[1] };
    if (/^import\s+[\w.]/.test(first)) return { kind: 'import', name: '', text };
    m = first.match(/^([A-Za-z_]\w*)\s*(?::[^=]*)?=(?!=)/);
    if (m) return { kind: 'assign', name: m[1], text };
    return { kind: 'other', name: '', text };
  });
}

/** Constante de module (TUILES, DIRECTIONS) : gardée avec les fonctions qui s'en servent. */
function isConstant(name) {
  return /^[A-Z][A-Z0-9_]*$/.test(name);
}

/**
 * Noms qu'un exercice fournit : les fonctions et classes définies dans sa correction, et ses constantes.
 * @param {string} code
 */
export function providedNames(code) {
  return topLevelBlocks(code)
    .filter((b) => b.kind === 'def' || b.kind === 'class' || (b.kind === 'assign' && isConstant(b.name)))
    .map((b) => b.name);
}

/**
 * Ce qu'on garde d'un programme pour la bibliothèque : ses imports (sauf celui de la bibliothèque elle-même),
 * les fonctions qu'il fournit, ses fonctions d'aide (noms qu'aucun exercice du projet ne fournit) et ses constantes.
 * Les essais, les affichages et les variables de test restent dans l'exercice.
 * @param {string} source
 * @param {string[]} names noms fournis par l'exercice
 * @param {Set<string>} projectNames tous les noms fournis par les exercices du projet
 * @param {string} moduleName
 */
export function extractForLibrary(source, names, projectNames, moduleName) {
  const wanted = new Set(names);
  const imports = [];
  const blocks = [];
  for (const block of topLevelBlocks(source)) {
    if (block.kind === 'import') {
      if (block.importsFrom !== moduleName && !new RegExp(`^import\\s+${moduleName}\\b`).test(block.text)) imports.push(block.text.trim());
    } else if (block.kind === 'def' || block.kind === 'class') {
      if (wanted.has(block.name) || !projectNames.has(block.name)) blocks.push(block.text);
    } else if (block.kind === 'assign' && isConstant(block.name)) {
      blocks.push(block.text);
    }
  }
  return { imports, blocks };
}

function stub(name, label) {
  if (isConstant(name)) return `${name} = None  # pas encore validé : exercice « ${label} »`;
  return [
    `def ${name}(*args, **kwargs):`,
    `    raise NotImplementedError("${name} n'est pas encore dans ta bibliothèque : réussir d'abord l'exercice « ${label.replace(/"/g, "'")} ».")`,
  ].join('\n');
}

/**
 * Texte du fichier bibliothèque.
 * `editable` : copie que l'élève garde et modifie (lecteur pygame), et non fichier réécrit à chaque exécution.
 * @param {{ moduleName: string, title: string, entries: { label: string, names: string[], source: string | null }[], projectNames?: Set<string>, reference?: boolean, editable?: boolean }} input
 */
export function buildLibraryModule({ moduleName, title, entries, projectNames, reference = false, editable = false }) {
  const allNames = projectNames ?? new Set(entries.flatMap((entry) => entry.names));
  const imports = [];
  const parts = [];
  for (const entry of entries) {
    if (entry.names.length === 0) continue;
    const head = `# ---------- ${entry.label} ----------`;
    if (entry.source === null) {
      parts.push([head, '# Pas encore réussi.', ...entry.names.map((name) => stub(name, entry.label))].join('\n'));
      continue;
    }
    const extracted = extractForLibrary(entry.source, entry.names, allNames, moduleName);
    for (const line of extracted.imports) if (!imports.includes(line)) imports.push(line);
    const found = new Set(topLevelBlocks(extracted.blocks.join('\n\n')).map((b) => b.name));
    const missing = entry.names.filter((name) => !found.has(name));
    parts.push([head, ...extracted.blocks, ...missing.map((name) => stub(name, entry.label))].join('\n\n'));
  }
  const header = [
    '"""',
    `${title} : ${reference ? 'les fonctions des exercices précédents (version de référence).' : 'tes fonctions, prises dans tes exercices réussis.'}`,
    '',
    ...(editable
      ? ['Copie prise dans les exercices du site : elle peut être modifiée et complétée ici.']
      : ['Ce fichier est écrit par le site à chaque exécution : le modifier ici ne sert à rien.',
        'Pour changer une fonction, refaire et réussir à nouveau son exercice.']),
    '"""',
  ].join('\n');
  return [header, imports.join('\n'), ...parts].filter((part) => part.trim() !== '').join('\n\n\n') + '\n';
}
