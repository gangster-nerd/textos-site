// SITE-OWNED. An absent fidelity measurement is its own state.
//
// WHY THIS FILE EXISTS, AND WHY IT IS HERE RATHER THAN IN fidelity-pass/.
//
// Two site reports used to fabricate `{ passed: true, sourceFingerprint: "0".repeat(64),
// documentFingerprint: "0".repeat(64), issues: [] }` when the authoritative Markdown source was
// not on disk, on the strength of a comment invoking an earlier corpus certification — without
// reading any receipt bound to the revision at hand. `scripts/a3r-report.ts` did it when the file
// was missing ; `scripts/a3-corpus-report.ts` did it UNCONDITIONALLY, for every document.
//
// `passed` is not inert : publication/indexable.ts reads it, so a fabricated pass could make a
// document that nothing ever verified eligible for indexing.
//
// `conformance/fidelity-pass/` is PRODUCT-OWNED — vendored byte-identical from textos-v0 and
// pinned by sha256 in OWNERSHIP.json. The only legitimate way to change it is to change the
// product and re-vendor. So the third state lives here, in a site-owned file, and composes the
// product's shape instead of editing it.
//
// WHY THE FINGERPRINTS ARE EMPTY STRINGS AND NOT NULL. `FidelityPassResult` declares them as
// `string`. Widening that to `string | null` is the right fix and it belongs to the PRODUCT, not
// here. The empty string is chosen deliberately as the least dishonest value available under that
// constraint : it cannot be mistaken for a digest, where sixty-four zeros look exactly like one.
// `fidelityState()` — not the fingerprints — is what carries the verdict.

import type {
  FidelityPassResult,
  ProducerKind,
} from "./fidelity-pass";

/** Issue code carried by a verdict that was never measured. */
export const FIDELITY_NOT_MEASURED = "fidelity-not-measured";

/** The three states a fidelity verdict can hold. An absent measurement is its own state. */
export type FidelityState = "PASS" | "FAIL" | "NOT_MEASURED";

/**
 * A fidelity verdict for a document whose authoritative source was not available.
 *
 * An absent measurement is NOT a pass and NOT a measured failure:
 *   - `passed: false`, so no downstream gate can mistake it for a verified document;
 *   - fingerprints empty, so nothing resembles a real digest;
 *   - a single issue carrying FIDELITY_NOT_MEASURED, so the cause reads rather than infers.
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
    sourceFingerprint: "",
    documentFingerprint: "",
    passed: false,
    issues: [{ code: FIDELITY_NOT_MEASURED, path: [], message: input.reason }],
  };
}

export function fidelityState(result: FidelityPassResult): FidelityState {
  if (result.issues.some((i) => i.code === FIDELITY_NOT_MEASURED)) return "NOT_MEASURED";
  return result.passed ? "PASS" : "FAIL";
}
