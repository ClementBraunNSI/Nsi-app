import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const racine = new URL("../", import.meta.url);
const fichiers = (dossier: string) =>
  readdirSync(new URL(dossier, racine), { recursive: true, encoding: "utf8" }).filter((nom) => /\.tsx?$/.test(nom)).map((nom) => `${dossier}/${nom}`);

describe("compilation en local", () => {
  it("limite Tailwind aux dossiers du site", () => {
    const css = readFileSync(new URL("app/globals.css", racine), "utf8");
    expect(css).toContain('@import "tailwindcss" source(none);');
    for (const dossier of ["app", "components", "lib", "content"]) expect(css).toContain(`@source "../${dossier}";`);
  });

  it("ne réexporte aucun type depuis un fichier d'actions serveur : Turbopack les prend pour des actions", () => {
    const fautifs = ["app", "components", "lib"].flatMap(fichiers).filter((chemin) => {
      const code = readFileSync(new URL(chemin, racine), "utf8");
      return /^['"]use server['"]/.test(code) && /^export (?:type )?(?:\{|\*)/m.test(code);
    });
    expect(fautifs).toEqual([]);
  });
});
