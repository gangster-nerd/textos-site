// A3R §§7–8 — topic-hub route + sitemap indexability filter.

import { describe, expect, it, vi, afterEach } from "vitest";

vi.mock("@/lib/config/site", () => ({
  siteConfig: { origin: "https://example.invalid", allowIndexing: true },
}));

describe("A3R — sitemap 4-gate eligibility", () => {
  afterEach(() => vi.resetModules());

  it("current 12-draft corpus → 0 insight URLs in sitemap (Production semantics)", async () => {
    const mod = await import("@/app/sitemap");
    const sitemap = mod.default();
    // Homepage always ; FAQ optional ; NO insight URLs today.
    for (const entry of sitemap) {
      expect(entry.url).not.toMatch(/\/insights\//);
    }
  });

  it("when allowIndexing=false the sitemap is empty (outer fail-closed)", async () => {
    vi.doMock("@/lib/config/site", () => ({
      siteConfig: { origin: "https://example.invalid", allowIndexing: false },
    }));
    const mod = await import("@/app/sitemap");
    const sitemap = mod.default();
    expect(sitemap).toEqual([]);
  });

  it("insights index and hubs only appear when ≥1 insight is publicly eligible", async () => {
    vi.doMock("@/lib/config/site", () => ({
      siteConfig: { origin: "https://example.invalid", allowIndexing: true },
    }));
    // L'ÉLIGIBILITÉ est pilotée ici, et c'est délibéré. Ce test porte sur la STRUCTURE du
    // sitemap — un hub n'apparaît que si au moins un article est éligible — pas sur la sémantique
    // des portes.
    //
    // Avant le 04/12/2026 il n'avait pas besoin de ce doublage : le sitemap filtrait sur deux
    // champs, et des documents factices réduits à ces champs suffisaient. Depuis que la décision
    // passe par les quatre portes, ces mêmes factices font lever `evaluateContentPass` sur un
    // titre absent. Compléter les factices ferait de ce test un second banc de portes, qui
    // dériverait du vrai.
    //
    // RE-POINTÉ le 08/12/2026 : le sitemap ne consulte plus `insightIsIndexable` mais
    // l'AUTORITÉ UNIQUE. Ce doublage suit l'autorité — s'il était resté sur l'ancienne
    // fonction, il n'aurait plus rien intercepté et ce test serait devenu un banc de portes
    // par accident, sur des factices incomplets. Il a rougi au moment du branchement, et
    // c'est ce qu'on lui demande.
    //
    // La sémantique de l'autorité est éprouvée ailleurs, sur de VRAIS documents :
    //   tests/sitemap-quatre-portes.test.ts     les quatre portes, épreuve de retrait comprise
    //   tests/autorite-indexabilite.test.ts     un témoin par mode de défaillance
    vi.doMock("@/lib/content-surface-engine/site-integration/indexability-authority", () => ({
      decideIndexability: (req: { document: { identity: { slug: string } } }) => {
        const indexable = req.document.identity.slug === "pub-1";
        return {
          authorityVersion: "indexability-authority@1",
          indexable,
          follow: indexable,
          canonicalAllowed: indexable,
          locale: "en",
          refusals: indexable ? [] : ["doublé-par-le-test"],
          resolved: null,
        };
      },
      robotsFromVerdict: (v: { indexable: boolean; follow: boolean }) => ({
        index: v.indexable,
        follow: v.follow,
      }),
    }));
    vi.doMock("@/lib/content-surface-engine/site-integration", () => ({
      listInsightEntries: () => [
        {
          slug: "pub-1",
          kicker: "principle",
          document: {
            identity: { documentId: "textos-insight:pub-1", slug: "pub-1" },
            editorial: { topicIds: ["measurement-mechanics"] },
            truth: { publicationStatus: "published" },
            seo: { indexingIntent: "index" },
            lifecycle: { updatedAt: "2026-09-01" },
          },
        },
        {
          slug: "draft-1",
          kicker: "principle",
          document: {
            identity: { documentId: "textos-insight:draft-1", slug: "draft-1" },
            editorial: { topicIds: ["measurement-mechanics"] },
            truth: { publicationStatus: "draft" },
            seo: { indexingIntent: "noindex" },
            lifecycle: {},
          },
        },
      ],
      listGovernedTopics: () => [
        { slug: "measurement-mechanics", documentIds: ["textos-insight:pub-1", "textos-insight:draft-1"], primaryDocumentIds: ["textos-insight:pub-1"] },
        { slug: "how-we-build", documentIds: ["textos-insight:draft-1"], primaryDocumentIds: ["textos-insight:draft-1"] },
      ],
    }));
    const mod = await import("@/app/sitemap");
    const urls = mod.default().map((e) => e.url);
    expect(urls).toContain("https://example.invalid/insights");
    expect(urls).toContain("https://example.invalid/insights/pub-1");
    // Draft article NEVER enters sitemap.
    expect(urls).not.toContain("https://example.invalid/insights/draft-1");
    // Topic hub for measurement-mechanics : has 1 public doc ⇒ INCLUDED.
    expect(urls).toContain("https://example.invalid/insights/topic/measurement-mechanics");
    // Topic hub for how-we-build : only draft ⇒ EXCLUDED.
    expect(urls).not.toContain("https://example.invalid/insights/topic/how-we-build");
    // Each URL appears exactly once.
    const dupes = urls.filter((u, i) => urls.indexOf(u) !== i);
    expect(dupes).toEqual([]);
  });
});
