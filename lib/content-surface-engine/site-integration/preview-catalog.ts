// A2 — site preview catalog.
//
// The three SURFACE_PASS fixtures. The public 12 articles are NOT migrated by A2.
//
// UNTIL 2026-12-20 these were served publicly at /reference-preview/[slug], which was then the
// smallest textos-site seam proving REFERENCE end-to-end. Marc decided they are no longer
// exported: each one served, at HTTP 200 and in the shape of a published article, an internal
// identifier, a panel-completeness rate and the word "draft". The route was removed --
// `output: "export"` rejects a dynamic route with no params, so there was no way to keep it
// wired and silent.
//
// THE CATALOGUE STAYS, and it is no longer a route catalogue: it is the bench's entry point.
// `tests/a2-reference-surface.test.tsx` renders from it, `tests/autorite-indexabilite.test.ts`
// asks the authority about each entry, and `scripts/a2-render-snapshots.ts` snapshots them.
// `tests/fixtures-hors-export.test.ts` holds the other half: nothing is served under the route.

import type { ContentDocument } from "../contract/content-document";
import { surfacePassFixtures } from "../conformance/surface-pass/fixtures";

export interface PreviewEntry {
  slug: string;
  document: ContentDocument;
  kicker: string;
}

const ENTRIES: PreviewEntry[] = [
  { slug: surfacePassFixtures.article.identity.slug, document: surfacePassFixtures.article, kicker: "Product article" },
  { slug: surfacePassFixtures.evidence.identity.slug, document: surfacePassFixtures.evidence, kicker: "Evidence" },
  { slug: surfacePassFixtures.changelog.identity.slug, document: surfacePassFixtures.changelog, kicker: "Changelog" },
];

export function listPreviewSlugs(): readonly string[] {
  return ENTRIES.map((e) => e.slug);
}

export function findPreviewEntry(slug: string): PreviewEntry | undefined {
  return ENTRIES.find((e) => e.slug === slug);
}

export function listPreviewEntries(): readonly PreviewEntry[] {
  return ENTRIES;
}
