// Fichiers .xlsx (Excel, LibreOffice, Google Sheets) : écrits à partir du classeur, et ouverts au mieux de ce que
// Boulier connaît. Les formules sont en anglais dans le fichier (SOMME → SUM, « ; » → « , »), avec leur dernière valeur
// calculée pour les logiciels qui ne recalculent pas.

import { strFromU8, strToU8, unzipSync, zipSync } from 'fflate';
import { attr, cherche, echapper, enfant, enfants, lireXml, texteDe, tous, type Element } from '../commun/xml';
import { adresse, lettres, lirePlage } from './adresses';
import { Calcul } from './calcul';
import { feuilleVide, LARGEUR_COLONNE, type Classeur, type Condition, type Feuille, type Style, type StyleRegle } from './classeur';
import { estErreur, interpreter, type Valeur } from './format';
import { decaler, traduire } from './formules';
import { lignesMasquees, texteFiltre } from './operations';

const NS = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
const NS_R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const ENTETE = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';

const ERREURS_EN: Record<string, string> = {
  '#DIV/0!': '#DIV/0!',
  '#VALEUR!': '#VALUE!',
  '#REF!': '#REF!',
  '#NOM?': '#NAME?',
  '#N/A': '#N/A',
  '#NOMBRE!': '#NUM!',
};
const OPERATEURS: Record<Exclude<Condition, 'contient'>, string> = {
  sup: 'greaterThan',
  supEgal: 'greaterThanOrEqual',
  inf: 'lessThan',
  infEgal: 'lessThanOrEqual',
  egal: 'equal',
  diff: 'notEqual',
  entre: 'between',
};

const couleurXlsx = (c: string) => `FF${c.replace('#', '').toUpperCase().padStart(6, '0').slice(0, 6)}`;
const largeurXlsx = (px: number) => Math.round(((px - 5) / 7) * 100) / 100;
const nombreXlsx = (n: number) => (Number.isInteger(n) ? String(n) : String(Number(n.toPrecision(15))));

function codeFormat(st: Style): string | null {
  const d = st.decimales;
  const zeros = (n: number) => (n > 0 ? `.${'0'.repeat(n)}` : '');
  switch (st.format) {
    case 'nombre':
      return `#,##0${zeros(d ?? 2)}`;
    case 'pourcent':
      return `0${zeros(d ?? 0)}%`;
    case 'euro':
      return `#,##0${zeros(d ?? 2)}\\ "€"`;
    case 'date':
      return 'dd/mm/yyyy';
    case 'texte':
      return '@';
    default:
      return d === undefined ? null : `0${zeros(d)}`;
  }
}

/** Styles du fichier : chaque combinaison différente de police, fond, bordure, alignement et format devient un « xf ». */
class Styles {
  private polices: string[] = ['<font><sz val="11"/><name val="Calibri"/><family val="2"/></font>'];
  private fonds: string[] = ['<fill><patternFill patternType="none"/></fill>', '<fill><patternFill patternType="gray125"/></fill>'];
  private bordures: string[] = ['<border><left/><right/><top/><bottom/><diagonal/></border>'];
  private formats: string[] = [];
  private xfs: string[] = ['<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>'];
  private dxfs: string[] = [];

  private indice(liste: string[], valeur: string) {
    let i = liste.indexOf(valeur);
    if (i < 0) i = liste.push(valeur) - 1;
    return i;
  }

  xf(st: Style | undefined, valeur?: Valeur): number {
    if (!st || !Object.keys(st).length) return 0;
    const police =
      `<font>${st.gras ? '<b/>' : ''}${st.italique ? '<i/>' : ''}${st.souligne ? '<u/>' : ''}<sz val="11"/>` +
      `${st.couleur ? `<color rgb="${couleurXlsx(st.couleur)}"/>` : ''}<name val="Calibri"/><family val="2"/></font>`;
    const fontId = this.indice(this.polices, police);
    const fillId = st.fond ? this.indice(this.fonds, `<fill><patternFill patternType="solid"><fgColor rgb="${couleurXlsx(st.fond)}"/><bgColor indexed="64"/></patternFill></fill>`) : 0;
    const trait = '<left style="thin"><color auto="1"/></left><right style="thin"><color auto="1"/></right><top style="thin"><color auto="1"/></top><bottom style="thin"><color auto="1"/></bottom><diagonal/>';
    const borderId = st.bordure ? this.indice(this.bordures, `<border>${trait}</border>`) : 0;
    const code = typeof valeur === 'number' || st.format === 'texte' ? codeFormat(st) : null;
    const numFmtId = code === null ? 0 : 164 + this.indice(this.formats, code);
    const horizontal = st.align ? { gauche: 'left', centre: 'center', droite: 'right' }[st.align] : null;
    const xf =
      `<xf numFmtId="${numFmtId}" fontId="${fontId}" fillId="${fillId}" borderId="${borderId}" xfId="0"` +
      `${numFmtId ? ' applyNumberFormat="1"' : ''}${fontId ? ' applyFont="1"' : ''}${fillId ? ' applyFill="1"' : ''}${borderId ? ' applyBorder="1"' : ''}` +
      (horizontal ? ` applyAlignment="1"><alignment horizontal="${horizontal}"/></xf>` : '/>');
    return this.indice(this.xfs, xf);
  }

  dxf(st: StyleRegle): number {
    const police = st.gras || st.couleur ? `<font>${st.gras ? '<b/>' : ''}${st.couleur ? `<color rgb="${couleurXlsx(st.couleur)}"/>` : ''}</font>` : '';
    const fond = st.fond ? `<fill><patternFill><bgColor rgb="${couleurXlsx(st.fond)}"/></patternFill></fill>` : '';
    return this.indice(this.dxfs, `<dxf>${police}${fond}</dxf>`);
  }

  xml(): string {
    const liste = (nom: string, elements: string[]) => `<${nom} count="${elements.length}">${elements.join('')}</${nom}>`;
    const formats = this.formats.length
      ? `<numFmts count="${this.formats.length}">${this.formats.map((code, i) => `<numFmt numFmtId="${164 + i}" formatCode="${echapper(code)}"/>`).join('')}</numFmts>`
      : '';
    return (
      `${ENTETE}<styleSheet xmlns="${NS}">${formats}${liste('fonts', this.polices)}${liste('fills', this.fonds)}${liste('borders', this.bordures)}` +
      '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>' +
      `${liste('cellXfs', this.xfs)}<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>${liste('dxfs', this.dxfs)}</styleSheet>`
    );
  }
}

export type Export = { octets: Uint8Array; avertissements: string[] };

export function ecrireXlsx(classeur: Classeur): Export {
  const calcul = new Calcul(classeur);
  const styles = new Styles();
  const chaines: string[] = [];
  const indexChaines = new Map<string, number>();
  const chaine = (t: string) => {
    let i = indexChaines.get(t);
    if (i === undefined) {
      i = chaines.push(t) - 1;
      indexChaines.set(t, i);
    }
    return i;
  };
  const avertissements: string[] = [];
  const fichiers: Record<string, Uint8Array> = {};

  classeur.feuilles.forEach((feuille, f) => {
    const lignes = new Map<number, string[]>();
    const cles = Object.keys(feuille.cellules)
      .map((cle) => {
        const m = /^([A-Z]+)(\d+)$/.exec(cle)!;
        const col = m[1].split('').reduce((n, c) => n * 26 + c.charCodeAt(0) - 64, 0) - 1;
        return { cle, col, ligne: Number(m[2]) - 1 };
      })
      .sort((a, b) => a.ligne - b.ligne || a.col - b.col);
    for (const { cle, col, ligne } of cles) {
      const cellule = feuille.cellules[cle];
      const v = calcul.valeur(f, col, ligne);
      const s = styles.xf(cellule.st, v);
      const attrStyle = s ? ` s="${s}"` : '';
      let xml: string;
      if (cellule.s.startsWith('=') && cellule.s.length > 1) {
        let formule: string;
        try {
          formule = echapper(traduire(cellule.s.slice(1), 'versAnglais'));
        } catch {
          formule = echapper(cellule.s.slice(1));
        }
        if (typeof v === 'number') xml = `<c r="${cle}"${attrStyle}><f>${formule}</f><v>${nombreXlsx(v)}</v></c>`;
        else if (typeof v === 'boolean') xml = `<c r="${cle}"${attrStyle} t="b"><f>${formule}</f><v>${v ? 1 : 0}</v></c>`;
        else if (estErreur(v)) xml = ERREURS_EN[v.erreur] ? `<c r="${cle}"${attrStyle} t="e"><f>${formule}</f><v>${ERREURS_EN[v.erreur]}</v></c>` : `<c r="${cle}"${attrStyle}><f>${formule}</f></c>`;
        else xml = `<c r="${cle}"${attrStyle} t="str"><f>${formule}</f><v>${echapper(v ?? '')}</v></c>`;
      } else if (v === null) {
        if (!s) continue;
        xml = `<c r="${cle}"${attrStyle}/>`;
      } else if (typeof v === 'number') xml = `<c r="${cle}"${attrStyle}><v>${nombreXlsx(v)}</v></c>`;
      else if (typeof v === 'boolean') xml = `<c r="${cle}"${attrStyle} t="b"><v>${v ? 1 : 0}</v></c>`;
      else xml = `<c r="${cle}"${attrStyle} t="s"><v>${chaine(String(v))}</v></c>`;
      if (!lignes.has(ligne)) lignes.set(ligne, []);
      lignes.get(ligne)!.push(xml);
    }
    const masquees = lignesMasquees(feuille, f, calcul);
    for (const l of masquees) if (!lignes.has(l)) lignes.set(l, []);
    const donnees = [...lignes.entries()]
      .sort((a, b) => a[0] - b[0])
      .map(([l, cellules]) => `<row r="${l + 1}"${masquees.has(l) ? ' hidden="1"' : ''}>${cellules.join('')}</row>`)
      .join('');
    const colonnes = Object.entries(feuille.largeurs)
      .map(([c, px]) => [Number(c), px] as const)
      .sort((a, b) => a[0] - b[0])
      .map(([c, px]) => `<col min="${c + 1}" max="${c + 1}" width="${largeurXlsx(px)}" customWidth="1"/>`)
      .join('');
    let filtre = '';
    if (feuille.filtre && lirePlage(feuille.filtre.plage)) {
      const plage = lirePlage(feuille.filtre.plage)!;
      const colonnesFiltre = Object.entries(feuille.filtre.masques)
        .filter(([, masques]) => masques.length)
        .map(([c, masques]) => {
          const col = Number(c);
          const visibles = new Set<string>();
          for (let l = plage.ligne1 + 1; l <= plage.ligne2; l++) {
            const t = texteFiltre(calcul.valeur(f, col, l), feuille.cellules[adresse(col, l)]);
            if (!masques.includes(t)) visibles.add(t);
          }
          const vides = visibles.delete('(vide)');
          return `<filterColumn colId="${col - plage.col1}"><filters${vides ? ' blank="1"' : ''}>${[...visibles].map((t) => `<filter val="${echapper(t)}"/>`).join('')}</filters></filterColumn>`;
        })
        .join('');
      filtre = `<autoFilter ref="${feuille.filtre.plage}">${colonnesFiltre}</autoFilter>`;
    }
    let priorite = 1;
    const mfc = feuille.regles
      .map((regle) => {
        const dxf = styles.dxf(regle.style);
        const premiere = lirePlage(regle.plage);
        if (!premiere) return '';
        const valeur = (t: string) => {
          const lu = interpreter(t.trim()).valeur;
          return typeof lu === 'number' ? nombreXlsx(lu) : `"${echapper(t.trim().replace(/"/g, '""'))}"`;
        };
        if (regle.condition === 'contient') {
          const texte = regle.valeur.trim().replace(/"/g, '""');
          return `<conditionalFormatting sqref="${regle.plage}"><cfRule type="containsText" dxfId="${dxf}" priority="${priorite++}" operator="containsText" text="${echapper(regle.valeur.trim())}"><formula>NOT(ISERROR(SEARCH("${echapper(texte)}",${adresse(premiere.col1, premiere.ligne1)})))</formula></cfRule></conditionalFormatting>`;
        }
        const formules = regle.condition === 'entre' ? `<formula>${valeur(regle.valeur)}</formula><formula>${valeur(regle.valeur2 ?? '')}</formula>` : `<formula>${valeur(regle.valeur)}</formula>`;
        return `<conditionalFormatting sqref="${regle.plage}"><cfRule type="cellIs" dxfId="${dxf}" priority="${priorite++}" operator="${OPERATEURS[regle.condition]}">${formules}</cfRule></conditionalFormatting>`;
      })
      .join('');
    if (feuille.graphiques.length)
      avertissements.push(`Les graphiques de « ${feuille.nom} » ne sont pas repris dans le fichier .xlsx : les données y sont, le graphique se refait dans le tableur. Le fichier .goupil les garde.`);
    const xml =
      `${ENTETE}<worksheet xmlns="${NS}" xmlns:r="${NS_R}">` +
      `<sheetViews><sheetView workbookViewId="0"${f === classeur.active ? ' tabSelected="1"' : ''}/></sheetViews><sheetFormatPr defaultRowHeight="15"/>` +
      `${colonnes ? `<cols>${colonnes}</cols>` : ''}<sheetData>${donnees}</sheetData>${filtre}${mfc}` +
      '<pageMargins left="0.7" right="0.7" top="0.75" bottom="0.75" header="0.3" footer="0.3"/></worksheet>';
    fichiers[`xl/worksheets/sheet${f + 1}.xml`] = strToU8(xml);
  });

  const feuilles = classeur.feuilles;
  const nomsFiltres = feuilles
    .map((feuille, f) => {
      const plage = feuille.filtre && lirePlage(feuille.filtre.plage);
      if (!plage) return '';
      const nom = `'${feuille.nom.replace(/'/g, "''")}'`;
      return `<definedName name="_xlnm._FilterDatabase" localSheetId="${f}" hidden="1">${echapper(nom)}!$${lettres(plage.col1)}$${plage.ligne1 + 1}:$${lettres(plage.col2)}$${plage.ligne2 + 1}</definedName>`;
    })
    .join('');
  fichiers['[Content_Types].xml'] = strToU8(
    `${ENTETE}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">` +
      '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>' +
      '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>' +
      feuilles.map((_, f) => `<Override PartName="/xl/worksheets/sheet${f + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('') +
      '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' +
      '<Override PartName="/xl/sharedStrings.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sharedStrings+xml"/>' +
      '<Override PartName="/docProps/app.xml" ContentType="application/vnd.openxmlformats-officedocument.extended-properties+xml"/></Types>',
  );
  fichiers['_rels/.rels'] = strToU8(
    `${ENTETE}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">` +
      '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>' +
      '<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/extended-properties" Target="docProps/app.xml"/></Relationships>',
  );
  fichiers['docProps/app.xml'] = strToU8(
    `${ENTETE}<Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties"><Application>Goupil</Application></Properties>`,
  );
  fichiers['xl/workbook.xml'] = strToU8(
    `${ENTETE}<workbook xmlns="${NS}" xmlns:r="${NS_R}"><bookViews><workbookView activeTab="${classeur.active}"/></bookViews><sheets>` +
      feuilles.map((feuille, f) => `<sheet name="${echapper(feuille.nom)}" sheetId="${f + 1}" r:id="rId${f + 1}"/>`).join('') +
      `</sheets>${nomsFiltres ? `<definedNames>${nomsFiltres}</definedNames>` : ''}<calcPr calcId="191029" fullCalcOnLoad="1"/></workbook>`,
  );
  const n = feuilles.length;
  fichiers['xl/_rels/workbook.xml.rels'] = strToU8(
    `${ENTETE}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">` +
      feuilles.map((_, f) => `<Relationship Id="rId${f + 1}" Type="${NS_R}/worksheet" Target="worksheets/sheet${f + 1}.xml"/>`).join('') +
      `<Relationship Id="rId${n + 1}" Type="${NS_R}/styles" Target="styles.xml"/><Relationship Id="rId${n + 2}" Type="${NS_R}/sharedStrings" Target="sharedStrings.xml"/></Relationships>`,
  );
  fichiers['xl/sharedStrings.xml'] = strToU8(
    `${ENTETE}<sst xmlns="${NS}" count="${chaines.length}" uniqueCount="${chaines.length}">` +
      chaines.map((t) => `<si><t${/^\s|\s$/.test(t) ? ' xml:space="preserve"' : ''}>${echapper(t)}</t></si>`).join('') +
      '</sst>',
  );
  fichiers['xl/styles.xml'] = strToU8(styles.xml());
  return { octets: zipSync(fichiers, { level: 6 }), avertissements };
}

// --- Ouverture -----------------------------------------------------------------------------------------------------

const ERREURS_FR: Record<string, string> = Object.fromEntries(Object.entries(ERREURS_EN).map(([fr, en]) => [en, fr]));
const OPERATEURS_FR: Record<string, Condition> = Object.fromEntries(Object.entries(OPERATEURS).map(([fr, en]) => [en, fr as Condition]));

const couleurDepuis = (e: Element | undefined): string | undefined => {
  const rgb = attr(e, 'rgb');
  return rgb && /^[0-9A-Fa-f]{8}$/.test(rgb) ? `#${rgb.slice(2).toLowerCase()}` : undefined;
};

function formatDepuis(code: string | undefined, id: number): Pick<Style, 'format' | 'decimales'> {
  const decimales = (c: string) => /\.(0+)/.exec(c)?.[1].length ?? 0;
  if (id === 9) return { format: 'pourcent', decimales: 0 };
  if (id === 10) return { format: 'pourcent', decimales: 2 };
  if ((id >= 14 && id <= 17) || id === 22) return { format: 'date' };
  if (id === 2) return { decimales: 2 };
  if (id === 4) return { format: 'nombre', decimales: 2 };
  if (id === 3) return { format: 'nombre', decimales: 0 };
  if (id === 49) return { format: 'texte' };
  if (!code) return {};
  const net = code.replace(/"[^"]*"|\\./g, (x) => (x.includes('€') ? '€' : ''));
  if (code.includes('€')) return { format: 'euro', decimales: decimales(net) };
  if (net.includes('%')) return { format: 'pourcent', decimales: decimales(net) };
  if (/[dmy]/i.test(net) && !/0/.test(net)) return { format: 'date' };
  if (net === '@') return { format: 'texte' };
  if (net.includes(',')) return { format: 'nombre', decimales: decimales(net) };
  if (/0/.test(net)) return { decimales: decimales(net) };
  return {};
}

function lireStyles(xml: string | undefined): { xfs: Style[]; dxfs: StyleRegle[] } {
  if (!xml) return { xfs: [], dxfs: [] };
  const racine = lireXml(xml);
  const codes = new Map<number, string>();
  for (const n of tous(racine, 'numFmt')) codes.set(Number(attr(n, 'numFmtId')), attr(n, 'formatCode') ?? '');
  const polices = enfants(cherche(racine, 'fonts'), 'font').map((p) => ({
    gras: Boolean(enfant(p, 'b')) && attr(enfant(p, 'b'), 'val') !== '0',
    italique: Boolean(enfant(p, 'i')) && attr(enfant(p, 'i'), 'val') !== '0',
    souligne: Boolean(enfant(p, 'u')) && attr(enfant(p, 'u'), 'val') !== 'none',
    couleur: couleurDepuis(enfant(p, 'color')),
  }));
  const fonds = enfants(cherche(racine, 'fills'), 'fill').map((f) => {
    const motif = enfant(f, 'patternFill');
    return attr(motif, 'patternType') === 'solid' ? couleurDepuis(enfant(motif, 'fgColor')) : undefined;
  });
  const bordures = enfants(cherche(racine, 'borders'), 'border').map((b) => ['left', 'right', 'top', 'bottom'].some((cote) => attr(enfant(b, cote), 'style')));
  const xfs = enfants(cherche(racine, 'cellXfs'), 'xf').map((xf) => {
    const police = polices[Number(attr(xf, 'fontId') ?? 0)] ?? {};
    const id = Number(attr(xf, 'numFmtId') ?? 0);
    const horizontal = attr(enfant(xf, 'alignment'), 'horizontal');
    const st: Style = {
      ...police,
      fond: fonds[Number(attr(xf, 'fillId') ?? 0)],
      bordure: bordures[Number(attr(xf, 'borderId') ?? 0)] || undefined,
      align: horizontal === 'left' ? 'gauche' : horizontal === 'center' ? 'centre' : horizontal === 'right' ? 'droite' : undefined,
      ...formatDepuis(codes.get(id), id),
    };
    for (const k of Object.keys(st) as Array<keyof Style>) if (st[k] === undefined || st[k] === false) delete st[k];
    // Nombre de décimales habituel du format : pas besoin de l'écrire.
    const habituel = st.format === 'nombre' || st.format === 'euro' ? 2 : st.format === 'pourcent' ? 0 : undefined;
    if (st.decimales !== undefined && st.decimales === habituel) delete st.decimales;
    return st;
  });
  const dxfs = enfants(cherche(racine, 'dxfs'), 'dxf').map((d) => {
    const police = enfant(d, 'font');
    const motif = enfant(enfant(d, 'fill'), 'patternFill');
    const st: StyleRegle = {};
    if (enfant(police, 'b')) st.gras = true;
    const couleur = couleurDepuis(enfant(police, 'color'));
    if (couleur) st.couleur = couleur;
    const fond = couleurDepuis(enfant(motif, 'bgColor')) ?? couleurDepuis(enfant(motif, 'fgColor'));
    if (fond) st.fond = fond;
    return st;
  });
  return { xfs, dxfs };
}

const chemin = (base: string, cible: string) => {
  if (cible.startsWith('/')) return cible.slice(1);
  const parties = base.split('/').slice(0, -1);
  for (const p of cible.split('/')) {
    if (p === '..') parties.pop();
    else if (p !== '.') parties.push(p);
  }
  return parties.join('/');
};

export type Ouverture = { classeur: Classeur; avertissements: string[] };

export function lireXlsx(octets: Uint8Array): Ouverture {
  let fichiers: Record<string, Uint8Array>;
  try {
    fichiers = unzipSync(octets);
  } catch {
    throw new Error('Ce fichier n’est pas un classeur .xlsx lisible.');
  }
  const texte = (nom: string) => (fichiers[nom] ? strFromU8(fichiers[nom]) : undefined);
  const classeurXml = texte('xl/workbook.xml');
  if (!classeurXml) throw new Error('Ce fichier n’est pas un classeur .xlsx (xl/workbook.xml manque).');
  const relations = new Map<string, string>();
  for (const r of tous(lireXml(texte('xl/_rels/workbook.xml.rels') ?? ''), 'Relationship')) relations.set(attr(r, 'Id') ?? '', chemin('xl/workbook.xml', attr(r, 'Target') ?? ''));
  const chaines = tous(lireXml(texte('xl/sharedStrings.xml') ?? ''), 'si').map((si) => tous(si, 't').map(texteDe).join('') || texteDe(enfant(si, 't')));
  const { xfs, dxfs } = lireStyles(texte('xl/styles.xml'));
  const avertissements = new Set<string>();
  let inconnues = 0;

  const racine = lireXml(classeurXml);
  const feuilles: Feuille[] = [];
  for (const declaration of tous(racine, 'sheet')) {
    const cible = relations.get(attr(declaration, 'id') ?? '');
    const xml = cible ? texte(cible) : undefined;
    if (!xml) continue;
    const feuille = feuilleVide(attr(declaration, 'name') ?? `Feuille${feuilles.length + 1}`);
    const doc = lireXml(xml);
    const partagees = new Map<string, { formule: string; col: number; ligne: number }>();
    for (const c of tous(doc, 'c')) {
      const cle = attr(c, 'r');
      if (!cle) continue;
      const m = /^([A-Z]+)(\d+)$/.exec(cle);
      if (!m) continue;
      const col = m[1].split('').reduce((n, x) => n * 26 + x.charCodeAt(0) - 64, 0) - 1;
      const ligne = Number(m[2]) - 1;
      if (col >= 52 || ligne >= 1000) {
        avertissements.add('Les cellules au-delà de la colonne AZ ou de la ligne 1000 ont été laissées de côté.');
        continue;
      }
      const st = xfs[Number(attr(c, 's') ?? 0)];
      const type = attr(c, 't') ?? 'n';
      const v = texteDe(enfant(c, 'v'));
      const f = enfant(c, 'f');
      let saisie = '';
      if (f) {
        let anglais = texteDe(f);
        const si = attr(f, 'si');
        if (attr(f, 't') === 'shared' && si !== undefined) {
          if (anglais) partagees.set(si, { formule: anglais, col, ligne });
          else {
            const maitre = partagees.get(si);
            if (maitre) anglais = '\u0000' + maitre.formule;
          }
        }
        if (anglais.startsWith('\u0000')) {
          const maitre = partagees.get(si!)!;
          try {
            saisie = decaler('=' + traduire(maitre.formule, 'versFrancais'), ligne - maitre.ligne, col - maitre.col);
          } catch {
            saisie = '=' + maitre.formule;
            inconnues++;
          }
        } else if (anglais) {
          try {
            saisie = '=' + traduire(anglais, 'versFrancais');
          } catch {
            saisie = '=' + anglais;
            inconnues++;
          }
        }
      }
      if (!saisie) {
        if (type === 's') saisie = chaines[Number(v)] ?? '';
        else if (type === 'inlineStr') saisie = tous(enfant(c, 'is'), 't').map(texteDe).join('');
        else if (type === 'str') saisie = v;
        else if (type === 'b') saisie = v === '1' ? 'VRAI' : 'FAUX';
        else if (type === 'e') saisie = ERREURS_FR[v] ?? v;
        else if (v !== '') saisie = v.replace('.', ',');
        // Texte qui ressemblerait à un nombre ou une formule : gardé comme texte.
        if ((type === 's' || type === 'inlineStr' || type === 'str') && (saisie.startsWith('=') || typeof interpreter(saisie).valeur !== 'string')) saisie = `'${saisie}`;
      }
      if (saisie === '' && !(st && Object.keys(st).length)) continue;
      feuille.cellules[cle] = st && Object.keys(st).length ? { s: saisie, st: { ...st } } : { s: saisie };
    }
    for (const col of tous(doc, 'col')) {
      const min = Number(attr(col, 'min'));
      const max = Math.min(Number(attr(col, 'max')), 52);
      const largeur = Number(attr(col, 'width'));
      if (!largeur || max - min > 50) continue;
      for (let i = min; i <= max; i++) feuille.largeurs[i - 1] = Math.max(24, Math.round(largeur * 7 + 5));
    }
    const filtre = cherche(doc, 'autoFilter');
    const refFiltre = attr(filtre, 'ref');
    if (refFiltre && lirePlage(refFiltre)) feuille.filtre = { plage: refFiltre, masques: {} };
    for (const bloc of tous(doc, 'conditionalFormatting')) {
      const sqref = (attr(bloc, 'sqref') ?? '').split(' ')[0];
      if (!lirePlage(sqref)) continue;
      for (const regle of enfants(bloc, 'cfRule')) {
        const style = dxfs[Number(attr(regle, 'dxfId') ?? -1)] ?? {};
        const formules = enfants(regle, 'formula').map((x) => {
          const t = texteDe(x);
          return /^".*"$/.test(t) ? t.slice(1, -1).replace(/""/g, '"') : t.replace('.', ',');
        });
        const typeRegle = attr(regle, 'type');
        if (typeRegle === 'cellIs' && OPERATEURS_FR[attr(regle, 'operator') ?? '']) {
          feuille.regles.push({ id: `r${feuille.regles.length}`, plage: sqref, condition: OPERATEURS_FR[attr(regle, 'operator')!], valeur: formules[0] ?? '', valeur2: formules[1], style });
        } else if (typeRegle === 'containsText') {
          feuille.regles.push({ id: `r${feuille.regles.length}`, plage: sqref, condition: 'contient', valeur: attr(regle, 'text') ?? '', style });
        } else avertissements.add('Certaines mises en forme conditionnelles (barres, nuances, formules) ont été laissées de côté.');
      }
    }
    if (cherche(doc, 'mergeCell')) avertissements.add('Les cellules fusionnées sont séparées.');
    if (cherche(doc, 'drawing')) avertissements.add('Les graphiques et les images du fichier ont été laissés de côté.');
    feuilles.push(feuille);
  }
  if (!feuilles.length) throw new Error('Ce classeur ne contient aucune feuille lisible.');
  if (inconnues) avertissements.add(`${inconnues} formule${inconnues > 1 ? 's' : ''} utilise${inconnues > 1 ? 'nt' : ''} une écriture que Boulier ne connaît pas.`);
  const actif = Number(attr(cherche(racine, 'workbookView'), 'activeTab') ?? 0);
  return { classeur: { feuilles, active: Math.min(Math.max(0, actif), feuilles.length - 1) }, avertissements: [...avertissements] };
}

export const LARGEUR_PAR_DEFAUT = LARGEUR_COLONNE;
