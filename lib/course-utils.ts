import fs from 'fs';
import path from 'path';
import { resolveContentLevelDir } from './content-path';
import { NESTED_LEVELS } from './nsi-levels';

const SKIP_DIRS = new Set(['build', 'node_modules', '.git']);

/** Fichiers .md/.mdx sous content/{level} : plat sauf `ressources` (un dossier par langage) et `particuliers` (un dossier par élève). */
export function listMarkdownFilesForContentLevel(level: string): { filePath: string; slug: string }[] {
  const contentDir = resolveContentLevelDir(level);
  if (!contentDir) return [];

  if (NESTED_LEVELS.has(level)) {
    const out: { filePath: string; slug: string }[] = [];
    const walk = (dir: string, rel: string) => {
      for (const name of fs.readdirSync(dir)) {
        if (name.startsWith('.') || SKIP_DIRS.has(name)) continue;
        const full = path.join(dir, name);
        const st = fs.statSync(full);
        if (st.isDirectory()) {
          walk(full, rel ? `${rel}/${name}` : name);
        } else if (name.endsWith('.md') || name.endsWith('.mdx')) {
          const base = name.replace(/\.mdx?$/, '');
          out.push({ filePath: full, slug: rel ? `${rel}/${base}` : base });
        }
      }
    };
    walk(contentDir, '');
    return out;
  }

  return fs
    .readdirSync(contentDir)
    .filter((f) => f.endsWith('.md') || f.endsWith('.mdx'))
    .map((file) => ({
      filePath: path.join(contentDir, file),
      slug: file.replace(/\.mdx?$/, ''),
    }));
}
