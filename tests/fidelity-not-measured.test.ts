// An absent fidelity measurement is not a pass.
//
// Two reports used to fabricate `{ passed: true, sourceFingerprint: "0".repeat(64),
// documentFingerprint: "0".repeat(64), issues: [] }` when the authoritative Markdown source was
// not on disk, on the strength of a comment invoking an earlier corpus certification — without
// reading any receipt bound to the revision at hand. `scripts/a3r-report.ts` did it when the file
// was missing ; `scripts/a3-corpus-report.ts` did it UNCONDITIONALLY, for every document.
//
// `passed` is not inert. decideIndexable reads it, so a fabricated pass could make a document that
// was never verified eligible for indexing. These guards hold the three states apart and keep the
// fabrication from coming back.

import { describe, expect, test } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";

import { listInsightEntries } from "@/lib/content-surface-engine/site-integration";
import { evaluateInsightGates } from "@/lib/content-surface-engine/site-integration/insight-indexable";

import {
  FIDELITY_NOT_MEASURED,
  fidelityState,
  notMeasuredFidelityPass,
} from "@/lib/content-surface-engine/conformance/fidelity-not-measured";
import { decideIndexable } from "@/lib/content-surface-engine/publication";

const notMeasured = () =>
  notMeasuredFidelityPass({
    documentId: "d",
    producerKind: "markdown-textos-insights",
    reason: "no authoritative Markdown source at content/insights/d.md",
  });

describe("an absent fidelity measurement is its own state", () => {
  test("DECISIVE: a not-measured verdict is never a pass, and carries no fabricated digest", () => {
    const fp = notMeasured();
    expect(fp.passed).toBe(false);
    // Sixty-four zeros LOOK like a sha256. Absence must not be dressed as a measurement, so the
    // requirement is not "equals some sentinel" but "cannot be read as a digest".
    for (const fingerprint of [fp.sourceFingerprint, fp.documentFingerprint]) {
      expect(fingerprint, "an absent fingerprint must not be digest-shaped").not.toMatch(/^[0-9a-f]{64}$/);
      expect(fingerprint).toBe("");
    }
    expect(fp.issues.map((i) => i.code)).toEqual([FIDELITY_NOT_MEASURED]);
    expect(fp.issues[0].message).toContain("no authoritative Markdown source");
  });

  test("the three states are held apart: an absence is not a measured failure", () => {
    expect(fidelityState(notMeasured())).toBe("NOT_MEASURED");
    expect(fidelityState({ ...notMeasured(), passed: true })).toBe("NOT_MEASURED");
    expect(
      fidelityState({
        documentId: "d",
        producerKind: "markdown-textos-insights",
        sourceFingerprint: "a".repeat(64),
        documentFingerprint: "b".repeat(64),
        passed: true,
        issues: [],
      }),
    ).toBe("PASS");
    expect(
      fidelityState({
        documentId: "d",
        producerKind: "markdown-textos-insights",
        sourceFingerprint: "a".repeat(64),
        documentFingerprint: "b".repeat(64),
        passed: false,
        issues: [{ code: "leaf-mismatch", path: [], message: "m" }],
      }),
    ).toBe("FAIL");
  });

  test("DECISIVE: a not-measured fidelity BLOCKS indexability, and names the cause", () => {
    // The consequence that makes this more than a reporting defect: decideIndexable reads
    // `passed`, so a fabricated pass could publish a document nothing ever verified.
    const cp = { documentId: "d", profile: "default" as const, passed: true, issues: [], checked: [] };
    const surface = { passed: true, reasons: [] as readonly string[] };
    const pub = { documentId: "d", surface: "reference" as const, passed: true, issues: [] };

    const decision = decideIndexable({
      contentPass: cp,
      fidelityPass: notMeasured(),
      surfacePass: surface,
      publicationPass: pub,
    });
    expect(decision.indexable).toBe(false);
    expect(decision.reasons.flatMap((r) => r.details ?? []).join(" ")).toContain(FIDELITY_NOT_MEASURED);

    // Control: the same inputs with a real pass DO reach indexable, so the refusal above is
    // attributable to the fidelity state and not to some other gate being red.
    expect(
      decideIndexable({
        contentPass: cp,
        fidelityPass: {
          documentId: "d",
          producerKind: "markdown-textos-insights",
          sourceFingerprint: "a".repeat(64),
          documentFingerprint: "b".repeat(64),
          passed: true,
          issues: [],
        },
        surfacePass: surface,
        publicationPass: pub,
      }).indexable,
    ).toBe(true);
  });

  test("DECISIVE: neither report may fabricate a fidelity pass again", () => {
    // Structural lock, in the spirit of tests/ci-contract.test.ts: a correct third state that a
    // report stops using protects nothing, and its disappearance is silent.
    //
    // CHANGED 04/12/2026, and the reason matters. This guard used to require the two call sites
    // VERBATIM IN EACH REPORT. On 04/12 the four-gate composition moved into a module shared with
    // `app/sitemap.ts` — the sitemap had its own two-field filter and no gate verdict at all — and
    // the reports now call that module. The text moved; the behaviour did not. A guard whose
    // proxy stops tracking its intent is relaxed, not satisfied: it is re-pointed here, not
    // weakened. Fabricating a digest is still forbidden by source, because that is a textual act.
    const EVALUATEUR = "@/lib/content-surface-engine/site-integration/insight-indexable";
    const scripts = ["scripts/a3r-report.ts", "scripts/a3-corpus-report.ts"];
    for (const file of scripts) {
      const source = readFileSync(path.join(process.cwd(), file), "utf8");
      expect(source, `${file} fabricates a sha256-shaped digest`).not.toContain('"0".repeat(64)');
      const direct =
        source.includes("notMeasuredFidelityPass(") && source.includes("evaluateMarkdownFidelityPass(");
      const viaModule = source.includes(EVALUATEUR);
      expect(
        direct || viaModule,
        `${file} computes fidelity neither directly nor through the shared evaluator`,
      ).toBe(true);
    }
  });

  test("et l'état NON MESURÉ est atteint PAR LE COMPORTEMENT, pas seulement cité", () => {
    // Le verrou ci-dessus reste textuel : il dit par où passe le calcul, pas ce qu'il rend. Celui-ci
    // exerce l'évaluateur partagé sur un document dont la source qui fait foi n'existe pas, et
    // exige l'état NON MESURÉ. C'est lui qui tomberait si quelqu'un remplaçait le troisième état
    // par un succès par défaut, quel que soit le fichier où le code a migré.
    const doc = listInsightEntries()[0]?.document;
    expect(doc, "corpus vide : rien n'est mesuré").toBeDefined();
    const sansSource = {
      ...doc,
      identity: { ...doc!.identity, slug: "aucun-markdown-ne-porte-ce-slug" },
    } as typeof doc;
    const g = evaluateInsightGates(sansSource!);
    expect(fidelityState(g.fidelityPass)).toBe("NOT_MEASURED");
    expect(g.fidelityPass.passed).toBe(false);
    expect(g.fidelityPass.sourceFingerprint).toBe("");
  });
});
