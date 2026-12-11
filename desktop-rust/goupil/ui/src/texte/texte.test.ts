import { writeFileSync } from 'node:fs';
import type { JSONContent } from '@tiptap/core';
import { strFromU8, unzipSync } from 'fflate';
import { describe, expect, it } from 'vitest';
import { lireGoupil } from '../commun/fichier';
import { versDataUrl } from '../commun/images';
import { liste, noeuds, paragraphe, texteBrut, titre } from '../commun/riche';
import { DEFIS_TEXTE } from './defis';
import { lireDocx, ecrireDocx } from './docx';
import { docDepuisGoupil, octetsTexte, versMarkdown } from './document';

// Plus petite image PNG valable (1 × 1 pixel).
const PNG = Uint8Array.from(atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=='), (c) => c.charCodeAt(0));
const IMAGE = versDataUrl(PNG, 'image/png');

function exemple(): JSONContent {
  return {
    type: 'doc',
    content: [
      titre(1, 'Le renard roux'),
      { type: 'sommaire' },
      {
        type: 'paragraph',
        attrs: { textAlign: 'justify' },
        content: [
          { type: 'text', text: 'Le renard est ' },
          { type: 'text', text: 'omnivore', marks: [{ type: 'bold' }] },
          { type: 'text', text: ' (', marks: [] },
          { type: 'text', text: 'Vulpes vulpes', marks: [{ type: 'italic' }, { type: 'textStyle', attrs: { color: '#b91c1c', fontSize: '14pt' } }] },
          { type: 'text', text: '). ' },
          { type: 'text', text: 'Wikipédia', marks: [{ type: 'link', attrs: { href: 'https://fr.wikipedia.org/wiki/Renard_roux' } }] },
        ],
      },
      titre(2, 'Habitat'),
      liste('bulletList', ['Forêts', 'Villes']),
      liste('orderedList', ['Un', 'Deux']),
      { type: 'blockquote', content: [paragraphe('Tout flatteur vit aux dépens de celui qui l’écoute.')] },
      {
        type: 'table',
        content: [
          { type: 'tableRow', content: [{ type: 'tableHeader', content: [paragraphe('Espèce')] }, { type: 'tableHeader', content: [paragraphe('Poids')] }] },
          { type: 'tableRow', content: [{ type: 'tableCell', content: [paragraphe('Fennec')] }, { type: 'tableCell', content: [paragraphe('1,2 kg')] }] },
        ],
      },
      { type: 'image', attrs: { src: IMAGE, width: 200 } },
      { type: 'sautDePage' },
      titre(2, 'Annexes'),
    ],
  };
}

describe('Parchemin : fichiers', () => {
  it('.docx aller-retour : titres, marques, liens, listes, citation, tableau, image, saut de page', () => {
    const { octets, avertissements } = ecrireDocx(exemple(), 'Le renard roux');
    expect(avertissements).toEqual([]);
    if (process.env.GOUPIL_ESSAI) writeFileSync(`${process.env.GOUPIL_ESSAI}/essai.docx`, octets);
    const zip = unzipSync(octets);
    expect(Object.keys(zip)).toContain('word/media/image1.png');
    expect(strFromU8(zip['word/document.xml'])).toContain('TOC \\o');
    const { doc } = lireDocx(octets);
    const types = (doc.content ?? []).map((b) => b.type);
    expect(types).toEqual(expect.arrayContaining(['heading', 'paragraph', 'bulletList', 'orderedList', 'blockquote', 'table', 'image', 'sautDePage']));
    const h = (doc.content ?? []).filter((b) => b.type === 'heading').map((b) => [b.attrs?.level, texteBrut(b)]);
    expect(h).toEqual([
      [1, 'Le renard roux'],
      [2, 'Habitat'],
      [2, 'Annexes'],
    ]);
    const textes = [...noeuds(doc)].filter((n) => n.type === 'text');
    expect(textes.find((t) => t.text === 'omnivore')?.marks?.map((m) => m.type)).toEqual(['bold']);
    const latin = textes.find((t) => t.text === 'Vulpes vulpes');
    expect(latin?.marks).toEqual(expect.arrayContaining([{ type: 'italic' }, { type: 'textStyle', attrs: { color: '#b91c1c', fontSize: '18.7px' } }]));
    expect(textes.find((t) => t.text === 'Wikipédia')?.marks).toEqual(expect.arrayContaining([{ type: 'link', attrs: { href: 'https://fr.wikipedia.org/wiki/Renard_roux' } }]));
    expect((doc.content ?? []).find((b) => b.type === 'paragraph' && texteBrut(b).startsWith('Le renard est'))?.attrs?.textAlign).toBe('justify');
    const table = (doc.content ?? []).find((b) => b.type === 'table')!;
    expect(table.content?.[0].content?.[0].type).toBe('tableHeader');
    expect(texteBrut(table.content![1].content![1])).toBe('1,2 kg');
    expect([...noeuds(doc)].find((n) => n.type === 'image')?.attrs?.src).toBe(IMAGE);
    // Le sommaire revient en sommaire automatique, sans ses lignes figées.
    expect(types.slice(0, 3)).toEqual(['heading', 'sommaire', 'paragraph']);
  });

  it('.docx : listes imbriquées', () => {
    const imbriquee: JSONContent = {
      type: 'doc',
      content: [{ type: 'bulletList', content: [{ type: 'listItem', content: [paragraphe('Mammifères'), liste('bulletList', ['Renard', 'Loup'])] }, { type: 'listItem', content: [paragraphe('Oiseaux')] }] }],
    };
    const { doc } = lireDocx(ecrireDocx(imbriquee, '').octets);
    expect(doc.content?.length).toBe(1);
    const premier = doc.content![0].content![0];
    expect(premier.content?.map((c) => c.type)).toEqual(['paragraph', 'bulletList']);
    expect(texteBrut(premier.content![1])).toBe('Renard\nLoup');
  });

  it('.goupil : les images partent dans images/ et reviennent', () => {
    const { octets } = octetsTexte(exemple(), 'goupil', 'Renard');
    const lu = lireGoupil(octets);
    expect(lu.module).toBe('texte');
    expect(Object.keys(lu.images)).toEqual(['image1.png']);
    expect(JSON.stringify(lu.contenu)).toContain('"src":"images/image1.png"');
    const doc = docDepuisGoupil(lu.contenu, lu.images);
    expect([...noeuds(doc)].find((n) => n.type === 'image')?.attrs?.src).toBe(IMAGE);
  });

  it('Markdown', () => {
    const { texte, avertissements } = versMarkdown(exemple());
    expect(texte).toContain('# Le renard roux');
    expect(texte).toContain('**omnivore**');
    expect(texte).toContain('[Wikipédia](https://fr.wikipedia.org/wiki/Renard_roux)');
    expect(texte).toContain('- Forêts');
    expect(texte).toContain('2. Deux');
    expect(texte).toContain('| Espèce | Poids |');
    expect(avertissements.length).toBeGreaterThan(0);
  });
});

describe('Parchemin : défis', () => {
  const defi = (id: string) => DEFIS_TEXTE.find((d) => d.id === id)!;
  const blocs = (d: JSONContent) => d.content!;

  it('aucun défi n’est réussi au départ, identifiants uniques', () => {
    for (const d of DEFIS_TEXTE) expect(d.verifier(d.depart()), d.id).not.toBeNull();
    expect(new Set(DEFIS_TEXTE.map((d) => d.id)).size).toBe(DEFIS_TEXTE.length);
  });

  it('solutions', () => {
    const titres = defi('titres').depart();
    blocs(titres)[0] = titre(1, 'Le renard roux');
    blocs(titres)[2] = titre(2, 'Habitat');
    expect(defi('titres').verifier(titres)).toMatch(/Alimentation/);
    blocs(titres)[4] = titre(2, 'Alimentation');
    expect(defi('titres').verifier(titres)).toBeNull();

    const puces = defi('puces').depart();
    blocs(puces).splice(2, 4, liste('bulletList', ['des jumelles', 'un carnet', 'un crayon', 'un appareil photo']));
    expect(defi('puces').verifier(puces)).toBeNull();

    const marques = defi('mise-en-valeur').depart();
    blocs(marques)[1] = {
      type: 'paragraph',
      content: [
        { type: 'text', text: 'Le renard roux (' },
        { type: 'text', text: 'Vulpes vulpes', marks: [{ type: 'italic' }] },
        { type: 'text', text: ') est le canidé…' },
      ],
    };
    expect(defi('mise-en-valeur').verifier(marques)).toMatch(/omnivore/);
    blocs(marques)[3] = { type: 'paragraph', content: [{ type: 'text', text: 'Le renard est ' }, { type: 'text', text: 'omnivore', marks: [{ type: 'bold' }] }] };
    expect(defi('mise-en-valeur').verifier(marques)).toBeNull();

    const lien = defi('lien').depart();
    blocs(lien)[1] = { type: 'paragraph', content: [{ type: 'text', text: 'Lire ' }, { type: 'text', text: 'Wikipédia', marks: [{ type: 'link', attrs: { href: 'https://fr.wikipedia.org/wiki/Renard_roux' } }] }] };
    expect(defi('lien').verifier(lien)).toBeNull();

    const saut = defi('saut').depart();
    blocs(saut).splice(2, 0, { type: 'sautDePage' });
    expect(defi('saut').verifier(saut)).toBeNull();

    const sommaire = defi('sommaire').depart();
    blocs(sommaire).splice(1, 0, { type: 'sommaire' });
    expect(defi('sommaire').verifier(sommaire)).toBeNull();

    const tableau = defi('tableau').depart();
    const ligne = (a: string, b: string, cellule = 'tableCell') => ({ type: 'tableRow', content: [{ type: cellule, content: [paragraphe(a)] }, { type: cellule, content: [paragraphe(b)] }] });
    blocs(tableau).push({ type: 'table', content: [ligne('Espèce', 'Poids', 'tableHeader'), ligne('Renard roux', '6 kg'), ligne('Renard polaire', '3,5 kg'), ligne('Fennec', '1,2 kg')] });
    expect(defi('tableau').verifier(tableau)).toBeNull();
  });
});
