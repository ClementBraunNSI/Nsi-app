// Ce que l'analyse connaît du HTML et du CSS : balises, propriétés, couleurs, valeurs possibles. Les listes suivent
// les standards du WHATWG et du W3C, sans les éléments et propriétés propres à un seul navigateur.

export const BALISES = new Set(
  `a abbr address area article aside audio b base bdi bdo blockquote body br button canvas caption cite code col
  colgroup data datalist dd del details dfn dialog div dl dt em embed fieldset figcaption figure footer form h1 h2 h3
  h4 h5 h6 head header hgroup hr html i iframe img input ins kbd label legend li link main map mark menu meta meter
  nav noscript object ol optgroup option output p param picture pre progress q rp rt ruby s samp script search section
  select slot small source span strong style sub summary sup table tbody td template textarea tfoot th thead time
  title tr track u ul var video wbr svg math`.split(/\s+/),
);

/** Balises sans contenu ni balise fermante. */
export const VIDES = new Set('area base br col embed hr img input link meta param source track wbr'.split(' '));

/** Contenu brut : rien n'y est lu comme du HTML jusqu'à la balise fermante. */
export const BRUTES = new Set(['script', 'style', 'textarea', 'title']);

/** Balises dont la fermeture peut être sous-entendue (le navigateur la place) : un oubli n'est qu'un conseil. */
export const FERMETURE_FACULTATIVE = new Set(
  'html head body p li dt dd td th tr thead tbody tfoot option optgroup colgroup caption rp rt'.split(' '),
);

/** Balises qui ferment un paragraphe ouvert : un `<p>` ne peut pas les contenir. */
export const FERMENT_P = new Set(
  `address article aside blockquote details dialog div dl fieldset figcaption figure footer form h1 h2 h3 h4 h5 h6
  header hgroup hr main menu nav ol p pre search section table ul`.split(/\s+/),
);

export const OBSOLETES: Record<string, string> = {
  center: 'text-align: center',
  font: 'color, font-family et font-size',
  big: 'font-size',
  strike: 'text-decoration: line-through (ou la balise <s>)',
  tt: 'font-family: monospace (ou la balise <code>)',
  marquee: 'une animation CSS',
  blink: 'une animation CSS',
  frame: 'une seule page',
  frameset: 'une seule page',
  acronym: 'la balise <abbr>',
};

/** Noms français tapés à la place des balises. */
export const BALISES_EN_FRANCAIS: Record<string, string> = {
  titre: '<h1> (titre affiché) ou <title> (titre de l’onglet)',
  paragraphe: '<p>',
  lien: '<a>',
  image: '<img>',
  gras: '<strong>',
  italique: '<em>',
  liste: '<ul> ou <ol>',
  element: '<li>',
  tableau: '<table>',
  ligne: '<tr>',
  cellule: '<td>',
  bouton: '<button>',
  entete: '<header>',
  pied: '<footer>',
  corps: '<body>',
  tete: '<head>',
  bloc: '<div>',
  boite: '<div>',
  sautdeligne: '<br>',
  citation: '<blockquote>',
  principal: '<main>',
};

export const PROPRIETES = new Set(
  `accent-color align-content align-items align-self all animation animation-delay animation-direction
  animation-duration animation-fill-mode animation-iteration-count animation-name animation-play-state
  animation-timing-function appearance aspect-ratio backdrop-filter backface-visibility background
  background-attachment background-blend-mode background-clip background-color background-image background-origin
  background-position background-position-x background-position-y background-repeat background-size block-size
  border border-block border-block-color border-block-end border-block-start border-block-style border-block-width
  border-bottom border-bottom-color border-bottom-left-radius border-bottom-right-radius border-bottom-style
  border-bottom-width border-collapse border-color border-end-end-radius border-end-start-radius border-image
  border-image-outset border-image-repeat border-image-slice border-image-source border-image-width border-inline
  border-inline-color border-inline-end border-inline-start border-inline-style border-inline-width border-left
  border-left-color border-left-style border-left-width border-radius border-right border-right-color
  border-right-style border-right-width border-spacing border-start-end-radius border-start-start-radius border-style
  border-top border-top-color border-top-left-radius border-top-right-radius border-top-style border-top-width
  border-width bottom box-decoration-break box-shadow box-sizing break-after break-before break-inside caption-side
  caret-color clear clip clip-path color color-scheme column-count column-fill column-gap column-rule
  column-rule-color column-rule-style column-rule-width column-span column-width columns contain container
  container-name container-type content content-visibility counter-increment counter-reset counter-set cursor
  direction display empty-cells fill filter flex flex-basis flex-direction flex-flow flex-grow flex-shrink flex-wrap
  float font font-display font-family font-feature-settings font-kerning font-optical-sizing font-size
  font-size-adjust font-stretch font-style font-synthesis font-variant font-variant-caps font-variant-ligatures
  font-variant-numeric font-variation-settings font-weight gap grid grid-area grid-auto-columns grid-auto-flow
  grid-auto-rows grid-column grid-column-end grid-column-gap grid-column-start grid-gap grid-row grid-row-end
  grid-row-gap grid-row-start grid-template grid-template-areas grid-template-columns grid-template-rows
  hanging-punctuation height hyphens image-rendering inline-size inset inset-block inset-block-end
  inset-block-start inset-inline inset-inline-end inset-inline-start isolation justify-content justify-items
  justify-self left letter-spacing line-break line-height list-style list-style-image list-style-position
  list-style-type margin margin-block margin-block-end margin-block-start margin-bottom margin-inline
  margin-inline-end margin-inline-start margin-left margin-right margin-top marker mask mask-image max-block-size
  max-height max-inline-size max-width min-block-size min-height min-inline-size min-width mix-blend-mode object-fit
  object-position offset opacity order orphans outline outline-color outline-offset outline-style outline-width
  overflow overflow-anchor overflow-wrap overflow-x overflow-y overscroll-behavior padding padding-block
  padding-block-end padding-block-start padding-bottom padding-inline padding-inline-end padding-inline-start
  padding-left padding-right padding-top page-break-after page-break-before page-break-inside paint-order
  perspective perspective-origin place-content place-items place-self pointer-events position print-color-adjust
  quotes resize right rotate row-gap scale scroll-behavior scroll-margin scroll-margin-top scroll-padding
  scroll-padding-top scroll-snap-align scroll-snap-type scrollbar-color scrollbar-gutter scrollbar-width
  shape-outside src stroke stroke-width tab-size table-layout text-align text-align-last text-combine-upright
  text-decoration text-decoration-color text-decoration-line text-decoration-style text-decoration-thickness
  text-emphasis text-indent text-justify text-orientation text-overflow text-rendering text-shadow text-transform
  text-underline-offset text-underline-position text-wrap top touch-action transform transform-origin
  transform-style transition transition-delay transition-duration transition-property transition-timing-function
  translate unicode-bidi unicode-range user-select vertical-align visibility white-space widows width will-change
  word-break word-spacing word-wrap writing-mode z-index zoom`.split(/\s+/),
);

/** Propriétés écrites en français, et leur nom CSS. */
export const PROPRIETES_EN_FRANCAIS: Record<string, string> = {
  couleur: 'color',
  'couleur-de-fond': 'background-color',
  fond: 'background-color',
  arriere_plan: 'background',
  'arriere-plan': 'background',
  taille: 'font-size',
  'taille-police': 'font-size',
  police: 'font-family',
  gras: 'font-weight',
  italique: 'font-style',
  alignement: 'text-align',
  'alignement-texte': 'text-align',
  marge: 'margin',
  'marge-interieure': 'padding',
  bordure: 'border',
  bord: 'border',
  largeur: 'width',
  hauteur: 'height',
  souligne: 'text-decoration',
  affichage: 'display',
  ombre: 'box-shadow',
  arrondi: 'border-radius',
  espacement: 'gap',
  colour: 'color',
  'background-colour': 'background-color',
  'text-color': 'color',
  'font-color': 'color',
  'font-colour': 'color',
  'text-size': 'font-size',
  size: 'font-size (texte), ou width et height (boîte)',
  bold: 'font-weight',
  italic: 'font-style',
  align: 'text-align',
  'border-colour': 'border-color',
};

/** Couleurs nommées de CSS. */
export const COULEURS = new Set(
  `aliceblue antiquewhite aqua aquamarine azure beige bisque black blanchedalmond blue blueviolet brown burlywood
  cadetblue chartreuse chocolate coral cornflowerblue cornsilk crimson cyan darkblue darkcyan darkgoldenrod darkgray
  darkgreen darkgrey darkkhaki darkmagenta darkolivegreen darkorange darkorchid darkred darksalmon darkseagreen
  darkslateblue darkslategray darkslategrey darkturquoise darkviolet deeppink deepskyblue dimgray dimgrey dodgerblue
  firebrick floralwhite forestgreen fuchsia gainsboro ghostwhite gold goldenrod gray green greenyellow grey honeydew
  hotpink indianred indigo ivory khaki lavender lavenderblush lawngreen lemonchiffon lightblue lightcoral lightcyan
  lightgoldenrodyellow lightgray lightgreen lightgrey lightpink lightsalmon lightseagreen lightskyblue
  lightslategray lightslategrey lightsteelblue lightyellow lime limegreen linen magenta maroon mediumaquamarine
  mediumblue mediumorchid mediumpurple mediumseagreen mediumslateblue mediumspringgreen mediumturquoise
  mediumvioletred midnightblue mintcream mistyrose moccasin navajowhite navy oldlace olive olivedrab orange
  orangered orchid palegoldenrod palegreen paleturquoise palevioletred papayawhip peachpuff peru pink plum
  powderblue purple rebeccapurple red rosybrown royalblue saddlebrown salmon sandybrown seagreen seashell sienna
  silver skyblue slateblue slategray slategrey snow springgreen steelblue tan teal thistle tomato turquoise violet
  wheat white whitesmoke yellow yellowgreen transparent currentcolor`.split(/\s+/),
);

export const COULEURS_EN_FRANCAIS: Record<string, string> = {
  rouge: 'red',
  bleu: 'blue',
  'bleu-clair': 'lightblue',
  vert: 'green',
  jaune: 'yellow',
  noir: 'black',
  blanc: 'white',
  gris: 'gray',
  rose: 'pink',
  marron: 'brown',
  brun: 'brown',
  violet: 'purple',
  doré: 'gold',
  dore: 'gold',
  argent: 'silver',
  turquoise: 'turquoise',
  beige: 'beige',
};

/** Propriétés dont la valeur est une seule couleur. */
export const PROPRIETES_COULEUR = new Set(
  `color background-color border-color border-top-color border-right-color border-bottom-color border-left-color
  outline-color text-decoration-color caret-color accent-color column-rule-color`.split(/\s+/),
);

/** Propriétés dont les nombres sont des longueurs : un nombre autre que 0 doit avoir une unité. */
export const PROPRIETES_LONGUEUR = new Set(
  `width height min-width min-height max-width max-height margin margin-top margin-right margin-bottom margin-left
  padding padding-top padding-right padding-bottom padding-left font-size border-width border-top-width
  border-right-width border-bottom-width border-left-width border-radius border-top-left-radius
  border-top-right-radius border-bottom-left-radius border-bottom-right-radius top right bottom left inset gap
  row-gap column-gap letter-spacing word-spacing text-indent outline-width outline-offset border border-top
  border-right border-bottom border-left outline flex-basis text-underline-offset`.split(/\s+/),
);

export const UNITES = new Set(
  `px em rem % vh vw vmin vmax dvh dvw svh svw lvh lvw pt pc cm mm q in ch ex cap ic lh rlh fr deg rad grad turn s ms
  dpi dpcm dppx x cqw cqh cqi cqb cqmin cqmax`.split(/\s+/),
);

export const GLOBALES = new Set(['inherit', 'initial', 'unset', 'revert', 'revert-layer']);

/** Valeurs possibles des propriétés à mots-clés, les plus utilisées en classe. */
export const MOTS_CLES: Record<string, string[]> = {
  'text-align': ['left', 'right', 'center', 'justify', 'start', 'end', 'match-parent'],
  'font-style': ['normal', 'italic', 'oblique'],
  'font-weight': ['normal', 'bold', 'bolder', 'lighter', '100', '200', '300', '400', '500', '600', '700', '800', '900', '950'],
  display: [
    'block', 'inline', 'inline-block', 'flex', 'inline-flex', 'grid', 'inline-grid', 'none', 'contents', 'flow-root',
    'list-item', 'table', 'inline-table', 'table-row', 'table-cell', 'table-caption', 'table-column', 'table-row-group',
    'table-header-group', 'table-footer-group', 'table-column-group',
  ],
  position: ['static', 'relative', 'absolute', 'fixed', 'sticky'],
  float: ['left', 'right', 'none', 'inline-start', 'inline-end'],
  clear: ['left', 'right', 'both', 'none', 'inline-start', 'inline-end'],
  'flex-direction': ['row', 'row-reverse', 'column', 'column-reverse'],
  'flex-wrap': ['nowrap', 'wrap', 'wrap-reverse'],
  'justify-content': [
    'flex-start', 'flex-end', 'center', 'space-between', 'space-around', 'space-evenly', 'start', 'end', 'left', 'right',
    'normal', 'stretch',
  ],
  'align-items': ['flex-start', 'flex-end', 'center', 'baseline', 'stretch', 'start', 'end', 'normal', 'self-start', 'self-end'],
  'text-transform': ['none', 'uppercase', 'lowercase', 'capitalize', 'full-width'],
  visibility: ['visible', 'hidden', 'collapse'],
  'box-sizing': ['content-box', 'border-box'],
  'border-style': ['none', 'hidden', 'dotted', 'dashed', 'solid', 'double', 'groove', 'ridge', 'inset', 'outset'],
  'list-style-position': ['inside', 'outside'],
  'border-collapse': ['collapse', 'separate'],
  overflow: ['visible', 'hidden', 'clip', 'scroll', 'auto'],
  'white-space': ['normal', 'nowrap', 'pre', 'pre-wrap', 'pre-line', 'break-spaces'],
};

/** Mots français tapés comme valeurs, et leur équivalent CSS. */
export const VALEURS_EN_FRANCAIS: Record<string, string> = {
  centre: 'center',
  centré: 'center',
  centrer: 'center',
  milieu: 'center',
  gauche: 'left',
  droite: 'right',
  justifie: 'justify',
  justifié: 'justify',
  gras: 'bold',
  italique: 'italic',
  aucun: 'none',
  aucune: 'none',
  rien: 'none',
  cache: 'hidden',
  caché: 'hidden',
  ligne: 'row',
  colonne: 'column',
  majuscules: 'uppercase',
  minuscules: 'lowercase',
  plein: 'solid',
  pointille: 'dotted',
  pointillé: 'dotted',
  tirets: 'dashed',
  bloc: 'block',
};

export const PSEUDO_CLASSES = new Set(
  `active any-link checked default defined disabled empty enabled first first-child first-of-type focus
  focus-visible focus-within fullscreen has hover in-range indeterminate invalid is lang last-child last-of-type left
  link not nth-child nth-last-child nth-last-of-type nth-of-type only-child only-of-type optional out-of-range
  placeholder-shown read-only read-write required right root scope target valid visited where before after
  first-letter first-line`.split(/\s+/),
);

export const PSEUDO_ELEMENTS = new Set('after before first-letter first-line marker placeholder selection backdrop file-selector-button'.split(' '));

/** Distance d'édition (lettres à changer, ajouter ou retirer) entre deux mots courts. */
export function distance(a: string, b: string): number {
  if (Math.abs(a.length - b.length) > 3) return 99;
  let avant: number[] = [];
  let precedente = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i += 1) {
    const courante = [i];
    for (let j = 1; j <= b.length; j += 1) {
      courante[j] = Math.min(precedente[j] + 1, courante[j - 1] + 1, precedente[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      // Deux lettres voisines inversées comptent pour une seule faute.
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) courante[j] = Math.min(courante[j], avant[j - 2] + 1);
    }
    avant = precedente;
    precedente = courante;
  }
  return precedente[b.length];
}

/** Mot connu le plus proche d'un mot mal écrit (au plus 2 fautes, 1 pour les mots courts). */
export function procheDe(mot: string, connus: Iterable<string>): string | null {
  const limite = mot.length <= 4 ? 1 : 2;
  let meilleur: string | null = null;
  let score = limite + 1;
  for (const connu of connus) {
    const d = distance(mot, connu);
    if (d < score) {
      score = d;
      meilleur = connu;
    }
  }
  return meilleur;
}
