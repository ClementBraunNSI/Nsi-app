import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const files = ['app', 'components', 'lib'].flatMap((dir) =>
  readdirSync(dir, { recursive: true, encoding: 'utf8' }).filter((name) => /\.tsx?$/.test(name)).map((name) => join(dir, name)),
);

describe('liens du site', () => {
  it('passent tous par components/Lien, qui ne précharge pas tout ce qui est visible', () => {
    const others = files.filter((file) => !file.endsWith('Lien.tsx') && /from ["']next\/link["']/.test(readFileSync(file, 'utf8')));
    expect(others).toEqual([]);
  });
});
