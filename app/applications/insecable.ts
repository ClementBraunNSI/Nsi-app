/** Espaces insécables à l'intérieur des guillemets et devant la ponctuation double : « ; » n'est jamais coupé en fin de ligne. */
export function insecable(text: string): string {
  return text.replace(/« /g, '«\u00a0').replace(/ ([»;:?!])/g, '\u00a0$1');
}
