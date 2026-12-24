/** Espaces insécables à l'intérieur des guillemets, devant la ponctuation double et dans « 21 h 30 » : « ; » n'est jamais coupé en fin de ligne. */
export function insecable(text: string): string {
  return text.replace(/« /g, '«\u00a0').replace(/ ([»;:?!])/g, '\u00a0$1').replace(/(\d) h\b(?: (?=\d))?/g, (hour, digit) => `${digit}\u00a0h${hour.endsWith(' ') ? '\u00a0' : ''}`);
}
