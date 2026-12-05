// MESURE (non commise) — état des quatre portes, article par article, sur le corpus du disque.
import { loadManagedCorpus } from "@/lib/content-surface-engine/conformance/corpus-loader";
import { evaluateInsightGates } from "@/lib/content-surface-engine/site-integration/insight-indexable";

const docs = loadManagedCorpus();
console.log(`corpus: ${docs.length} documents`);
let eligibles = 0;
for (const d of docs) {
  const g = evaluateInsightGates(d);
  if (g.decision.indexable) eligibles++;
  const portes = [
    `CONTENT=${g.contentPass.passed ? "PASS" : "FAIL"}`,
    `FIDELITY=${g.fidelityPass.passed ? "PASS" : "FAIL"}`,
    `SURFACE=${g.surfacePass.passed ? "PASS" : "FAIL"}`,
    `PUBLICATION=${g.publicationPass.passed ? "PASS" : "FAIL"}`,
  ].join(" ");
  console.log(
    `${g.decision.indexable ? "ELIGIBLE  " : "INELIGIBLE"} ${d.identity.slug.padEnd(38)} ${portes}`,
  );
  for (const r of g.decision.reasons) {
    console.log(`              motif: ${r.code}`);
    for (const det of r.details) console.log(`                 - ${det}`);
  }
}
console.log(`\nTOTAL: ${eligibles} eligible(s) / ${docs.length - eligibles} ineligible(s)`);
