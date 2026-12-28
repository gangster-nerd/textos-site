// LE PLAN DU SITE ET LES DIRECTIVES DISENT LA MÊME CHOSE — `SITEMAP`.
//
// Une page écrite à la main qui s'ouvre aux moteurs avec le verrou (`index: siteConfig.allowIndexing`)
// figure au plan ; une page qui déclare `index: false` n'y figure pas.
import { readdirSync, readFileSync } from "node:fs";

import { afterEach, describe, expect, it, vi } from "vitest";

const pages = (["app/(fr)", "app/(en)"] as const).flatMap((racine) =>
  readdirSync(racine, { recursive: true, encoding: "utf8" })
    .filter((f) => f.endsWith("page.tsx") && !f.includes("["))
    .map((f) => ({
      url: `/${f.replace(/\/?page\.tsx$/, "")}`,
      source: readFileSync(`${racine}/${f}`, "utf8"),
    })),
);

async function plan(ouvert: boolean) {
  vi.resetModules();
  vi.doMock("@/lib/config/site", async (original) => {
    const vrai = await original<typeof import("@/lib/config/site")>();
    return { ...vrai, siteConfig: { ...vrai.siteConfig, origin: "https://site.example", allowIndexing: ouvert } };
  });
  const { default: sitemap } = await import("@/app/sitemap");
  return sitemap().map((e) => new URL(e.url).pathname);
}

afterEach(() => vi.doUnmock("@/lib/config/site"));

describe("plan du site", () => {
  it("reste vide tant que l'indexation n'est pas décidée", async () => {
    expect(await plan(false)).toEqual([]);
  });
  it("porte toutes les pages ouvertes aux moteurs, et aucune page fermée", async () => {
    const urls = await plan(true);
    const ouvertes = pages.filter((p) => p.source.includes("index: siteConfig.allowIndexing")).map((p) => p.url)
      // `/insights` n'entre au plan qu'avec un article publié : `sitemap-quatre-portes.test.ts` tient ce cas.
      .filter((u) => u !== "/insights");
    const fermees = pages.filter((p) => /robots: \{ index: false/.test(p.source)).map((p) => p.url);
    expect(ouvertes.length).toBeGreaterThan(2);
    expect(fermees.length).toBeGreaterThan(2);
    expect(ouvertes.filter((u) => !urls.includes(u))).toEqual([]);
    expect(fermees.filter((u) => urls.includes(u))).toEqual([]);
  });
});
