// A1R Phase 3 — FIDELITY_PASS shared result shape.
//
// Producer-neutral by design. Markdown is one producer ; TextOS Act, external
// evidence chains, ShortsOS scripts are others. Each producer plugs in a
// concrete evaluator whose only obligation is to fill this result shape.

import { createHash } from "node:crypto";

/** Which producer emitted the ContentDocument being verified. */
export type ProducerKind =
  | "markdown-textos-insights"
  | "act-native-composition"
  | "shortsos-script"
  | "external-evidence-chain";

export type FidelityDifferenceKind =
  | "missing-in-roundtrip"
  | "extra-in-roundtrip"
  | "type-mismatch"
  | "value-mismatch"
  | "children-length-mismatch"
  | "leaf-mismatch";

export interface FidelityIssue {
  code: string;
  path: readonly (string | number)[];
  message: string;
  nearestBlockId?: string;
  differenceKind?: FidelityDifferenceKind;
  expected?: unknown;
  actual?: unknown;
}

export interface FidelityPassResult {
  producerKind: ProducerKind;
  documentId: string;
  /** NULL means the fingerprint was never computed — see notMeasuredFidelityPass. */
  sourceFingerprint: string | null;
  /** NULL means the fingerprint was never computed — see notMeasuredFidelityPass. */
  documentFingerprint: string | null;
  /** FALSE for a measured failure AND for an absent measurement. Never assume a pass. */
  passed: boolean;
  issues: readonly FidelityIssue[];
  /** Diagnostic counts — never authoritative on their own. */
  counts?: {
    source: Record<string, number>;
    roundtrip: Record<string, number>;
  };
}

/**
 * Deterministic sha256 of arbitrary UTF-8 payload. Used for both source and document
 * fingerprints so downstream consumers can pin exact inputs.
 */
export function fingerprintUtf8(payload: string): string {
  return createHash("sha256").update(payload).digest("hex");
}

/** Issue code carried by a result that was never measured. */
export const FIDELITY_NOT_MEASURED = "fidelity-not-measured";

/**
 * A fidelity verdict for a document whose authoritative source was not available.
 *
 * WHY THIS EXISTS. Two reports used to fabricate `{ passed: true, sourceFingerprint:
 * "0".repeat(64), documentFingerprint: "0".repeat(64), issues: [] }` when no Markdown source was
 * found on disk, on the strength of a comment invoking an earlier certification — without reading
 * any receipt bound to the revision at hand. That is a control declaring a success where it never
 * compared anything, and `passed` is not inert: decideIndexable reads it, so a fabricated pass
 * could make a never-verified document indexable.
 *
 * An absent measurement is NOT a pass and NOT a measured failure. This result is the third state,
 * named once so neither report has to invent it again:
 *   - `passed: false`, so no downstream gate can mistake it for a verified document;
 *   - fingerprints `null`, so nothing resembles a real digest — sixty-four zeros look like one;
 *   - a single issue carrying FIDELITY_NOT_MEASURED, so the cause is readable rather than inferred.
 *
 * Restoring the measurement means supplying the authoritative source, never relaxing this.
 */
export function notMeasuredFidelityPass(input: {
  documentId: string;
  producerKind: ProducerKind;
  reason: string;
}): FidelityPassResult {
  return {
    producerKind: input.producerKind,
    documentId: input.documentId,
    sourceFingerprint: null,
    documentFingerprint: null,
    passed: false,
    issues: [{ code: FIDELITY_NOT_MEASURED, path: [], message: input.reason }],
  };
}

/** The three states a fidelity verdict can hold. An absent measurement is its own state. */
export type FidelityState = "PASS" | "FAIL" | "NOT_MEASURED";

export function fidelityState(result: FidelityPassResult): FidelityState {
  if (result.issues.some((i) => i.code === FIDELITY_NOT_MEASURED)) return "NOT_MEASURED";
  return result.passed ? "PASS" : "FAIL";
}
