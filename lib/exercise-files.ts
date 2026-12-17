import { EXERCISE_FILE_NAME, type ExerciseFile } from './python-check';

const FILE_BLOCK = /<Fichier\s+nom="([^"]*)"\s*>([\s\S]*?)<\/Fichier>/g;

function dedent(text: string) {
  const lines = text.split('\n');
  while (lines.length > 0 && lines[0].trim() === '') lines.shift();
  while (lines.length > 0 && lines[lines.length - 1].trim() === '') lines.pop();
  let min = Infinity;
  for (const line of lines) {
    if (line.trim()) min = Math.min(min, line.search(/\S/));
  }
  if (min === Infinity) return '';
  return lines.map((line) => line.slice(Math.min(min, line.search(/\S|$/)))).join('\n');
}

/**
 * Blocs <Fichier nom="donnees.csv"> d'un exercice. Le contenu peut être entouré d'un bloc de code (```csv) ;
 * il est rendu tel quel, avec une fin de ligne finale. Un nom avec un dossier ou des caractères spéciaux est écarté
 * (scripts/audit-exercises.mjs le signale).
 */
export function readExerciseFiles(section: string): ExerciseFile[] {
  const files: ExerciseFile[] = [];
  for (const [, name, body] of section.matchAll(FILE_BLOCK)) {
    if (!EXERCISE_FILE_NAME.test(name) || files.some((file) => file.name === name)) continue;
    // Fiches en CRLF (copie de travail Windows) : sans cette normalisation, le bloc ```python n'est pas reconnu.
    const text = dedent(body.replace(/\r\n?/g, '\n'));
    const fenced = text.match(/^```[\w-]*[ \t]*\n([\s\S]*?)\n?```$/);
    const content = fenced ? dedent(fenced[1]) : text;
    files.push({ name, content: content ? `${content}\n` : '' });
  }
  return files;
}
