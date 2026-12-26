import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const lire = (chemin: string) => readFileSync(new URL(`../${chemin}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");

describe("chargement de l'accueil", () => {
  it("lit le compte en une seule demande, partie avant les scripts", () => {
    expect(lire("app/layout.tsx")).toContain('window.__accueil=fetch("/api/accueil"');
    expect(lire("app/HomeView.tsx")).not.toMatch(/@\/app\/actions\//);
    expect(lire("app/api/accueil/route.ts")).toContain("private, no-store");
  });

  it("ne garde une réponse demandée d'avance que pour le bon compte", async () => {
    const reponse = (userId: string) => ({ userId, dashboard: null, privateCard: { show: false, title: "", courses: [] }, teacher: false });
    const demandes: string[] = [];
    Object.assign(globalThis, {
      window: { __accueil: Promise.resolve(reponse("autre")) },
      fetch: async (adresse: string) => {
        demandes.push(adresse);
        return { ok: true, json: async () => reponse("moi") };
      },
    });
    const { lireCompte } = await import("../components/home/compte");
    expect((await lireCompte("moi"))?.userId).toBe("moi");
    expect(demandes).toEqual(["/api/accueil"]);
    Object.assign(globalThis.window, { __accueil: Promise.resolve(reponse("moi")) });
    expect((await lireCompte("moi"))?.userId).toBe("moi");
    expect(demandes).toHaveLength(1);
    // Une réponse d'avance ne sert qu'une fois ; deux relectures simultanées n'en font qu'une.
    await Promise.all([lireCompte("moi"), lireCompte("moi")]);
    expect(demandes).toHaveLength(2);
  });

  it("charge les renards du bas de page après l'affichage, tous ensemble", () => {
    const lieux = lire("components/home/Lieux.tsx");
    expect(lieux).toContain("(arrivee || aLEcran) && saison !== null");
    expect(lieux.match(/attente=\{!charges\}/g)).toHaveLength(2);
  });

  it("prépare une page entière au survol ou pour un lien principal, jamais pour tout ce qui est visible", () => {
    expect(lire("components/Lien.tsx")).toContain("prefetch={vise}");
  });
});
