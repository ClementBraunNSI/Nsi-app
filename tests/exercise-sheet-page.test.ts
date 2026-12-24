import fs from 'node:fs';
import path from 'node:path';
import matter from 'gray-matter';
import { describe, expect, it } from 'vitest';
import {
  codeHang,
  firstPractice,
  frameExamples,
  groupEntries,
  introLabel,
  keepPunctuation,
  levelTint,
  prepareStatements,
  readEntries,
  repeatsTitle,
  splitExerciseLabel,
  splitSheetPage,
  wrapStatementCode,
} from '../lib/exercise-sheet';
import { stripHiddenExerciseBlocks } from '../lib/exercise-statement';

const contentDir = path.join(process.cwd(), 'content');
const sheets = (fs.readdirSync(contentDir, { recursive: true }) as string[])
  .filter((file) => /\.mdx?$/.test(file))
  .map((file) => ({ file, content: matter(fs.readFileSync(path.join(contentDir, file), 'utf8')).content.replace(/\r\n/g, '\n') }))
  .filter(({ content }) => content.includes('<ExerciseTabs'));
const read = (file: string) => sheets.find((sheet) => sheet.file.replace(/\\/g, '/') === file)!.content;

describe('exercise names', () => {
  it('splits a label into number and title', () => {
    expect(splitExerciseLabel('2.4 [Facile] - Moyenne de trois notes')).toEqual({ number: '2.4', title: 'Moyenne de trois notes' });
    expect(splitExerciseLabel('1.1 [Variables] - Aire')).toEqual({ number: '1.1', title: 'Aire' });
    expect(splitExerciseLabel('Tri par Sélection')).toEqual({ number: '', title: 'Tri par Sélection' });
    expect(splitExerciseLabel('Introduction & Rappels [Introduction]')).toEqual({ number: '', title: 'Introduction & Rappels' });
  });

  it('numbers the exercises of a sheet without numbers, but not its instructions', () => {
    const plain = readEntries([
      { id: 'a', label: 'Avant de commencer', type: 'lecture' },
      { id: 'b', label: 'Charger la table', type: 'python' },
      { id: 'c', label: 'Conclure', type: 'autre' },
    ]);
    expect(plain.map((entry) => [entry.number, entry.reading])).toEqual([['', true], ['1', false], ['2', false]]);
    const mixed = readEntries([
      { id: 'a', label: 'Partie 1 - Hachage', type: 'lecture' },
      { id: 'b', label: '1.1 - Premier hash', type: 'python' },
    ]);
    expect(mixed.map((entry) => entry.number)).toEqual(['', '1.1']);
  });

  it('orders the levels, then the themes, and names a single guessed level', () => {
    const entries = readEntries([
      { id: 'c', label: '3.1 [Moyen] - C', type: 'python' },
      { id: 'a', label: '0.1 [Pas à pas] - A', type: 'python' },
      { id: 'b', label: '2.1 [Boucles] - B', type: 'python' },
    ]);
    expect(groupEntries(entries).map((group) => group.name)).toEqual(['Pas à pas', 'Moyen', 'Boucles']);
    expect(groupEntries(readEntries([{ id: 'x', label: 'Tri par insertion', type: 'python' }])).map((group) => group.name)).toEqual(['Exercices']);
    expect(groupEntries(readEntries([{ id: 'x', label: '1.1 [Introduction] - X', type: 'python' }])).map((group) => group.name)).toEqual(['Introduction']);
  });

  it('starts on the first exercise left to do', () => {
    const entries = readEntries([
      { id: 'lire', label: 'Avant de commencer', type: 'lecture' },
      { id: 'a', label: 'A', type: 'python' },
      { id: 'b', label: 'B', type: 'python' },
    ]);
    expect(firstPractice(entries, new Set())).toBe('a');
    expect(firstPractice(entries, new Set(['a']))).toBe('b');
    expect(firstPractice(entries, new Set(['a', 'b']))).toBe('a');
    expect(firstPractice(entries, new Set(), (id) => id === 'a')).toBe('b');
  });

  it('spreads the colours from the first level to the last', () => {
    const share = (index: number) => {
      const [, from, , percent] = levelTint(index, 7)['--nc'].match(/--lvl-(\d)\), var\(--lvl-(\d)\) (\d+)%/)!;
      return Number(from) + Number(percent) / 100;
    };
    const values = [0, 1, 2, 3, 4, 5, 6].map(share);
    expect(values).toEqual([...values].sort((a, b) => a - b));
    expect(new Set(values).size).toBe(7);
    expect(levelTint(0, 1)['--nt']).toBe('var(--lvl-1-on)');
    expect(levelTint(6, 7)['--nt']).toBe('var(--lvl-4-on)');
  });
});

describe('statements', () => {
  it('spots a heading that only repeats the exercise title', () => {
    expect(repeatsTitle('Compte à rebours', 'Compte à rebours')).toBe(true);
    expect(repeatsTitle('Exercice 1.1 [Facile] : Calcul de la moyenne', 'Calcul de moyenne')).toBe(true);
    expect(repeatsTitle('Introduction <Renards n="1" /> - Lire un CSV', 'Lire un CSV')).toBe(true);
    expect(repeatsTitle('Exercice 2 : Circuits vers équations', 'Équations')).toBe(false);
    expect(repeatsTitle('Contexte : la bibliothèque', 'Bibliothèque : tout voir')).toBe(false);
  });

  it('frames the example alone when a rule follows it', () => {
    const text = 'Écrire `f`.\n\nExemple : `f(2)` renvoie `4`.\n\nContrainte : sans `**`.';
    expect(frameExamples(text)).toBe('Écrire `f`.\n\n<Exemple>\n\nExemple : `f(2)` renvoie `4`.\n\n</Exemple>\n\n\nContrainte : sans `**`.');
  });

  it('keeps the code, table or list announced by the example with it', () => {
    const inside = (text: string) => frameExamples(text).match(/<Exemple>\n\n([\s\S]*?)\n\n<\/Exemple>/)?.[1];
    expect(inside('Exemples :\n\n- `f(1)` ;\n- `f(2)`.\n\nSuite.')).toBe('Exemples :\n\n- `f(1)` ;\n- `f(2)`.');
    expect(inside('**Exemple**\n\n```python\nf(1)\n\nf(2)\n```\n\nSuite.')).toBe('**Exemple**\n\n```python\nf(1)\n\nf(2)\n```');
    expect(inside('Exemple :\n\n| a |\n|---|\n| 1 |\n\nSuite.')).toBe('Exemple :\n\n| a |\n|---|\n| 1 |');
    expect(inside('Exemple pour 3 : `3`.\n\n- une consigne')).toBe('Exemple pour 3 : `3`.');
  });

  it('leaves the notes, the hints and the code untouched', () => {
    const aids = '<PostIt>\n\nExemple : `x`.\n\n</PostIt>\n\n<Indices>\n<Indice>\n\nExemple : `y`.\n\n</Indice>\n</Indices>';
    expect(frameExamples(aids)).toBe(aids);
    const code = '```text\n\nExemple : z\n\n```';
    expect(frameExamples(code)).toBe(code);
  });

  it('continues a long line of code under its comment, or a little further', () => {
    expect(codeHang('print(sortis.defiler())   # 3 : le premier')).toEqual({ start: 2, comment: 'print(sortis.defiler())   # '.length });
    expect(codeHang('    # Test : indice_min([5, 2])')).toEqual({ start: 6, comment: 6 });
    expect(codeHang('    int total = 0; // le total')).toEqual({ start: 6, comment: '    int total = 0; // '.length });
    expect(codeHang('    SINON descendre jusqu\'à une place libre')).toEqual({ start: 6, comment: 0 });
    expect(codeHang('print("# pas un commentaire", "https://exemple.fr")')).toEqual({ start: 2, comment: 0 });
    expect(codeHang('#include <stdio.h>')).toEqual({ start: 2, comment: 0 });
    expect(codeHang('')).toEqual({ start: 2, comment: 0 });
    expect(codeHang('>>> valeur_calibration("ab3cd7ef")')).toEqual({ start: 4, comment: 0 });
  });

  it('splits the code of the statements only, without changing its text', () => {
    const pre = (value: string) => ({ type: 'element', tagName: 'pre', children: [{ type: 'element', tagName: 'code', properties: { className: ['language-python'] }, children: [{ type: 'text', value }] }] });
    const long = 'p = Pile()\n\nprint(sortis.defiler())   # 3 : le premier élément\n';
    const statement = { type: 'mdxJsxFlowElement', name: 'Enonce', children: [{ type: 'element', tagName: 'ul', children: [pre(long)] }, pre('p = Pile()\n')] };
    const course = pre(long);
    wrapStatementCode()({ type: 'root', children: [course, statement] });

    const text = (node: { value?: string; children?: unknown[] }): string => node.value ?? (node.children ?? []).map((child) => text(child as typeof node)).join('');
    const code = (statement.children[0].children[0] as ReturnType<typeof pre>).children[0];
    expect(code.properties.className).toEqual(['language-python', 'fiche-lignes']);
    expect(code.children).toHaveLength(5);
    expect(text(code)).toBe(long.trimEnd());
    expect(statement.children[1]).toEqual(pre('p = Pile()\n'));
    expect(course).toEqual(pre(long));
  });

  it('repeats a colour that runs over several lines, and leaves the text as it is', () => {
    type Node = { type: string; tagName?: string; value?: string; properties?: Record<string, unknown>; children?: Node[] };
    const word = (value: string): Node => ({ type: 'text', value });
    const colour = (name: string, value: string): Node => ({ type: 'element', tagName: 'span', properties: { className: [name] }, children: [word(value)] });
    const code: Node = {
      type: 'element',
      tagName: 'code',
      children: [colour('hljs-keyword', 'def'), word(' lire_les_mesures_du_jour(station):\n    '), colour('hljs-string', '"""Lit les mesures.\n\n    Une par ligne."""'), word('\n')],
    };
    wrapStatementCode({ whole: true })({ type: 'root', children: [{ type: 'element', tagName: 'pre', children: [code] }] });

    const text = (node: Node): string => node.value ?? (node.children ?? []).map(text).join('');
    const lines = code.children!.filter((node) => node.tagName === 'span');
    expect(lines.map(text)).toEqual(['def lire_les_mesures_du_jour(station):', '    """Lit les mesures.', '', '    Une par ligne."""']);
    expect(lines.map((line) => line.children!.map((child) => child.properties?.className?.toString() ?? ''))).toEqual([['hljs-keyword', ''], ['', 'hljs-string'], [], ['hljs-string']]);
    expect(text(code)).toBe('def lire_les_mesures_du_jour(station):\n    """Lit les mesures.\n\n    Une par ligne."""');
  });

  it('keeps the French punctuation with its word, outside code and formulas', () => {
    type Node = { type: string; name?: string; tagName?: string; value?: string; properties?: Record<string, unknown>; children?: Node[] };
    const word = (value: string): Node => ({ type: 'text', value });
    const tag = (tagName: string, value: string, properties: Record<string, unknown> = {}): Node => ({ type: 'element', tagName, properties, children: [word(value)] });
    const children = () => [word('Que vaut « b » : 3 ou 4 ? Voir '), tag('code', 'x if a else y ; « b »'), tag('strong', 'ici'), word(' : oui'), tag('span', 'f : x', { className: ['katex'] })];
    const outside: Node = { type: 'element', tagName: 'p', children: children() };
    const statement: Node = { type: 'mdxJsxFlowElement', name: 'Enonce', children: [{ type: 'element', tagName: 'p', children: children() }] };
    keepPunctuation()({ type: 'root', children: [outside, statement] });

    const text = (node: Node): string => node.value ?? (node.children ?? []).map(text).join('');
    expect(text(outside)).toBe('Que vaut « b » : 3 ou 4 ? Voir x if a else y ; « b »ici : ouif : x');
    expect(text(statement)).toBe('Que vaut «\u00a0b\u00a0»\u00a0: 3 ou 4\u00a0? Voir x if a else y ; « b »ici\u00a0: ouif : x');
  });

  it('loses no text of the real sheets', () => {
    for (const { file, content } of sheets) {
      const source = stripHiddenExerciseBlocks(content);
      const bare = (text: string) => text.split('\n').map((line) => line.trim()).filter((line) => line && !/^<\/?Exemple>$/.test(line));
      const ready = bare(prepareStatements(source));
      const removed = [...bare(source)];
      for (const line of ready) {
        const at = removed.indexOf(line);
        expect(at, `${file} : ${line}`).toBeGreaterThanOrEqual(0);
        removed.splice(at, 1);
      }
      expect(removed.filter((line) => !/^#{1,6}\s/.test(line)), file).toEqual([]);
      const opened = prepareStatements(source).match(/<Exemple>/g)?.length ?? 0;
      expect(prepareStatements(source).match(/<\/Exemple>/g)?.length ?? 0).toBe(opened);
    }
  });
});

describe('page of a sheet', () => {
  it('gives the whole page to an exercise sheet', () => {
    const page = splitSheetPage(read('3/structures_lineaires_exercices.md'), { kind: 'exercices' })!;
    expect(page.tabs.startsWith('<ExerciseTabs')).toBe(true);
    expect(page.tabs.endsWith('</ExerciseTabs>')).toBe(true);
    expect(page.intro).toContain('## Les classes de la fiche');
    expect(introLabel(page.intro, 'exercices')).toBe('Rappels');
    expect(page.after).toBe('');
    expect(splitSheetPage(read('1/tp_python_localisation.md'), { kind: 'tp' })?.after).not.toBe('');
  });

  it('keeps the page of a course, of a project and of a sheet with widgets', () => {
    expect(splitSheetPage(read('3/structures_lineaires.md'), { kind: 'cours' })).toBeNull();
    expect(splitSheetPage(read('3/reseaux_routage.md'), { kind: 'cours' })).toBeNull();
    expect(splitSheetPage(read('2/projet_foxmon.md'), { kind: 'projet' })).toBeNull();
    expect(splitSheetPage(read('2/python_exercices_specifications.md'), { kind: 'exercices' })).toBeNull();
    expect(splitSheetPage(read('3/structures_lineaires_exercices.md'), { kind: 'exercices', stepped: true })).toBeNull();
  });

  it('forgets nothing when it splits a page', () => {
    const packed = (text: string) => text.replace(/\s+/g, '');
    for (const { file, content } of sheets) {
      const page = splitSheetPage(content, { kind: 'exercices' });
      if (page) expect(packed(page.intro + page.tabs + page.after), file).toBe(packed(content.replace(/^\s*#\s+[^\n]*\n/, '')));
    }
  });
});
