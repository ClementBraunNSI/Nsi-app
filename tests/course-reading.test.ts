import fs from 'fs';
import path from 'path';
import { compile } from '@mdx-js/mdx';
import matter from 'gray-matter';
import rehypeHighlight from 'rehype-highlight';
import rehypeKatex from 'rehype-katex';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import { describe, expect, it } from 'vitest';
import { transformAdmonitions } from '../lib/admonition-utils';
import { readingEncadreType, splitIntoParts, transformEncadres, wantsParts } from '../lib/course-parts';
import { admonitionNotion, codeLanguage, courseReading, isKeyTerm, isUsefulCaption } from '../lib/course-reading';
import { COURSE_WIDGETS } from '../lib/course-widgets';
import { wantsSteps } from '../lib/course-steps';

type Tree = { type: string; tagName?: string; value?: string; properties?: Record<string, unknown>; children?: Tree[] };
const el = (tagName: string, children: Tree[] = [], properties: Record<string, unknown> = {}): Tree => ({ type: 'element', tagName, properties, children });
const text = (value: string): Tree => ({ type: 'text', value });
const img = (alt: string) => el('img', [], { src: '/x.png', alt });
const run = (...children: Tree[]) => {
  const tree = { type: 'root', children };
  courseReading()(tree);
  return tree.children;
};
const marked = (nodes: Tree[]): string[] =>
  nodes.flatMap((node) => [
    ...(String(node.properties?.className ?? '') === 'mot-cle' ? [(node.children ?? []).map((child) => child.value).join('')] : []),
    ...marked(node.children ?? []),
  ]);

describe('images', () => {
  it('fait une figure d\'une image seule, avec son texte alternatif pour légende', () => {
    const [figure] = run(el('p', [img('Réseau ARPANET')]));
    expect(figure.tagName).toBe('figure');
    expect(figure.properties?.dataRepere).toBe('Réseau ARPANET');
    expect(figure.children?.[1]).toMatchObject({ tagName: 'figcaption', properties: { ariaHidden: 'true' } });
  });

  it('préfère l\'italique placé sous l\'image et le retire du texte', () => {
    const out = run(el('p', [img('Machine Enigma')]), text('\n'), el('p', [el('em', [text('Vers 1940.')])]), text('\n'), el('p', [text('Suite')]));
    expect(out.map((node) => node.tagName ?? node.type)).toEqual(['figure', 'text', 'p']);
    expect(out[0].children?.[1].children?.[0].value).toBe('Vers 1940.');
    expect(out[0].children?.[1].properties?.ariaHidden).toBeUndefined();
  });

  it('range côte à côte deux images écrites à la suite et laisse une image au milieu d\'une phrase', () => {
    const [pair, sentence] = run(el('p', [img('Face avant'), text('\n'), img('Face arrière')]), el('p', [text('Voir '), img('icône')]));
    expect(pair.properties?.className).toEqual(['cours-figures']);
    expect(pair.children).toHaveLength(2);
    expect(sentence.tagName).toBe('p');
  });

  it('ne prend pour légende ni un nom de fichier ni une description entière', () => {
    expect(isUsefulCaption('Grille de pixels')).toBe(true);
    for (const alt of ['', 'base', 'div_succ', 'a_reproduire v2', 'photo de.png', 'x'.repeat(50) + ' ' + 'y'.repeat(50)]) expect(isUsefulCaption(alt)).toBe(false);
  });
});

describe('mots-clés', () => {
  const strong = (value: string) => el('strong', [text(value)]);

  it('met en valeur un terme à sa première apparition', () => {
    const out = run(el('p', [text('Des '), strong('protocoles'), text(' communs.')]), el('p', [text('Un '), strong('protocole'), text(' de plus.')]));
    expect(marked(out)).toEqual(['protocoles']);
  });

  it('laisse les étiquettes, les phrases en gras, les débuts de puce et les nombres', () => {
    expect(marked(run(el('p', [strong('Exemple :'), text(' un cas')])))).toEqual([]);
    expect(marked(run(el('p', [strong('Une phrase seule')])))).toEqual([]);
    expect(marked(run(el('p', [strong('Transport'), text(' : TCP')])))).toEqual([]);
    expect(marked(run(el('ul', [el('li', [strong('Transport'), text(' achemine')])])))).toEqual([]);
    expect(isKeyTerm('42')).toBe(false);
    expect(isKeyTerm('au moins une')).toBe(false);
    expect(isKeyTerm('ET')).toBe(true);
    expect(isKeyTerm('un très long passage en gras qui n\'est plus un terme')).toBe(false);
  });

  it('garde un gras simple quand un paragraphe compte trop de termes', () => {
    const words = ['alpha', 'beta', 'gamma', 'delta', 'epsilon'].flatMap((word) => [text(' et '), strong(word)]);
    expect(marked(run(el('p', words)))).toEqual([]);
    expect(marked(run(el('p', words.slice(0, 6))))).toEqual(['alpha', 'beta', 'gamma']);
  });

  it('ne touche pas aux tableaux, placés dans leur cadre', () => {
    const [box] = run(el('table', [el('tr', [el('td', [text('a '), strong('terme')])])]));
    expect(box.properties?.className).toEqual(['cours-tableau']);
    expect(marked([box])).toEqual([]);
  });
});

describe('encadrés de la grille de lecture', () => {
  const lecture = { lecture: true };

  it('place le rang après l\'introduction et retire le numéro du titre', () => {
    const { markdown } = splitIntoParts('# T\n\nIntro\n\n## 1. Début\n\nA\n\n## 2) Suite\n\nB\n', lecture);
    expect(markdown).toContain('Intro\n\n<RangPartie numero="0" />\n\n## Début');
    expect(markdown).toContain('<Partie numero="1">\n\n<RangPartie numero="1" />\n\n## Suite');
  });

  it('reconnaît d\'autres étiquettes, sans changer les encadrés du parcours IAI', () => {
    expect(readingEncadreType('Objectif de l\'activité')).toBe('objectif');
    expect(readingEncadreType('Conseil Pro')).toBe('remarque');
    expect(readingEncadreType('Définition')).toBe('definition');
    const md = '> **Prérequis**\n> Reprendre le réseau.';
    expect(transformEncadres(md)).toBe(md);
    expect(transformEncadres(md, lecture)).toContain('<Encadre type="objectif" etiquette="Prérequis">');
  });

  it('fait une définition d\'un terme défini par la phrase, une note sinon', () => {
    expect(transformEncadres('> **Adresse IP**\n> Une **adresse IP** est formée de quatre nombres.', lecture)).toContain('<Encadre type="definition" etiquette="Définition" titre="Adresse IP">');
    expect(transformEncadres('> **RGPD**\n> Depuis 2018, le règlement encadre la collecte.', lecture)).toContain('<Encadre type="note" titre="RGPD">');
    const quote = '> **Prompt A** : Améliore l\'outil.';
    expect(transformEncadres(quote, lecture)).toBe(quote);
  });

  it('présente une admonition comme une notion', () => {
    expect(admonitionNotion('warning', 'Point décimal')).toEqual({ type: 'attention', etiquette: 'Attention', titre: 'Point décimal' });
    expect(admonitionNotion('tip', 'À réaliser')).toEqual({ type: 'exercice', etiquette: 'À réaliser' });
    expect(admonitionNotion('inconnu')).toEqual({ type: 'remarque', etiquette: 'Remarque' });
  });
});

describe('code et activités', () => {
  it('nomme le langage d\'un bloc de code', () => {
    expect(codeLanguage('hljs language-csharp')).toBe('C#');
    expect(codeLanguage('language-text')).toBe('');
    expect(codeLanguage(undefined)).toBe('');
  });

  it('écrit les consignes des activités à l\'infinitif', () => {
    for (const { description } of Object.values(COURSE_WIDGETS)) {
      expect(description).toMatch(/^\p{L}+(er|ir|re)(?!\p{L})/u);
      expect(description).not.toMatch(/(?<!\p{L})(tu|ton|ta|tes|toi|vous|votre|vos)(?!\p{L})/iu);
    }
  });
});

describe('cours du dépôt', () => {
  const root = path.join(process.cwd(), 'content');
  const files = ['0', '1', '2', '3', '4', 'ressources'].flatMap((level) =>
    (fs.readdirSync(path.join(root, level), { recursive: true }) as string[]).filter((name) => name.endsWith('.md')).map((name) => path.join(level, name)),
  );

  it('se compilent tous dans la grille de lecture', async () => {
    const failures: string[] = [];
    let count = 0;
    for (const file of files) {
      const { content, data } = matter(fs.readFileSync(path.join(root, file), 'utf8'));
      if (/<ExerciseTabs\b/.test(content) || wantsSteps(data)) continue;
      const boxed = transformEncadres(content.replace(/\r\n/g, '\n'), { lecture: true });
      const source = transformAdmonitions(wantsParts(data, content) ? splitIntoParts(boxed, { lecture: true }).markdown : boxed);
      try {
        await compile(source, { remarkPlugins: [remarkGfm, remarkMath], rehypePlugins: [rehypeKatex, [rehypeHighlight, { detect: false }], courseReading] });
        count += 1;
      } catch (error) {
        failures.push(`${file} : ${(error as Error).message}`);
      }
    }
    expect(failures).toEqual([]);
    expect(count).toBeGreaterThan(80);
  }, 60_000);
});
