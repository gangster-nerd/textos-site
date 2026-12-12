#!/usr/bin/env tsx
// A3R §13 — corpus governance report.
//
// Per document : CONTENT_PASS, FIDELITY_PASS, SURFACE_PASS, PUBLICATION_PASS,
// INDEXABLE, all reasons, lifecycle, provenance, topic ids, related public
// targets, receipt status. Deterministic. No boolean without reason evidence.

import { writeFileSync, mkdirSync, existsSync, readFileSync } from "node:fs";
import path from "node:path";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";

import { loadManagedCorpus } from "@/lib/content-surface-engine/conformance/corpus-loader";
import {
  evaluateContentPass,
  pickTextosContentPassProfile,
} from "@/lib/content-surface-engine/conformance/content-pass";
import { evaluateMarkdownFidelityPass } from "@/lib/content-surface-engine/conformance/fidelity-pass";
import {
  fidelityState,
  notMeasuredFidelityPass,
  type FidelityState,
} from "@/lib/content-surface-engine/conformance/fidelity-not-measured";
import { resolveContentSurface } from "@/lib/content-surface-engine/composition/resolve-content-surface";
import { textosArticleReferencePolicy } from "@/lib/content-surface-engine/surface-policy";
import { RenderReferenceBody } from "@/lib/content-surface-engine/renderer";
import { evaluateLifecycle } from "@/lib/content-surface-engine/lifecycle";
import { evaluatePublicationPass, decideIndexable } from "@/lib/content-surface-engine/publication";
import {
  evaluateInsightGates,
  type SurfaceProbe,
} from "@/lib/content-surface-engine/site-integration/insight-indexable";
import { computeLinkGraph } from "@/lib/content-surface-engine/link-graph";
import { issueReferencePublicationReceipt } from "@/lib/content-surface-engine/receipt";
import matter from "gray-matter";

const CONTRACT_FP = readFileSync(
  "contracts/content-document@1.schema.json",
  "utf8",
);
import { createHash } from "node:crypto";
const CONTRACT_FINGERPRINT = createHash("sha256")
  .update(CONTRACT_FP)
  .digest("hex");

interface Row {
  documentId: string;
  slug: string;
  contentPass: boolean;
  contentPassIssues: string[];
  fidelityPass: boolean;
  /** PASS | FAIL | NOT_MEASURED — an absent measurement is its own state, never a pass. */
  fidelityState: FidelityState;
  fidelityPassIssues: string[];
  surfacePass: boolean;
  surfacePassIssues: string[];
  publicationPass: boolean;
  publicationPassIssues: string[];
  indexable: boolean;
  indexabilityReasons: string[];
  lifecycleState: string;
  lifecycleReasons: string[];
  sourceAuthority: string;
  sourceSha: string | null;
  sourceEvidenceDigest: string | null;
  primaryTopicId: string | null;
  topicIds: string[];
  relatedPublicTargets: string[];
  receiptStatus: "ISSUED" | "NOT_ISSUED";
  receiptReasons: string[];
}

/**
 * La sonde de surface COMPLÈTE : elle résout ET rend.
 *
 * Elle vit ici et pas dans le module partagé parce que `react-dom/server` ne peut pas entrer dans
 * le graphe d'une route Next — `app/sitemap.ts` refusait de se construire avec, le build l'a dit
 * mot pour mot. Ce rapport n'est pas une route : il peut rendre, donc il rend. La composition aux
 * quatre portes reste UNE, dans `insight-indexable.ts` ; seule la sonde diffère, et l'écart est
 * déclaré des deux côtés plutôt que caché dans deux implémentations.
 */
const sondeDeSurfaceComplete: SurfaceProbe = (document) => {
  try {
    const resolved = resolveContentSurface(document, textosArticleReferencePolicy);
    renderToStaticMarkup(React.createElement(RenderReferenceBody, { resolved }));
    return { passed: true, reasons: [] };
  } catch (err) {
    return { passed: false, reasons: [(err as Error).message] };
  }
};

function main(): void {
  const corpus = loadManagedCorpus();
  const rows: Row[] = [];

  // First pass — decide indexability per document.
  const indexableSet = new Set<string>();
  const perDoc = new Map<string, unknown>();

  for (const doc of corpus) {
    // Les quatre portes sont evaluees par `evaluateInsightGates`, PARTAGE avec `app/sitemap.ts`.
    // Avant le 04/12/2026 cette composition vivait ici seule, et le sitemap en avait une autre —
    // deux champs du document, aucun verdict. Une regle ecrite a deux endroits derive ; celle-ci
    // n'a plus qu'une definition, donc le rapport ne peut plus dire autre chose que ce que le
    // sitemap emet.
    const g = evaluateInsightGates(doc, sondeDeSurfaceComplete);
    const { contentPass: cp, fidelityPass: fp, lifecycle: life, publicationPass: pub, decision } = g;
    const surfacePassed = g.surfacePass.passed;
    const surfaceReasons = [...g.surfacePass.reasons];
    if (decision.indexable) indexableSet.add(doc.identity.documentId);
    perDoc.set(doc.identity.documentId, { cp, fp, surfacePassed, surfaceReasons, life, pub, decision });
  }

  // Second pass — link graph with public target filter.
  const graph = computeLinkGraph({
    documents: corpus,
    topN: 3,
    indexableIds: indexableSet,
  });

  for (const doc of corpus) {
    const p = perDoc.get(doc.identity.documentId) as {
      cp: import("@/lib/content-surface-engine/conformance/content-pass").ContentPassResult;
      fp: import("@/lib/content-surface-engine/conformance/fidelity-pass").FidelityPassResult;
      surfacePassed: boolean;
      surfaceReasons: string[];
      life: import("@/lib/content-surface-engine/lifecycle").LifecycleEvaluation;
      pub: import("@/lib/content-surface-engine/publication").PublicationPassResult;
      decision: import("@/lib/content-surface-engine/publication").IndexableDecision;
    };
    const relatedTargets =
      graph.find((g) => g.sourceId === doc.identity.documentId)?.related.map((r) => r.targetId) ?? [];

    // Receipt (drafts → NOT_ISSUED).
    const receipt = issueReferencePublicationReceipt({
      contentDocumentId: doc.identity.documentId,
      contentRevision: String(doc.lifecycle.revisionNumber ?? 0),
      contentSchemaVersion: doc.contentSchemaVersion,
      contentContractFingerprint: CONTRACT_FINGERPRINT,
      surfacePolicyVersion: "textos-site@1",
      renderVersion: "reference@1",
      sourceSha: doc.provenance.sourceSha ?? null,
      sourceEvidenceDigest: doc.provenance.sourceEvidenceDigest ?? null,
      builtPath: `/insights/${doc.identity.slug}`,
      indexableDecision: {
        documentId: doc.identity.documentId,
        indexable: p.decision.indexable,
      },
      env: {},
    });

    rows.push({
      documentId: doc.identity.documentId,
      slug: doc.identity.slug,
      contentPass: p.cp.passed,
      contentPassIssues: p.cp.issues.map((i) => i.code),
      fidelityPass: p.fp.passed,
      fidelityState: fidelityState(p.fp),
      fidelityPassIssues: p.fp.issues.map((i) => i.code),
      surfacePass: p.surfacePassed,
      surfacePassIssues: p.surfaceReasons,
      publicationPass: p.pub.passed,
      publicationPassIssues: p.pub.issues.map((i) => i.code),
      indexable: p.decision.indexable,
      indexabilityReasons: p.decision.reasons.map((r) => r.code),
      lifecycleState: p.life.state,
      lifecycleReasons: [...p.life.reasons],
      sourceAuthority: doc.provenance.sourceAuthority,
      sourceSha: doc.provenance.sourceSha ?? null,
      sourceEvidenceDigest: doc.provenance.sourceEvidenceDigest ?? null,
      primaryTopicId: doc.editorial.primaryTopicId ?? null,
      topicIds: [...(doc.editorial.topicIds ?? [])],
      relatedPublicTargets: relatedTargets,
      receiptStatus: receipt.status,
      receiptReasons: receipt.status === "NOT_ISSUED" ? [...receipt.reasons] : [],
    });
  }

  const contentPassCount = rows.filter((r) => r.contentPass).length;
  const fidelityPassCount = rows.filter((r) => r.fidelityState === "PASS").length;
  // Counted and printed separately : an absence folded into the failures reads as a measured
  // failure, and folded into the passes it reads as a verified document. It is neither.
  const fidelityNotMeasuredCount = rows.filter((r) => r.fidelityState === "NOT_MEASURED").length;
  const surfacePassCount = rows.filter((r) => r.surfacePass).length;
  const publicationPassCount = rows.filter((r) => r.publicationPass).length;
  const indexableCount = rows.filter((r) => r.indexable).length;

  // Provenance classification per row. Governed correctly : `sourceSha` is
  // ABSENT on every corpus document (Markdown producer emits none), while
  // `sourceEvidenceDigest` is PRESENT — so the effective provenance mode is
  // NON_GIT_EVIDENCE, and the blocking reason surfaced by publication-pass is
  // `non-git-provenance-not-authorized` (a positive authorisation gate that
  // remains OFF at A3R). This is the honest state ; do not misreport as
  // `source-authority-uncertified`.
  const provenanceRows = rows.map((r) => {
    const mode = r.sourceSha
      ? "GIT_SHA"
      : r.sourceEvidenceDigest
        ? "NON_GIT_EVIDENCE"
        : "ABSENT";
    const blocker = mode === "NON_GIT_EVIDENCE"
      ? "non-git-provenance-not-authorized"
      : mode === "GIT_SHA"
        ? "source-authority-uncertified"
        : "no-provenance-declared";
    return { ...r, provenanceMode: mode, provenanceBlocker: blocker };
  });
  const provenanceModeCounts: Record<string, number> = {};
  const provenanceBlockerCounts: Record<string, number> = {};
  for (const r of provenanceRows) {
    provenanceModeCounts[r.provenanceMode] = (provenanceModeCounts[r.provenanceMode] ?? 0) + 1;
    provenanceBlockerCounts[r.provenanceBlocker] = (provenanceBlockerCounts[r.provenanceBlocker] ?? 0) + 1;
  }

  const report = {
    generatedAt: null, // deterministic
    contractFingerprint: CONTRACT_FINGERPRINT,
    counts: {
      documents: rows.length,
      contentPassCount,
      fidelityPassCount,
      fidelityNotMeasuredCount,
      surfacePassCount,
      publicationPassCount,
      indexableCount,
      noindexCount: rows.length - indexableCount,
      provenanceCertifiedCount: 0,
      provenanceModes: provenanceModeCounts,
      provenanceBlockers: provenanceBlockerCounts,
    },
    rows: provenanceRows.sort((a, b) => a.slug.localeCompare(b.slug)),
  };
  if (!existsSync("content/managed-corpus")) mkdirSync("content/managed-corpus", { recursive: true });
  writeFileSync(
    "content/managed-corpus/A3R-REPORT.json",
    JSON.stringify(report, null, 2) + "\n",
    "utf8",
  );
  console.log(
    `[a3r-report] ${rows.length} rows | CP=${contentPassCount} FP=${fidelityPassCount} FP_NOT_MEASURED=${fidelityNotMeasuredCount} SP=${surfacePassCount} PP=${publicationPassCount} IX=${indexableCount}`,
  );
}

main();
