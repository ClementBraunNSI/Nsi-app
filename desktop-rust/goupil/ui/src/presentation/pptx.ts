// Fichiers PowerPoint (.pptx) : écrits à partir de la présentation de Lanterne (zones de texte, images, formes, fonds,
// notes de l'orateur, transitions), et ouverts au mieux de ce que Lanterne connaît. Les zones sans position propre
// (espaces réservés d'un modèle PowerPoint) prennent celle de leur disposition ou de leur masque.

import type { JSONContent } from '@tiptap/core';
import { strFromU8, strToU8, unzipSync, zipSync } from 'fflate';
import { depuisDataUrl, extensionDe, mimeDe, versDataUrl } from '../commun/images';
import { attr, echapper, enfant, enfants, lireXml, type Element as Xml } from '../commun/xml';
import { identifiant, LARGEUR, themeDe, type Diapo, type Element, type ElementTexte, type Presentation, type Role, type Transition } from './modele';

const ENTETE = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
const NS = 'xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"';
const R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const PKG = 'http://schemas.openxmlformats.org/package/2006/relationships';
const CX = 12192000;
const CY = 6858000;
/** EMU par pixel de diapositive (1280 pixels = 13,33 pouces). */
const EMU = CX / LARGEUR;

const emu = (px: number) => Math.round(px * EMU);
const hex = (c: string | undefined) => (c && /^#[0-9a-f]{6}$/i.test(c) ? c.slice(1).toUpperCase() : null);
const remplissage = (c: string | undefined) => (hex(c) ? `<a:solidFill><a:srgbClr val="${hex(c)}"/></a:solidFill>` : '');
const premierePolice = (p: string) => p.split(',')[0].replace(/['"]/g, '').trim();
const groupe = '<p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr>';
const xfrm = (e: { x: number; y: number; l: number; h: number }) => `<a:xfrm><a:off x="${emu(e.x)}" y="${emu(e.y)}"/><a:ext cx="${emu(e.l)}" cy="${emu(e.h)}"/></a:xfrm>`;

/** Taille CSS (« 24px », « 18pt ») en centièmes de point de PowerPoint. */
function centiemes(taille: string | number | undefined, defaut: number): number {
  if (typeof taille === 'number') return Math.round(taille * 0.75 * 100);
  const m = /^([\d.]+)(px|pt)?$/.exec(String(taille ?? '').trim());
  if (!m) return defaut;
  return Math.round((m[2] === 'pt' ? Number(m[1]) : Number(m[1]) * 0.75) * 100);
}

const ALGN: Record<string, string> = { center: 'ctr', right: 'r', justify: 'just', left: 'l', centre: 'ctr', droite: 'r', gauche: 'l' };

function paragraphesPptx(e: ElementTexte, couleurParDefaut: string, police: string, liens: (href: string) => string): string {
  const sz = centiemes(e.taille, 2400);
  const blocs: Array<{ p: JSONContent; puce: 'aucune' | 'puce' | 'numero'; niveau: number }> = [];
  const parcourir = (contenu: JSONContent[] | undefined, puce: 'aucune' | 'puce' | 'numero', niveau: number) => {
    for (const n of contenu ?? []) {
      if (n.type === 'paragraph' || n.type === 'heading') blocs.push({ p: n, puce, niveau });
      else if (n.type === 'bulletList' || n.type === 'orderedList') for (const item of n.content ?? []) parcourir(item.content, n.type === 'bulletList' ? 'puce' : 'numero', puce === 'aucune' ? niveau : niveau + 1);
      else if (n.type === 'blockquote') parcourir(n.content, puce, niveau);
    }
  };
  parcourir(e.contenu.content, 'aucune', 0);
  if (!blocs.length) blocs.push({ p: { type: 'paragraph' }, puce: 'aucune', niveau: 0 });
  return blocs
    .map(({ p, puce, niveau }) => {
      const algn = ALGN[p.attrs?.textAlign ?? e.align ?? 'gauche'];
      const marge = puce === 'aucune' ? '' : ` marL="${342900 + niveau * 457200}" indent="-342900"${niveau ? ` lvl="${Math.min(8, niveau)}"` : ''}`;
      const puceXml =
        puce === 'puce'
          ? '<a:buFont typeface="Arial"/><a:buChar char="•"/>'
          : puce === 'numero'
            ? '<a:buFont typeface="+mj-lt"/><a:buAutoNum type="arabicPeriod"/>'
            : '<a:buNone/>';
      const runs = (p.content ?? [])
        .map((r) => {
          if (r.type === 'hardBreak') return '<a:br/>';
          if (r.type !== 'text' || !r.text) return '';
          const m = r.marks ?? [];
          const style = m.find((x) => x.type === 'textStyle')?.attrs ?? {};
          const a = [
            `lang="fr-FR" sz="${centiemes(style.fontSize, sz)}"`,
            m.some((x) => x.type === 'bold') || e.role === 'titre' ? 'b="1"' : '',
            m.some((x) => x.type === 'italic') ? 'i="1"' : '',
            m.some((x) => x.type === 'underline' || x.type === 'link') ? 'u="sng"' : '',
            m.some((x) => x.type === 'strike') ? 'strike="sngStrike"' : '',
            'dirty="0"',
          ].filter(Boolean);
          const lien = m.find((x) => x.type === 'link')?.attrs?.href;
          const surligne = m.find((x) => x.type === 'highlight')?.attrs?.color;
          return (
            `<a:r><a:rPr ${a.join(' ')}>${remplissage(style.color) || remplissage(couleurParDefaut)}${hex(surligne) ? `<a:highlight><a:srgbClr val="${hex(surligne)}"/></a:highlight>` : ''}` +
            `<a:latin typeface="${echapper(premierePolice(style.fontFamily ?? police))}"/>${lien ? `<a:hlinkClick r:id="${liens(lien)}"/>` : ''}</a:rPr><a:t>${echapper(r.text)}</a:t></a:r>`
          );
        })
        .join('');
      return `<a:p><a:pPr algn="${algn}"${marge}>${puceXml}</a:pPr>${runs}<a:endParaRPr lang="fr-FR" sz="${sz}" dirty="0"/></a:p>`;
    })
    .join('');
}

const GEOMETRIE: Record<string, string> = { rectangle: 'rect', arrondi: 'roundRect', ellipse: 'ellipse', fleche: 'rightArrow' };
const ANCRE: Record<string, string> = { haut: 't', milieu: 'ctr', bas: 'b' };

const THEME_XML = (police: string) => `${ENTETE}<a:theme xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" name="Lanterne"><a:themeElements>
<a:clrScheme name="Lanterne"><a:dk1><a:srgbClr val="14110E"/></a:dk1><a:lt1><a:srgbClr val="FFFFFF"/></a:lt1><a:dk2><a:srgbClr val="2B2622"/></a:dk2><a:lt2><a:srgbClr val="F7F4EF"/></a:lt2><a:accent1><a:srgbClr val="EA580C"/></a:accent1><a:accent2><a:srgbClr val="257DE0"/></a:accent2><a:accent3><a:srgbClr val="00A884"/></a:accent3><a:accent4><a:srgbClr val="E09C00"/></a:accent4><a:accent5><a:srgbClr val="6A4CE2"/></a:accent5><a:accent6><a:srgbClr val="EC4647"/></a:accent6><a:hlink><a:srgbClr val="1D4ED8"/></a:hlink><a:folHlink><a:srgbClr val="6D28D9"/></a:folHlink></a:clrScheme>
<a:fontScheme name="Lanterne"><a:majorFont><a:latin typeface="${echapper(police)}"/><a:ea typeface=""/><a:cs typeface=""/></a:majorFont><a:minorFont><a:latin typeface="${echapper(police)}"/><a:ea typeface=""/><a:cs typeface=""/></a:minorFont></a:fontScheme>
<a:fmtScheme name="Lanterne"><a:fillStyleLst><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:fillStyleLst>
<a:lnStyleLst><a:ln w="6350"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln><a:ln w="12700"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln><a:ln w="19050"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln></a:lnStyleLst>
<a:effectStyleLst><a:effectStyle><a:effectLst/></a:effectStyle><a:effectStyle><a:effectLst/></a:effectStyle><a:effectStyle><a:effectLst/></a:effectStyle></a:effectStyleLst>
<a:bgFillStyleLst><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:bgFillStyleLst></a:fmtScheme>
</a:themeElements><a:objectDefaults/><a:extraClrSchemeLst/></a:theme>`;

const CLR_MAP = '<p:clrMap bg1="lt1" tx1="dk1" bg2="lt2" tx2="dk2" accent1="accent1" accent2="accent2" accent3="accent3" accent4="accent4" accent5="accent5" accent6="accent6" hlink="hlink" folHlink="folHlink"/>';
const rels = (liste: string[]) => `${ENTETE}<Relationships xmlns="${PKG}">${liste.join('')}</Relationships>`;
const rel = (id: string, type: string, cible: string, externe = false) => `<Relationship Id="${id}" Type="${R}/${type}" Target="${echapper(cible)}"${externe ? ' TargetMode="External"' : ''}/>`;

export function ecrirePptx(pres: Presentation, titre: string): { octets: Uint8Array; avertissements: string[] } {
  const theme = themeDe(pres.theme);
  const police = premierePolice(theme.police);
  const fichiers: Record<string, Uint8Array> = {};
  const avertissements = new Set<string>();
  const medias = new Map<string, string>();
  const types = new Set<string>();
  const ecrire = (nom: string, xml: string) => (fichiers[nom] = strToU8(xml));

  pres.diapos.forEach((d, i) => {
    const n = i + 1;
    const relations = [rel('rId1', 'slideLayout', '../slideLayouts/slideLayout1.xml')];
    const idRel = () => `rId${relations.length + 1}`;
    const lien = (href: string) => {
      const id = idRel();
      relations.push(rel(id, 'hyperlink', href, true));
      return id;
    };
    let id = 2;
    const formes = d.elements
      .map((e) => {
        const nid = id++;
        if (e.type === 'image') {
          const lu = depuisDataUrl(e.src);
          if (!lu) {
            avertissements.add('Une image venue d’Internet n’a pas été recopiée dans le fichier PowerPoint.');
            return '';
          }
          let media = medias.get(e.src);
          if (!media) {
            const ext = extensionDe(lu.mime);
            media = `image${medias.size + 1}.${ext}`;
            medias.set(e.src, media);
            types.add(ext);
            fichiers[`ppt/media/${media}`] = lu.octets;
          }
          const rid = idRel();
          relations.push(rel(rid, 'image', `../media/${media}`));
          return `<p:pic><p:nvPicPr><p:cNvPr id="${nid}" name="Image ${nid}"/><p:cNvPicPr><a:picLocks noChangeAspect="1"/></p:cNvPicPr><p:nvPr/></p:nvPicPr><p:blipFill><a:blip r:embed="${rid}"/><a:stretch><a:fillRect/></a:stretch></p:blipFill><p:spPr>${xfrm(e)}<a:prstGeom prst="rect"><a:avLst/></a:prstGeom></p:spPr></p:pic>`;
        }
        if (e.type === 'forme')
          return `<p:sp><p:nvSpPr><p:cNvPr id="${nid}" name="Forme ${nid}"/><p:cNvSpPr/><p:nvPr/></p:nvSpPr><p:spPr>${xfrm(e)}<a:prstGeom prst="${GEOMETRIE[e.forme]}"><a:avLst/></a:prstGeom>${remplissage(e.couleur)}<a:ln><a:noFill/></a:ln></p:spPr></p:sp>`;
        const couleur = e.couleur ?? (e.role === 'titre' ? theme.titre : theme.texte);
        const policeTexte = premierePolice(e.role === 'titre' ? theme.policeTitre : theme.police);
        return (
          `<p:sp><p:nvSpPr><p:cNvPr id="${nid}" name="${e.role === 'titre' ? 'Titre' : 'Texte'} ${nid}"/><p:cNvSpPr txBox="1"/><p:nvPr/></p:nvSpPr><p:spPr>${xfrm(e)}<a:prstGeom prst="rect"><a:avLst/></a:prstGeom>${remplissage(e.fond) || '<a:noFill/>'}</p:spPr>` +
          `<p:txBody><a:bodyPr wrap="square" lIns="91440" tIns="45720" rIns="91440" bIns="45720" anchor="${ANCRE[e.vertical ?? 'haut']}"><a:normAutofit/></a:bodyPr><a:lstStyle/>${paragraphesPptx(e, couleur, policeTexte, lien)}</p:txBody></p:sp>`
        );
      })
      .join('');
    const fond = d.fond ?? theme.fond;
    const bandeau = theme.bandeau && !d.fond ? `<p:sp><p:nvSpPr><p:cNvPr id="${id++}" name="Bandeau"/><p:cNvSpPr/><p:nvPr/></p:nvSpPr><p:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${CX}" cy="${emu(12)}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom>${remplissage(theme.bandeau)}<a:ln><a:noFill/></a:ln></p:spPr></p:sp>` : '';
    const transition = d.transition === 'fondu' ? '<p:transition spd="med"><p:fade/></p:transition>' : d.transition === 'glisser' ? '<p:transition spd="med"><p:push dir="l"/></p:transition>' : '';
    if (d.notes.trim()) {
      relations.push(rel(idRel(), 'notesSlide', `../notesSlides/notesSlide${n}.xml`));
      ecrire(
        `ppt/notesSlides/notesSlide${n}.xml`,
        `${ENTETE}<p:notes ${NS}><p:cSld><p:spTree>${groupe}<p:sp><p:nvSpPr><p:cNvPr id="2" name="Image de la diapositive"/><p:cNvSpPr><a:spLocks noGrp="1" noRot="1" noChangeAspect="1"/></p:cNvSpPr><p:nvPr><p:ph type="sldImg"/></p:nvPr></p:nvSpPr><p:spPr/></p:sp>` +
          `<p:sp><p:nvSpPr><p:cNvPr id="3" name="Notes"/><p:cNvSpPr><a:spLocks noGrp="1"/></p:cNvSpPr><p:nvPr><p:ph type="body" idx="1"/></p:nvPr></p:nvSpPr><p:spPr/><p:txBody><a:bodyPr/><a:lstStyle/>` +
          d.notes
            .split('\n')
            .map((l) => `<a:p><a:r><a:rPr lang="fr-FR" dirty="0"/><a:t>${echapper(l)}</a:t></a:r></a:p>`)
            .join('') +
          `</p:txBody></p:sp></p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:notes>`,
      );
      ecrire(`ppt/notesSlides/_rels/notesSlide${n}.xml.rels`, rels([rel('rId1', 'notesMaster', '../notesMasters/notesMaster1.xml'), rel('rId2', 'slide', `../slides/slide${n}.xml`)]));
    }
    ecrire(
      `ppt/slides/slide${n}.xml`,
      `${ENTETE}<p:sld ${NS}><p:cSld><p:bg><p:bgPr>${remplissage(fond) || '<a:solidFill><a:srgbClr val="FFFFFF"/></a:solidFill>'}<a:effectLst/></p:bgPr></p:bg><p:spTree>${groupe}${bandeau}${formes}</p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr>${transition}</p:sld>`,
    );
    ecrire(`ppt/slides/_rels/slide${n}.xml.rels`, rels(relations));
  });

  const avecNotes = pres.diapos.some((d) => d.notes.trim());
  const nDiapos = pres.diapos.length;
  ecrire(
    'ppt/presentation.xml',
    `${ENTETE}<p:presentation ${NS} saveSubsetFonts="1"><p:sldMasterIdLst><p:sldMasterId id="2147483648" r:id="rId1"/></p:sldMasterIdLst>${avecNotes ? '<p:notesMasterIdLst><p:notesMasterId r:id="rId6"/></p:notesMasterIdLst>' : ''}` +
      `<p:sldIdLst>${pres.diapos.map((_, i) => `<p:sldId id="${256 + i}" r:id="rId${10 + i}"/>`).join('')}</p:sldIdLst><p:sldSz cx="${CX}" cy="${CY}"/><p:notesSz cx="6858000" cy="9144000"/></p:presentation>`,
  );
  ecrire(
    'ppt/_rels/presentation.xml.rels',
    rels([
      rel('rId1', 'slideMaster', 'slideMasters/slideMaster1.xml'),
      rel('rId2', 'theme', 'theme/theme1.xml'),
      rel('rId3', 'presProps', 'presProps.xml'),
      rel('rId4', 'viewProps', 'viewProps.xml'),
      rel('rId5', 'tableStyles', 'tableStyles.xml'),
      ...(avecNotes ? [rel('rId6', 'notesMaster', 'notesMasters/notesMaster1.xml')] : []),
      ...pres.diapos.map((_, i) => rel(`rId${10 + i}`, 'slide', `slides/slide${i + 1}.xml`)),
    ]),
  );
  ecrire('ppt/presProps.xml', `${ENTETE}<p:presentationPr ${NS}/>`);
  ecrire('ppt/viewProps.xml', `${ENTETE}<p:viewPr ${NS}><p:normalViewPr><p:restoredLeft sz="15620"/><p:restoredTop sz="94660"/></p:normalViewPr><p:gridSpacing cx="76200" cy="76200"/></p:viewPr>`);
  ecrire('ppt/tableStyles.xml', `${ENTETE}<a:tblStyleLst xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" def="{5C22544A-7EE6-4342-B048-85BDC9FD1C3A}"/>`);
  ecrire(
    'ppt/slideMasters/slideMaster1.xml',
    `${ENTETE}<p:sldMaster ${NS}><p:cSld><p:bg><p:bgRef idx="1001"><a:schemeClr val="bg1"/></p:bgRef></p:bg><p:spTree>${groupe}</p:spTree></p:cSld>${CLR_MAP}<p:sldLayoutIdLst><p:sldLayoutId id="2147483649" r:id="rId1"/></p:sldLayoutIdLst><p:txStyles><p:titleStyle/><p:bodyStyle/><p:otherStyle/></p:txStyles></p:sldMaster>`,
  );
  ecrire('ppt/slideMasters/_rels/slideMaster1.xml.rels', rels([rel('rId1', 'slideLayout', '../slideLayouts/slideLayout1.xml'), rel('rId2', 'theme', '../theme/theme1.xml')]));
  ecrire('ppt/slideLayouts/slideLayout1.xml', `${ENTETE}<p:sldLayout ${NS} type="blank" preserve="1"><p:cSld name="Vide"><p:spTree>${groupe}</p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sldLayout>`);
  ecrire('ppt/slideLayouts/_rels/slideLayout1.xml.rels', rels([rel('rId1', 'slideMaster', '../slideMasters/slideMaster1.xml')]));
  ecrire('ppt/theme/theme1.xml', THEME_XML(police));
  if (avecNotes) {
    ecrire(
      'ppt/notesMasters/notesMaster1.xml',
      `${ENTETE}<p:notesMaster ${NS}><p:cSld><p:bg><p:bgRef idx="1001"><a:schemeClr val="bg1"/></p:bgRef></p:bg><p:spTree>${groupe}</p:spTree></p:cSld>${CLR_MAP}<p:notesStyle/></p:notesMaster>`,
    );
    ecrire('ppt/notesMasters/_rels/notesMaster1.xml.rels', rels([rel('rId1', 'theme', '../theme/theme2.xml')]));
    ecrire('ppt/theme/theme2.xml', THEME_XML(police));
  }
  ecrire(
    'docProps/core.xml',
    `${ENTETE}<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title>${echapper(titre)}</dc:title><dc:creator>Lanterne (Goupil)</dc:creator></cp:coreProperties>`,
  );
  ecrire('_rels/.rels', rels([`<Relationship Id="rId1" Type="${R}/officeDocument" Target="ppt/presentation.xml"/>`, `<Relationship Id="rId2" Type="${PKG}/metadata/core-properties" Target="docProps/core.xml"/>`]));
  const ct = 'application/vnd.openxmlformats-officedocument.presentationml';
  ecrire(
    '[Content_Types].xml',
    `${ENTETE}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>` +
      [...types].map((x) => `<Default Extension="${x}" ContentType="${mimeDe(`a.${x}`)}"/>`).join('') +
      `<Override PartName="/ppt/presentation.xml" ContentType="${ct}.presentation.main+xml"/>` +
      `<Override PartName="/ppt/slideMasters/slideMaster1.xml" ContentType="${ct}.slideMaster+xml"/>` +
      `<Override PartName="/ppt/slideLayouts/slideLayout1.xml" ContentType="${ct}.slideLayout+xml"/>` +
      Array.from({ length: nDiapos }, (_, i) => `<Override PartName="/ppt/slides/slide${i + 1}.xml" ContentType="${ct}.slide+xml"/>`).join('') +
      pres.diapos.map((d, i) => (d.notes.trim() ? `<Override PartName="/ppt/notesSlides/notesSlide${i + 1}.xml" ContentType="${ct}.notesSlide+xml"/>` : '')).join('') +
      (avecNotes ? `<Override PartName="/ppt/notesMasters/notesMaster1.xml" ContentType="${ct}.notesMaster+xml"/><Override PartName="/ppt/theme/theme2.xml" ContentType="application/vnd.openxmlformats-officedocument.theme+xml"/>` : '') +
      `<Override PartName="/ppt/theme/theme1.xml" ContentType="application/vnd.openxmlformats-officedocument.theme+xml"/>` +
      `<Override PartName="/ppt/presProps.xml" ContentType="${ct}.presProps+xml"/><Override PartName="/ppt/viewProps.xml" ContentType="${ct}.viewProps+xml"/><Override PartName="/ppt/tableStyles.xml" ContentType="${ct}.tableStyles+xml"/>` +
      '<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>',
  );
  return { octets: zipSync(fichiers, { level: 6 }), avertissements: [...avertissements] };
}

// --- Lecture --------------------------------------------------------------------------------------------------------

type Fichiers = Record<string, Uint8Array>;
const lireTexte = (f: Fichiers, nom: string) => (f[nom] ? strFromU8(f[nom]) : undefined);

/** Chemin d'une cible de relation, à partir du fichier qui la cite. */
function resoudre(depuis: string, cible: string): string {
  if (cible.startsWith('/')) return cible.slice(1);
  const parties = depuis.split('/').slice(0, -1);
  for (const p of cible.split('/')) {
    if (p === '..') parties.pop();
    else if (p !== '.') parties.push(p);
  }
  return parties.join('/');
}

function relationsDe(f: Fichiers, partie: string): Map<string, { type: string; cible: string; externe: boolean }> {
  const dossier = partie.split('/').slice(0, -1).join('/');
  const nom = partie.split('/').pop();
  const xml = lireTexte(f, `${dossier}/_rels/${nom}.rels`) ?? '';
  const sortie = new Map<string, { type: string; cible: string; externe: boolean }>();
  for (const r of enfants(enfant(lireXml(xml), 'Relationships'), 'Relationship')) {
    const externe = attr(r, 'TargetMode') === 'External';
    sortie.set(attr(r, 'Id') ?? '', { type: (attr(r, 'Type') ?? '').split('/').pop() ?? '', cible: externe ? (attr(r, 'Target') ?? '') : resoudre(partie, attr(r, 'Target') ?? ''), externe });
  }
  return sortie;
}

function chercheXml(e: Xml | undefined, nom: string): Xml | undefined {
  if (!e) return undefined;
  for (const x of e.enfants) {
    if (x.nom === nom) return x;
    const y = chercheXml(x, nom);
    if (y) return y;
  }
  return undefined;
}

type Couleurs = Record<string, string>;

function couleurDe(conteneur: Xml | undefined, couleurs: Couleurs): string | undefined {
  const plein = enfant(conteneur, 'solidFill');
  if (!plein) return undefined;
  const srgb = enfant(plein, 'srgbClr');
  if (srgb) return `#${(attr(srgb, 'val') ?? '000000').toLowerCase()}`;
  const schema = enfant(plein, 'schemeClr');
  if (schema) return couleurs[attr(schema, 'val') ?? ''];
  return undefined;
}

type Place = { x: number; y: number; l: number; h: number };

function placeDe(spPr: Xml | undefined, echelle: number): Place | null {
  const x = enfant(spPr, 'xfrm');
  const off = enfant(x, 'off');
  const ext = enfant(x, 'ext');
  if (!off || !ext) return null;
  return { x: Number(attr(off, 'x')) / echelle, y: Number(attr(off, 'y')) / echelle, l: Number(attr(ext, 'cx')) / echelle, h: Number(attr(ext, 'cy')) / echelle };
}

/** Espaces réservés (titre, corps…) d'une disposition ou d'un masque : leur position. */
function espacesReserves(xml: string | undefined, echelle: number): Array<{ type: string; idx: string; place: Place }> {
  if (!xml) return [];
  const sortie: Array<{ type: string; idx: string; place: Place }> = [];
  const arbre = chercheXml(lireXml(xml), 'spTree');
  for (const sp of enfants(arbre, 'sp')) {
    const ph = chercheXml(enfant(sp, 'nvSpPr'), 'ph');
    const place = placeDe(enfant(sp, 'spPr'), echelle);
    if (ph && place) sortie.push({ type: attr(ph, 'type') ?? 'body', idx: attr(ph, 'idx') ?? '', place });
  }
  return sortie;
}

export function lirePptx(octets: Uint8Array): { presentation: Presentation; avertissements: string[] } {
  let f: Fichiers;
  try {
    f = unzipSync(octets);
  } catch {
    throw new Error('Ce fichier n’est pas une présentation PowerPoint lisible.');
  }
  const presXml = lireTexte(f, 'ppt/presentation.xml');
  if (!presXml) throw new Error('Ce fichier n’est pas une présentation PowerPoint (ppt/presentation.xml manque).');
  const racine = enfant(lireXml(presXml), 'presentation');
  const sldSz = enfant(racine, 'sldSz');
  const largeur = Number(attr(sldSz, 'cx')) || CX;
  const hauteur = Number(attr(sldSz, 'cy')) || CY;
  const echelle = largeur / LARGEUR;
  const avertissements = new Set<string>();
  if (Math.abs(largeur / hauteur - 16 / 9) > 0.02) avertissements.add('La présentation n’est pas au format 16:9 : les diapositives sont adaptées, des éléments peuvent déborder.');
  const relPres = relationsDe(f, 'ppt/presentation.xml');

  // Couleurs du thème (pour les couleurs « du schéma »).
  const couleurs: Couleurs = {};
  const themeRel = [...relPres.values()].find((r) => r.type === 'theme');
  const clrScheme = chercheXml(lireXml(lireTexte(f, themeRel?.cible ?? '') ?? ''), 'clrScheme');
  for (const c of clrScheme?.enfants ?? []) {
    const v = attr(enfant(c, 'srgbClr'), 'val') ?? attr(enfant(c, 'sysClr'), 'lastClr');
    if (v) couleurs[c.nom] = `#${v.toLowerCase()}`;
  }
  Object.assign(couleurs, { tx1: couleurs.dk1, bg1: couleurs.lt1, tx2: couleurs.dk2, bg2: couleurs.lt2 });

  const diapos: Diapo[] = [];
  for (const sldId of enfants(enfant(racine, 'sldIdLst'), 'sldId')) {
    const partie = relPres.get(attr(sldId, 'r:id') ?? '')?.cible;
    const xml = partie ? lireTexte(f, partie) : undefined;
    if (!partie || !xml) continue;
    const relSlide = relationsDe(f, partie);
    const disposition = [...relSlide.values()].find((r) => r.type === 'slideLayout')?.cible;
    const masque = disposition ? [...relationsDe(f, disposition).values()].find((r) => r.type === 'slideMaster')?.cible : undefined;
    const reserves = [...espacesReserves(disposition ? lireTexte(f, disposition) : undefined, echelle), ...espacesReserves(masque ? lireTexte(f, masque) : undefined, echelle)];
    const placeReservee = (ph: Xml) => {
      const type = attr(ph, 'type') ?? 'body';
      const idx = attr(ph, 'idx') ?? '';
      const memeType = (t: string) => t === type || (type === 'ctrTitle' && t === 'title') || (type === 'subTitle' && t === 'body') || (type === 'obj' && t === 'body');
      return (reserves.find((r) => idx && r.idx === idx) ?? reserves.find((r) => memeType(r.type)))?.place ?? null;
    };

    const doc = lireXml(xml);
    const cSld = chercheXml(doc, 'cSld');
    const fond = couleurDe(enfant(enfant(cSld, 'bg'), 'bgPr'), couleurs);
    const elements: Element[] = [];
    const parcourir = (arbre: Xml | undefined, transformer: (p: Place) => Place) => {
      for (const x of arbre?.enfants ?? []) {
        if (x.nom === 'grpSp') {
          const gx = enfant(enfant(x, 'grpSpPr'), 'xfrm');
          const off = enfant(gx, 'off');
          const ext = enfant(gx, 'ext');
          const chOff = enfant(gx, 'chOff');
          const chExt = enfant(gx, 'chExt');
          if (off && ext && chOff && chExt) {
            const kx = Number(attr(ext, 'cx')) / (Number(attr(chExt, 'cx')) || 1);
            const ky = Number(attr(ext, 'cy')) / (Number(attr(chExt, 'cy')) || 1);
            const ox = Number(attr(off, 'x')) / echelle;
            const oy = Number(attr(off, 'y')) / echelle;
            const cx = Number(attr(chOff, 'x')) / echelle;
            const cy = Number(attr(chOff, 'y')) / echelle;
            parcourir(x, (p) => transformer({ x: ox + (p.x - cx) * kx, y: oy + (p.y - cy) * ky, l: p.l * kx, h: p.h * ky }));
          } else parcourir(x, transformer);
          continue;
        }
        if (x.nom === 'pic') {
          const blip = chercheXml(enfant(x, 'blipFill'), 'blip');
          const r = relSlide.get(attr(blip, 'embed') ?? '');
          const place = placeDe(enfant(x, 'spPr'), echelle);
          const octetsImage = r && !r.externe ? f[r.cible] : undefined;
          if (octetsImage && place) elements.push({ id: identifiant('i'), type: 'image', src: versDataUrl(octetsImage, mimeDe(r!.cible)), ...transformer(place) });
          else avertissements.add('Une image de la présentation n’a pas pu être lue.');
          continue;
        }
        if (x.nom === 'graphicFrame') {
          avertissements.add('Les tableaux et graphiques PowerPoint ne sont pas encore repris par Lanterne.');
          continue;
        }
        if (x.nom !== 'sp') continue;
        const ph = chercheXml(enfant(x, 'nvSpPr'), 'ph');
        const spPr = enfant(x, 'spPr');
        const place = placeDe(spPr, echelle) ?? (ph ? placeReservee(ph) : null);
        if (!place) continue;
        const corps = enfant(x, 'txBody');
        const typePh = ph ? (attr(ph, 'type') ?? 'body') : null;
        const role: Role = typePh === 'title' || typePh === 'ctrTitle' ? 'titre' : typePh === 'subTitle' ? 'sous-titre' : typePh ? 'corps' : 'libre';
        if (typePh && ['sldNum', 'dt', 'ftr'].includes(typePh)) continue;
        const paragraphes = enfants(corps, 'p');
        const aDuTexte = paragraphes.some((p) => enfants(p, 'r').some((r) => (enfant(r, 't')?.texte ?? '').trim()));
        const geometrie = attr(enfant(spPr, 'prstGeom'), 'prst') ?? 'rect';
        const remplie = couleurDe(spPr, couleurs);
        if (!aDuTexte) {
          if (remplie) {
            const forme = geometrie === 'ellipse' ? 'ellipse' : geometrie === 'roundRect' ? 'arrondi' : /Arrow/.test(geometrie) ? 'fleche' : 'rectangle';
            elements.push({ id: identifiant('f'), type: 'forme', forme, couleur: remplie, ...transformer(place) });
          }
          continue;
        }
        const tailleParDefaut = role === 'titre' ? 44 : role === 'corps' ? 28 : 18;
        let taille = 0;
        const blocs: JSONContent[] = [];
        let liste: JSONContent | null = null;
        for (const p of paragraphes) {
          const pPr = enfant(p, 'pPr');
          const algn = attr(pPr, 'algn');
          const textAlign = algn === 'ctr' ? 'center' : algn === 'r' ? 'right' : algn === 'just' ? 'justify' : undefined;
          const contenu: JSONContent[] = [];
          for (const r of p.enfants) {
            if (r.nom === 'br') {
              contenu.push({ type: 'hardBreak' });
              continue;
            }
            if (r.nom !== 'r') continue;
            const t = enfant(r, 't')?.texte ?? '';
            if (!t) continue;
            const rPr = enfant(r, 'rPr');
            const marques: NonNullable<JSONContent['marks']> = [];
            if (attr(rPr, 'b') === '1') marques.push({ type: 'bold' });
            if (attr(rPr, 'i') === '1') marques.push({ type: 'italic' });
            if (attr(rPr, 'u') && attr(rPr, 'u') !== 'none') marques.push({ type: 'underline' });
            if (attr(rPr, 'strike') && attr(rPr, 'strike') !== 'noStrike') marques.push({ type: 'strike' });
            const sz = Number(attr(rPr, 'sz'));
            if (sz && !taille) taille = sz / 100 / 0.75;
            const couleur = couleurDe(rPr, couleurs);
            const style: Record<string, string> = {};
            if (couleur) style.color = couleur;
            if (sz && taille && Math.abs(sz / 100 / 0.75 - taille) > 1) style.fontSize = `${Math.round(sz / 100 / 0.75)}px`;
            if (Object.keys(style).length) marques.push({ type: 'textStyle', attrs: style });
            const lien = relSlide.get(attr(enfant(rPr, 'hlinkClick'), 'id') ?? '');
            if (lien?.externe && /^(https?:|mailto:)/.test(lien.cible)) marques.push({ type: 'link', attrs: { href: lien.cible } });
            contenu.push({ type: 'text', text: t, ...(marques.length ? { marks: marques } : {}) });
          }
          const paragraphe: JSONContent = { type: 'paragraph', ...(textAlign ? { attrs: { textAlign } } : {}), ...(contenu.length ? { content: contenu } : {}) };
          const puce = enfant(pPr, 'buChar') || enfant(pPr, 'buAutoNum') || (role === 'corps' && !enfant(pPr, 'buNone') && contenu.length);
          if (puce) {
            const type = enfant(pPr, 'buAutoNum') ? 'orderedList' : 'bulletList';
            if (!liste || liste.type !== type) {
              liste = { type, content: [] };
              blocs.push(liste);
            }
            liste.content!.push({ type: 'listItem', content: [paragraphe] });
          } else {
            liste = null;
            blocs.push(paragraphe);
          }
        }
        const anchor = attr(enfant(corps, 'bodyPr'), 'anchor');
        const algnPremier = attr(enfant(paragraphes[0], 'pPr'), 'algn');
        elements.push({
          id: identifiant('t'),
          type: 'texte',
          role,
          contenu: { type: 'doc', content: blocs },
          taille: Math.round(taille || tailleParDefaut / 0.75),
          // Texte sans couleur dans le fichier : la couleur du texte de PowerPoint, pas celle du thème de Lanterne.
          couleur: couleurs.dk1 ?? '#000000',
          ...(remplie ? { fond: remplie } : {}),
          align: algnPremier === 'ctr' ? 'centre' : algnPremier === 'r' ? 'droite' : undefined,
          vertical: anchor === 'ctr' ? 'milieu' : anchor === 'b' ? 'bas' : role === 'titre' ? 'milieu' : 'haut',
          ...transformer(place),
        } satisfies ElementTexte);
      }
    };
    parcourir(chercheXml(cSld, 'spTree'), (p) => p);

    // Notes de l'orateur.
    let notes = '';
    const partieNotes = [...relSlide.values()].find((r) => r.type === 'notesSlide')?.cible;
    if (partieNotes) {
      const arbre = chercheXml(lireXml(lireTexte(f, partieNotes) ?? ''), 'spTree');
      for (const sp of enfants(arbre, 'sp')) {
        if (attr(chercheXml(enfant(sp, 'nvSpPr'), 'ph'), 'type') !== 'body') continue;
        notes = enfants(enfant(sp, 'txBody'), 'p')
          .map((p) => enfants(p, 'r').map((r) => enfant(r, 't')?.texte ?? '').join(''))
          .join('\n')
          .trim();
      }
    }
    const transitionXml = chercheXml(doc, 'transition');
    const transition: Transition = !transitionXml ? 'aucune' : chercheXml(transitionXml, 'push') || chercheXml(transitionXml, 'wipe') ? 'glisser' : 'fondu';
    const aUnTitre = elements.some((e) => e.type === 'texte' && e.role === 'titre');
    diapos.push({ id: identifiant('d'), disposition: aUnTitre ? 'titre-contenu' : 'vide', elements, notes, transition, fond: fond ?? couleurs.lt1 ?? '#ffffff' });
  }
  if (!diapos.length) throw new Error('Cette présentation ne contient aucune diapositive lisible.');
  return { presentation: { theme: 'renard', diapos }, avertissements: [...avertissements] };
}

