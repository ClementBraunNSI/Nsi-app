// Fichiers Word (.docx) : écrits à partir du document de Parchemin, et ouverts au mieux de ce que Parchemin connaît
// (titres, paragraphes, mise en forme des caractères, listes, tableaux, images, liens, sauts de page). Les styles sont
// ceux de Word (Heading1…, Quote) : un document ouvert dans Word garde son plan et sa table des matières.

import type { JSONContent } from '@tiptap/core';
import { strFromU8, strToU8, unzipSync, zipSync } from 'fflate';
import { depuisDataUrl, extensionDe, mimeDe, tailleImage, versDataUrl } from '../commun/images';
import { attr, echapper, enfant, enfants, lireXml, tous, type Element } from '../commun/xml';
import { titresDe } from '../commun/riche';

const ENTETE = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
const NS_W = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';
const NS_R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const EMU_PAR_PX = 9525;
/** Largeur utile d'une page A4 avec des marges de 2,5 cm, en pixels. */
const LARGEUR_UTILE = 605;

type Marque = NonNullable<JSONContent['marks']>[number];

// --- Écriture -------------------------------------------------------------------------------------------------------

class Ecrivain {
  relations: string[] = [];
  medias: Record<string, Uint8Array> = {};
  private numeros = 2;
  listesNumerotees: number[] = [];
  private images = new Map<string, string>();
  private idDessin = 1;
  avertissements = new Set<string>();

  relation(type: string, cible: string, externe = false): string {
    const id = `rId${this.relations.length + 10}`;
    this.relations.push(`<Relationship Id="${id}" Type="${NS_R}/${type}" Target="${echapper(cible)}"${externe ? ' TargetMode="External"' : ''}/>`);
    return id;
  }

  nouvelleListeNumerotee(): number {
    const id = this.numeros++;
    this.listesNumerotees.push(id);
    return id;
  }

  image(src: string, largeur?: number | null, hauteur?: number | null): string {
    const lu = depuisDataUrl(src);
    if (!lu) {
      this.avertissements.add('Une image venue d’Internet n’a pas été recopiée dans le fichier Word.');
      return '';
    }
    let id = this.images.get(src);
    if (!id) {
      const nom = `image${this.images.size + 1}.${extensionDe(lu.mime)}`;
      this.medias[`word/media/${nom}`] = lu.octets;
      id = this.relation('image', `media/${nom}`);
      this.images.set(src, id);
    }
    const naturelle = tailleImage(lu.octets) ?? { l: 400, h: 300 };
    let l = largeur ?? naturelle.l;
    let h = hauteur ?? (largeur ? (largeur * naturelle.h) / naturelle.l : naturelle.h);
    if (l > LARGEUR_UTILE) {
      h = (h * LARGEUR_UTILE) / l;
      l = LARGEUR_UTILE;
    }
    const cx = Math.round(l * EMU_PAR_PX);
    const cy = Math.round(h * EMU_PAR_PX);
    const n = this.idDessin++;
    return (
      `<w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="${cx}" cy="${cy}"/><wp:docPr id="${n}" name="Image ${n}"/>` +
      '<a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture">' +
      `<pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:nvPicPr><pic:cNvPr id="${n}" name="Image ${n}"/><pic:cNvPicPr/></pic:nvPicPr>` +
      `<pic:blipFill><a:blip r:embed="${id}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill>` +
      `<pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic>` +
      '</a:graphicData></a:graphic></wp:inline></w:drawing></w:r>'
    );
  }
}

const hex = (couleur: string | undefined) => {
  if (!couleur) return null;
  const c = couleur.trim();
  if (/^#[0-9a-f]{6}$/i.test(c)) return c.slice(1).toUpperCase();
  if (/^#[0-9a-f]{3}$/i.test(c)) return c.slice(1).split('').map((x) => x + x).join('').toUpperCase();
  const rgb = /^rgba?\((\d+),\s*(\d+),\s*(\d+)/.exec(c);
  return rgb ? rgb.slice(1, 4).map((x) => Number(x).toString(16).padStart(2, '0')).join('').toUpperCase() : null;
};

/** Taille CSS (« 16px », « 12pt ») en demi-points de Word. */
function demiPoints(taille: string | undefined): number | null {
  const m = /^([\d.]+)(px|pt)?$/.exec(taille?.trim() ?? '');
  if (!m) return null;
  const pt = m[2] === 'pt' ? Number(m[1]) : Number(m[1]) * 0.75;
  return Math.round(pt * 2);
}

function proprietesRun(marques: Marque[]): string {
  const p: string[] = [];
  const style = marques.find((m) => m.type === 'textStyle')?.attrs ?? {};
  const code = marques.some((m) => m.type === 'code');
  if (style.fontFamily || code) {
    const police = code ? 'Consolas' : String(style.fontFamily).split(',')[0].replace(/['"]/g, '').trim();
    p.push(`<w:rFonts w:ascii="${echapper(police)}" w:hAnsi="${echapper(police)}" w:cs="${echapper(police)}"/>`);
  }
  if (marques.some((m) => m.type === 'bold')) p.push('<w:b/>');
  if (marques.some((m) => m.type === 'italic')) p.push('<w:i/>');
  if (marques.some((m) => m.type === 'strike')) p.push('<w:strike/>');
  const couleur = hex(style.color);
  if (couleur) p.push(`<w:color w:val="${couleur}"/>`);
  else if (marques.some((m) => m.type === 'link')) p.push('<w:color w:val="1D4ED8"/>');
  const taille = demiPoints(style.fontSize);
  if (taille) p.push(`<w:sz w:val="${taille}"/><w:szCs w:val="${taille}"/>`);
  const surligne = marques.find((m) => m.type === 'highlight');
  if (surligne) p.push(`<w:shd w:val="clear" w:color="auto" w:fill="${hex(surligne.attrs?.color) ?? 'FEF08A'}"/>`);
  if (marques.some((m) => m.type === 'underline' || m.type === 'link')) p.push('<w:u w:val="single"/>');
  return p.length ? `<w:rPr>${p.join('')}</w:rPr>` : '';
}

function runs(contenu: JSONContent[] | undefined, e: Ecrivain): string {
  let xml = '';
  for (const n of contenu ?? []) {
    if (n.type === 'hardBreak') {
      xml += '<w:r><w:br/></w:r>';
      continue;
    }
    if (n.type === 'image') {
      xml += e.image(n.attrs?.src, n.attrs?.width, n.attrs?.height);
      continue;
    }
    if (n.type !== 'text' || !n.text) continue;
    const marques = n.marks ?? [];
    const morceaux = n.text.split('\t');
    const run = morceaux.map((t, i) => `${i ? '<w:tab/>' : ''}<w:t xml:space="preserve">${echapper(t)}</w:t>`).join('');
    const r = `<w:r>${proprietesRun(marques)}${run}</w:r>`;
    const lien = marques.find((m) => m.type === 'link')?.attrs?.href;
    xml += lien && /^(https?:|mailto:)/i.test(lien) ? `<w:hyperlink r:id="${e.relation('hyperlink', lien, true)}">${r}</w:hyperlink>` : r;
  }
  return xml;
}

const ALIGNEMENTS: Record<string, string> = { center: 'center', right: 'right', justify: 'both', left: 'left' };

function paragraphe(n: JSONContent, e: Ecrivain, style?: string, extra = ''): string {
  const align = ALIGNEMENTS[n.attrs?.textAlign ?? ''];
  const pPr = `${style ? `<w:pStyle w:val="${style}"/>` : ''}${extra}${align && align !== 'left' ? `<w:jc w:val="${align}"/>` : ''}`;
  return `<w:p>${pPr ? `<w:pPr>${pPr}</w:pPr>` : ''}${runs(n.content, e)}</w:p>`;
}

function blocs(contenu: JSONContent[] | undefined, e: Ecrivain, doc: JSONContent, niveauListe = 0, numero = 1): string {
  let xml = '';
  for (const n of contenu ?? []) {
    switch (n.type) {
      case 'paragraph':
        xml += paragraphe(n, e);
        break;
      case 'heading':
        xml += paragraphe(n, e, `Heading${Math.min(3, n.attrs?.level ?? 1)}`);
        break;
      case 'blockquote':
        for (const p of n.content ?? []) xml += p.type === 'paragraph' ? paragraphe(p, e, 'Quote') : blocs([p], e, doc, niveauListe, numero);
        break;
      case 'codeBlock': {
        const lignes = (n.content ?? []).map((t) => t.text ?? '').join('').split('\n');
        xml += `<w:p><w:pPr><w:pStyle w:val="Code"/></w:pPr>${lignes.map((l, i) => `<w:r>${i ? '<w:br/>' : ''}<w:t xml:space="preserve">${echapper(l)}</w:t></w:r>`).join('')}</w:p>`;
        break;
      }
      case 'bulletList':
      case 'orderedList': {
        const id = n.type === 'bulletList' ? 1 : niveauListe === 0 ? e.nouvelleListeNumerotee() : numero;
        for (const item of n.content ?? []) {
          for (const [i, enfantItem] of (item.content ?? []).entries()) {
            if (enfantItem.type === 'paragraph') {
              const num = i === 0 ? `<w:numPr><w:ilvl w:val="${niveauListe}"/><w:numId w:val="${id}"/></w:numPr>` : `<w:ind w:left="${720 * (niveauListe + 1)}"/>`;
              xml += paragraphe(enfantItem, e, 'ListParagraph', num);
            } else xml += blocs([enfantItem], e, doc, niveauListe + 1, enfantItem.type === 'orderedList' ? id : numero);
          }
        }
        break;
      }
      case 'image':
        xml += `<w:p><w:pPr><w:jc w:val="center"/></w:pPr>${e.image(n.attrs?.src, n.attrs?.width, n.attrs?.height)}</w:p>`;
        break;
      case 'table': {
        const lignes = n.content ?? [];
        const colonnes = Math.max(1, ...lignes.map((r) => (r.content ?? []).reduce((s, c) => s + (c.attrs?.colspan ?? 1), 0)));
        const largeur = Math.floor(9000 / colonnes);
        xml +=
          '<w:tbl><w:tblPr><w:tblStyle w:val="TableGrid"/><w:tblW w:w="5000" w:type="pct"/><w:tblBorders>' +
          ['top', 'left', 'bottom', 'right', 'insideH', 'insideV'].map((b) => `<w:${b} w:val="single" w:sz="4" w:space="0" w:color="8A8378"/>`).join('') +
          `</w:tblBorders></w:tblPr><w:tblGrid>${'<w:gridCol w:w="' + largeur + '"/>'.repeat(colonnes)}</w:tblGrid>`;
        for (const ligne of lignes) {
          const entete = (ligne.content ?? []).every((c) => c.type === 'tableHeader');
          xml += `<w:tr>${entete ? '<w:trPr><w:tblHeader/></w:trPr>' : ''}`;
          for (const c of ligne.content ?? []) {
            const span = c.attrs?.colspan ?? 1;
            const fond = c.type === 'tableHeader' ? '<w:shd w:val="clear" w:color="auto" w:fill="F1ECE4"/>' : '';
            let contenu = blocs(c.content, e, doc);
            if (c.type === 'tableHeader') contenu = contenu.replace(/<w:r>(<w:rPr>)?/g, (_, rpr) => (rpr ? '<w:r><w:rPr><w:b/>' : '<w:r><w:rPr><w:b/></w:rPr>'));
            xml += `<w:tc><w:tcPr><w:tcW w:w="${largeur * span}" w:type="dxa"/>${span > 1 ? `<w:gridSpan w:val="${span}"/>` : ''}${fond}</w:tcPr>${contenu || '<w:p/>'}</w:tc>`;
          }
          xml += '</w:tr>';
        }
        xml += '</w:tbl><w:p/>';
        break;
      }
      case 'horizontalRule':
        xml += '<w:p><w:pPr><w:pBdr><w:bottom w:val="single" w:sz="6" w:space="1" w:color="8A8378"/></w:pBdr></w:pPr></w:p>';
        break;
      case 'sautDePage':
        xml += '<w:p><w:r><w:br w:type="page"/></w:r></w:p>';
        break;
      case 'sommaire': {
        // Champ « table des matières » de Word, avec les titres du moment : Word le met à jour (F9).
        const titres = titresDe(doc);
        xml += `<w:p><w:pPr><w:pStyle w:val="TOCHeading"/></w:pPr><w:r><w:t>Sommaire</w:t></w:r></w:p>`;
        xml += '<w:p><w:r><w:fldChar w:fldCharType="begin"/></w:r><w:r><w:instrText xml:space="preserve"> TOC \\o "1-3" \\h \\z \\u </w:instrText></w:r><w:r><w:fldChar w:fldCharType="separate"/></w:r></w:p>';
        for (const t of titres) xml += `<w:p><w:pPr><w:pStyle w:val="TOC${t.niveau}"/></w:pPr><w:r><w:t xml:space="preserve">${echapper(t.texte)}</w:t></w:r></w:p>`;
        xml += '<w:p><w:r><w:fldChar w:fldCharType="end"/></w:r></w:p>';
        break;
      }
    }
  }
  return xml;
}

const STYLES = `${ENTETE}<w:styles xmlns:w="${NS_W}">
<w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:cs="Calibri"/><w:sz w:val="24"/><w:szCs w:val="24"/><w:lang w:val="fr-FR"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="160" w:line="276" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults>
<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style>
<w:style w:type="paragraph" w:styleId="Heading1"><w:name w:val="heading 1"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/><w:pPr><w:keepNext/><w:spacing w:before="360" w:after="120"/><w:outlineLvl w:val="0"/></w:pPr><w:rPr><w:b/><w:color w:val="C2410C"/><w:sz w:val="40"/><w:szCs w:val="40"/></w:rPr></w:style>
<w:style w:type="paragraph" w:styleId="Heading2"><w:name w:val="heading 2"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/><w:pPr><w:keepNext/><w:spacing w:before="280" w:after="100"/><w:outlineLvl w:val="1"/></w:pPr><w:rPr><w:b/><w:color w:val="14110E"/><w:sz w:val="32"/><w:szCs w:val="32"/></w:rPr></w:style>
<w:style w:type="paragraph" w:styleId="Heading3"><w:name w:val="heading 3"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/><w:pPr><w:keepNext/><w:spacing w:before="200" w:after="80"/><w:outlineLvl w:val="2"/></w:pPr><w:rPr><w:b/><w:color w:val="5C564E"/><w:sz w:val="26"/><w:szCs w:val="26"/></w:rPr></w:style>
<w:style w:type="paragraph" w:styleId="Quote"><w:name w:val="Quote"/><w:basedOn w:val="Normal"/><w:qFormat/><w:pPr><w:pBdr><w:left w:val="single" w:sz="18" w:space="8" w:color="EA580C"/></w:pBdr><w:ind w:left="567"/></w:pPr><w:rPr><w:i/><w:color w:val="5C564E"/></w:rPr></w:style>
<w:style w:type="paragraph" w:styleId="Code"><w:name w:val="Code"/><w:basedOn w:val="Normal"/><w:pPr><w:shd w:val="clear" w:color="auto" w:fill="F1ECE4"/><w:spacing w:after="0"/></w:pPr><w:rPr><w:rFonts w:ascii="Consolas" w:hAnsi="Consolas"/><w:sz w:val="20"/></w:rPr></w:style>
<w:style w:type="paragraph" w:styleId="ListParagraph"><w:name w:val="List Paragraph"/><w:basedOn w:val="Normal"/><w:pPr><w:spacing w:after="60"/><w:contextualSpacing/></w:pPr></w:style>
<w:style w:type="paragraph" w:styleId="TOCHeading"><w:name w:val="TOC Heading"/><w:basedOn w:val="Heading1"/><w:next w:val="Normal"/></w:style>
<w:style w:type="paragraph" w:styleId="TOC1"><w:name w:val="toc 1"/><w:basedOn w:val="Normal"/><w:pPr><w:spacing w:after="60"/></w:pPr></w:style>
<w:style w:type="paragraph" w:styleId="TOC2"><w:name w:val="toc 2"/><w:basedOn w:val="Normal"/><w:pPr><w:spacing w:after="60"/><w:ind w:left="240"/></w:pPr></w:style>
<w:style w:type="paragraph" w:styleId="TOC3"><w:name w:val="toc 3"/><w:basedOn w:val="Normal"/><w:pPr><w:spacing w:after="60"/><w:ind w:left="480"/></w:pPr></w:style>
<w:style w:type="table" w:styleId="TableGrid"><w:name w:val="Table Grid"/><w:tblPr><w:tblCellMar><w:left w:w="108" w:type="dxa"/><w:right w:w="108" w:type="dxa"/></w:tblCellMar></w:tblPr></w:style>
</w:styles>`;

function numerotation(listes: number[]): string {
  const niveaux = (puces: boolean) =>
    Array.from({ length: 9 }, (_, i) =>
      puces
        ? `<w:lvl w:ilvl="${i}"><w:start w:val="1"/><w:numFmt w:val="bullet"/><w:lvlText w:val="${['•', '◦', '▪'][i % 3]}"/><w:lvlJc w:val="left"/><w:pPr><w:ind w:left="${720 * (i + 1)}" w:hanging="360"/></w:pPr></w:lvl>`
        : `<w:lvl w:ilvl="${i}"><w:start w:val="1"/><w:numFmt w:val="${['decimal', 'lowerLetter', 'lowerRoman'][i % 3]}"/><w:lvlText w:val="%${i + 1}."/><w:lvlJc w:val="left"/><w:pPr><w:ind w:left="${720 * (i + 1)}" w:hanging="360"/></w:pPr></w:lvl>`,
    ).join('');
  return (
    `${ENTETE}<w:numbering xmlns:w="${NS_W}"><w:abstractNum w:abstractNumId="0">${niveaux(true)}</w:abstractNum><w:abstractNum w:abstractNumId="1">${niveaux(false)}</w:abstractNum>` +
    '<w:num w:numId="1"><w:abstractNumId w:val="0"/></w:num>' +
    listes.map((id) => `<w:num w:numId="${id}"><w:abstractNumId w:val="1"/><w:lvlOverride w:ilvl="0"><w:startOverride w:val="1"/></w:lvlOverride></w:num>`).join('') +
    '</w:numbering>'
  );
}

export function ecrireDocx(doc: JSONContent, titre: string): { octets: Uint8Array; avertissements: string[] } {
  const e = new Ecrivain();
  const corps = blocs(doc.content, e, doc);
  const document =
    `${ENTETE}<w:document xmlns:w="${NS_W}" xmlns:r="${NS_R}" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing">` +
    `<w:body>${corps}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1418" w:right="1418" w:bottom="1418" w:left="1418" w:header="709" w:footer="709" w:gutter="0"/></w:sectPr></w:body></w:document>`;
  const types = new Set(Object.keys(e.medias).map((n) => n.split('.').pop()!));
  const fichiers: Record<string, Uint8Array> = {
    '[Content_Types].xml': strToU8(
      `${ENTETE}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>` +
        [...types].map((x) => `<Default Extension="${x}" ContentType="${mimeDe(`a.${x}`)}"/>`).join('') +
        '<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>' +
        '<Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>' +
        '<Override PartName="/word/numbering.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.numbering+xml"/>' +
        '<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>',
    ),
    '_rels/.rels': strToU8(
      `${ENTETE}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${NS_R}/officeDocument" Target="word/document.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>`,
    ),
    'docProps/core.xml': strToU8(
      `${ENTETE}<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title>${echapper(titre)}</dc:title><dc:creator>Parchemin (Goupil)</dc:creator></cp:coreProperties>`,
    ),
    'word/document.xml': strToU8(document),
    'word/styles.xml': strToU8(STYLES),
    'word/numbering.xml': strToU8(numerotation(e.listesNumerotees)),
    'word/_rels/document.xml.rels': strToU8(
      `${ENTETE}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${NS_R}/styles" Target="styles.xml"/><Relationship Id="rId2" Type="${NS_R}/numbering" Target="numbering.xml"/>${e.relations.join('')}</Relationships>`,
    ),
    ...e.medias,
  };
  return { octets: zipSync(fichiers, { level: 6 }), avertissements: [...e.avertissements] };
}

// --- Lecture --------------------------------------------------------------------------------------------------------

type Contexte = {
  relations: Map<string, { cible: string; externe: boolean }>;
  fichiers: Record<string, Uint8Array>;
  /** numId → listes à puces (true) ou numérotées (false), par niveau. */
  puces: Map<string, boolean[]>;
  styles: Map<string, string>;
  avertissements: Set<string>;
};

const vrai = (e: Element | undefined) => Boolean(e) && !['0', 'false', 'none'].includes(attr(e, 'val') ?? '');

function marquesDe(rPr: Element | undefined): Marque[] {
  if (!rPr) return [];
  const m: Marque[] = [];
  if (vrai(enfant(rPr, 'b'))) m.push({ type: 'bold' });
  if (vrai(enfant(rPr, 'i'))) m.push({ type: 'italic' });
  if (enfant(rPr, 'u') && attr(enfant(rPr, 'u'), 'val') !== 'none') m.push({ type: 'underline' });
  if (vrai(enfant(rPr, 'strike')) || vrai(enfant(rPr, 'dstrike'))) m.push({ type: 'strike' });
  const style: Record<string, string> = {};
  const couleur = attr(enfant(rPr, 'color'), 'val');
  if (couleur && /^[0-9a-f]{6}$/i.test(couleur) && couleur !== '000000') style.color = `#${couleur.toLowerCase()}`;
  const taille = Number(attr(enfant(rPr, 'sz'), 'val'));
  if (taille && taille !== 24 && taille !== 22) style.fontSize = `${Math.round((taille / 2 / 0.75) * 10) / 10}px`;
  const police = attr(enfant(rPr, 'rFonts'), 'ascii');
  if (police && !/^(Calibri|Times New Roman|Aptos|Arial)$/i.test(police)) style.fontFamily = police;
  if (Object.keys(style).length) m.push({ type: 'textStyle', attrs: style });
  const fond = attr(enfant(rPr, 'shd'), 'fill');
  const surlignage = attr(enfant(rPr, 'highlight'), 'val');
  const COULEURS: Record<string, string> = { yellow: '#fef08a', green: '#bbf7d0', cyan: '#a5f3fc', magenta: '#f5d0fe', blue: '#bfdbfe', red: '#fecaca', lightGray: '#e7e5e4' };
  if (surlignage && surlignage !== 'none') m.push({ type: 'highlight', attrs: { color: COULEURS[surlignage] ?? '#fef08a' } });
  else if (fond && /^[0-9a-f]{6}$/i.test(fond) && fond.toUpperCase() !== 'FFFFFF') m.push({ type: 'highlight', attrs: { color: `#${fond.toLowerCase()}` } });
  return m;
}

/** Contenu en ligne d'un paragraphe Word, et ce qu'il contient en plus (images, saut de page). */
function enLigne(p: Element, ctx: Contexte): { contenu: JSONContent[]; images: JSONContent[]; saut: boolean } {
  const contenu: JSONContent[] = [];
  const images: JSONContent[] = [];
  let saut = false;
  const run = (r: Element, lien?: string) => {
    const marques = marquesDe(enfant(r, 'rPr'));
    if (lien) marques.push({ type: 'link', attrs: { href: lien } });
    let texte = '';
    const pousser = () => {
      if (texte) contenu.push({ type: 'text', text: texte, ...(marques.length ? { marks: marques } : {}) });
      texte = '';
    };
    for (const x of r.enfants) {
      if (x.nom === 't') texte += x.texte + x.enfants.map((y) => y.texte).join('');
      else if (x.nom === 'tab') texte += '\t';
      else if (x.nom === 'br' || x.nom === 'cr') {
        if (attr(x, 'type') === 'page') saut = true;
        else {
          pousser();
          contenu.push({ type: 'hardBreak' });
        }
      } else if (x.nom === 'drawing' || x.nom === 'pict') {
        const blip = cherche(x, 'blip') ?? cherche(x, 'imagedata');
        const id = attr(blip, 'embed') ?? attr(blip, 'id');
        const rel = id ? ctx.relations.get(id) : undefined;
        const octets = rel && !rel.externe ? ctx.fichiers[`word/${rel.cible.replace(/^\/?word\//, '').replace(/^\.\//, '')}`] : undefined;
        if (octets) {
          const ext = cherche(x, 'extent');
          const largeur = Number(attr(ext, 'cx')) / EMU_PAR_PX;
          images.push({ type: 'image', attrs: { src: versDataUrl(octets, mimeDe(rel!.cible)), ...(largeur ? { width: Math.round(largeur) } : {}) } });
        } else ctx.avertissements.add('Une image du document n’a pas pu être lue.');
      }
    }
    pousser();
  };
  for (const x of p.enfants) {
    if (x.nom === 'r') run(x);
    else if (x.nom === 'hyperlink') {
      const rel = ctx.relations.get(attr(x, 'id') ?? '');
      for (const r of enfants(x, 'r')) run(r, rel?.externe ? rel.cible : undefined);
    } else if (x.nom === 'ins' || x.nom === 'smartTag' || x.nom === 'fldSimple') for (const r of enfants(x, 'r')) run(r);
  }
  return { contenu, images, saut };
}

function cherche(e: Element | undefined, nom: string): Element | undefined {
  if (!e) return undefined;
  for (const x of e.enfants) {
    if (x.nom === nom) return x;
    const y = cherche(x, nom);
    if (y) return y;
  }
  return undefined;
}

const ALIGN_INVERSE: Record<string, string> = { center: 'center', right: 'right', end: 'right', both: 'justify', distribute: 'justify' };

function lireBlocs(elements: Element[], ctx: Contexte): JSONContent[] {
  const sortie: JSONContent[] = [];
  // Pile des listes ouvertes : chaque niveau garde sa liste et son dernier élément.
  let pile: Array<{ liste: JSONContent; dernier: JSONContent | null }> = [];
  const fermerListes = () => {
    pile = [];
  };
  // Table des matières de Word (champ TOC) : redevient le sommaire automatique de Parchemin.
  let dansSommaire = false;
  for (const el of elements) {
    if (el.nom === 'p') {
      const champ = tous(el, 'instrText').map((x) => x.texte).join('');
      const fin = tous(el, 'fldChar').some((x) => attr(x, 'fldCharType') === 'end');
      const style = (ctx.styles.get(attr(enfant(enfant(el, 'pPr'), 'pStyle'), 'val') ?? '') ?? '').toLowerCase();
      if (/^\s*TOC\b/.test(champ)) {
        fermerListes();
        sortie.push({ type: 'sommaire' });
        dansSommaire = !fin;
        continue;
      }
      if (dansSommaire) {
        if (fin) dansSommaire = false;
        continue;
      }
      if (style === 'toc heading') continue;
    }
    if (el.nom === 'sdt') {
      fermerListes();
      sortie.push(...lireBlocs(enfant(el, 'sdtContent')?.enfants ?? [], ctx));
      continue;
    }
    if (el.nom === 'tbl') {
      fermerListes();
      const lignes = enfants(el, 'tr').map((tr, i) => ({
        type: 'tableRow',
        content: enfants(tr, 'tc').map((tc) => {
          const span = Number(attr(enfant(enfant(tc, 'tcPr'), 'gridSpan'), 'val')) || 1;
          const contenu = lireBlocs(tc.enfants, ctx).filter((b) => b.type !== 'sautDePage');
          return {
            type: i === 0 && enfant(enfant(tr, 'trPr'), 'tblHeader') ? 'tableHeader' : 'tableCell',
            ...(span > 1 ? { attrs: { colspan: span } } : {}),
            content: contenu.length ? contenu : [{ type: 'paragraph' }],
          };
        }),
      }));
      if (lignes.length && lignes.every((l) => l.content.length)) sortie.push({ type: 'table', content: lignes });
      continue;
    }
    if (el.nom !== 'p') continue;
    const pPr = enfant(el, 'pPr');
    const idStyle = attr(enfant(pPr, 'pStyle'), 'val') ?? '';
    const nomStyle = (ctx.styles.get(idStyle) ?? idStyle).toLowerCase();
    const align = ALIGN_INVERSE[attr(enfant(pPr, 'jc'), 'val') ?? ''];
    const { contenu, images, saut } = enLigne(el, ctx);
    const attrs = align ? { textAlign: align } : undefined;
    const niveauTitre = /^(heading|titre)\s?(\d)$/.exec(nomStyle)?.[2] ?? (nomStyle === 'title' || nomStyle === 'titre' ? '1' : null);
    const numPr = enfant(pPr, 'numPr');
    const numId = attr(enfant(numPr, 'numId'), 'val');
    if (numPr && numId && numId !== '0' && !niveauTitre) {
      const niveau = Math.min(8, Number(attr(enfant(numPr, 'ilvl'), 'val') ?? 0));
      const puce = ctx.puces.get(numId)?.[niveau] ?? true;
      const type = puce ? 'bulletList' : 'orderedList';
      const item: JSONContent = { type: 'listItem', content: [{ type: 'paragraph', ...(attrs ? { attrs } : {}), ...(contenu.length ? { content: contenu } : {}) }] };
      // Remonter jusqu'au niveau voulu, puis ouvrir les niveaux manquants.
      pile = pile.slice(0, niveau + 1);
      if (pile.length === niveau + 1 && pile[niveau].liste.type !== type) pile = pile.slice(0, niveau);
      while (pile.length < niveau + 1) {
        const liste: JSONContent = { type, content: [] };
        const parent = pile[pile.length - 1];
        if (parent?.dernier) parent.dernier.content!.push(liste);
        else if (parent) {
          const porteur: JSONContent = { type: 'listItem', content: [{ type: 'paragraph' }, liste] };
          parent.liste.content!.push(porteur);
          parent.dernier = porteur;
        } else sortie.push(liste);
        pile.push({ liste, dernier: null });
      }
      pile[niveau].liste.content!.push(item);
      pile[niveau].dernier = item;
      sortie.push(...images);
      if (saut) sortie.push({ type: 'sautDePage' });
      continue;
    }
    fermerListes();
    if (niveauTitre) sortie.push({ type: 'heading', attrs: { level: Math.min(3, Number(niveauTitre)), ...(attrs ?? {}) }, ...(contenu.length ? { content: contenu.filter((c) => c.type !== 'hardBreak') } : {}) });
    else if (/quote|citation/.test(nomStyle)) sortie.push({ type: 'blockquote', content: [{ type: 'paragraph', ...(attrs ? { attrs } : {}), ...(contenu.length ? { content: contenu } : {}) }] });
    else if (contenu.length || !images.length) sortie.push({ type: 'paragraph', ...(attrs ? { attrs } : {}), ...(contenu.length ? { content: contenu } : {}) });
    sortie.push(...images);
    if (saut) sortie.push({ type: 'sautDePage' });
  }
  return sortie;
}

export function lireDocx(octets: Uint8Array): { doc: JSONContent; avertissements: string[] } {
  let fichiers: Record<string, Uint8Array>;
  try {
    fichiers = unzipSync(octets);
  } catch {
    throw new Error('Ce fichier n’est pas un document Word lisible.');
  }
  const texte = (nom: string) => (fichiers[nom] ? strFromU8(fichiers[nom]) : undefined);
  const documentXml = texte('word/document.xml');
  if (!documentXml) throw new Error('Ce fichier n’est pas un document Word (word/document.xml manque).');
  const relations = new Map<string, { cible: string; externe: boolean }>();
  for (const r of lireXml(texte('word/_rels/document.xml.rels') ?? '').enfants.flatMap((x) => enfants(x, 'Relationship')))
    relations.set(attr(r, 'Id') ?? '', { cible: attr(r, 'Target') ?? '', externe: attr(r, 'TargetMode') === 'External' });
  // Listes : chaque numId renvoie à une définition abstraite, puce ou numéro selon le niveau.
  const numerotationXml = lireXml(texte('word/numbering.xml') ?? '');
  const racineNum = enfant(numerotationXml, 'numbering');
  const abstraits = new Map<string, boolean[]>();
  for (const a of enfants(racineNum, 'abstractNum')) abstraits.set(attr(a, 'abstractNumId') ?? '', enfants(a, 'lvl').map((l) => attr(enfant(l, 'numFmt'), 'val') === 'bullet'));
  const puces = new Map<string, boolean[]>();
  for (const n of enfants(racineNum, 'num')) puces.set(attr(n, 'numId') ?? '', abstraits.get(attr(enfant(n, 'abstractNumId'), 'val') ?? '') ?? []);
  const styles = new Map<string, string>();
  for (const s of enfants(enfant(lireXml(texte('word/styles.xml') ?? ''), 'styles'), 'style')) styles.set(attr(s, 'styleId') ?? '', attr(enfant(s, 'name'), 'val') ?? '');
  const ctx: Contexte = { relations, fichiers, puces, styles, avertissements: new Set() };
  const corps = enfant(enfant(lireXml(documentXml), 'document'), 'body');
  const contenu = lireBlocs(corps?.enfants ?? [], ctx);
  return { doc: { type: 'doc', content: contenu.length ? contenu : [{ type: 'paragraph' }] }, avertissements: [...ctx.avertissements] };
}
