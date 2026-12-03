// A2 — site preview catalog.
//
// The three SURFACE_PASS fixtures made available at /reference-preview/[slug]. This route is
// the smallest textos-site seam required to prove REFERENCE end-to-end. The public 12
// articles are NOT migrated by A2.

import type { ContentDocument } from "../contract/content-document";
import { surfacePassFixtures } from "../conformance/surface-pass/fixtures";
import { receptionCtc } from "./ctc-review";

export interface PreviewEntry {
  slug: string;
  document: ContentDocument;
  kicker: string;
  /**
   * VRAI pour un contenu REÇU d'une chaîne CTC et en attente de revue humaine. La page rend alors
   * son panneau de revue : remarques de la chaîne, conditions de ce que le paquet établit, et
   * empreintes recalculées. Absent pour les fixtures, qui n'ont pas de revue en attente.
   */
  revueCtc?: boolean;
}

/**
 * ATTENTION — `findPreviewEntry` retient le PREMIER slug correspondant.
 *
 * Avec des slugs distincts, aucune ambiguïté. Mais le jour où deux entrées partageraient un slug —
 * deux révisions d'un même document, par exemple — la sélection se ferait **par l'ordre de ce
 * tableau**, en silence. Ce n'est pas corrigé ici : la correction de la sélection est un lot à part.
 *
 * Ce qui EST fait : `tests/preview-catalog.test.ts` échoue si deux entrées partagent un slug. Ça
 * n'ordonne rien et ne choisit rien — ça rend seulement impossible d'introduire l'ambiguïté sans
 * s'en apercevoir. Une protection qu'on ne mesure pas n'en est pas une.
 */
const ENTRIES: PreviewEntry[] = [
  { slug: surfacePassFixtures.article.identity.slug, document: surfacePassFixtures.article, kicker: "Product article" },
  { slug: surfacePassFixtures.evidence.identity.slug, document: surfacePassFixtures.evidence, kicker: "Evidence" },
  { slug: surfacePassFixtures.changelog.identity.slug, document: surfacePassFixtures.changelog, kicker: "Changelog" },
  (() => {
    const r = receptionCtc();
    return { slug: r.document.identity.slug, document: r.document, kicker: "CTC draft — awaiting human review", revueCtc: true };
  })(),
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
