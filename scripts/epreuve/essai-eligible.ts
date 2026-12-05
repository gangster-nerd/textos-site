// MESURE (non commise) — peut-on rendre UN document éligible aux quatre portes ?
import { loadManagedCorpus } from "@/lib/content-surface-engine/conformance/corpus-loader";
import { evaluateInsightGates } from "@/lib/content-surface-engine/site-integration/insight-indexable";
import { ContentDocumentSchema } from "@/lib/content-surface-engine/contract/content-document";

const SLUG = process.argv[2] ?? "observatory-not-cms";
const SHA_CERTIFIE = "a0efa146a8691938b624c156d99f4663f6f92218";

const base = loadManagedCorpus().find((d) => d.identity.slug === SLUG);
if (!base) throw new Error(`slug absent du corpus : ${SLUG}`);

const brut = structuredClone(base) as Record<string, any>;
brut.truth.publicationStatus = "published";
brut.seo.indexingIntent = "index";
brut.provenance.sourceSha = SHA_CERTIFIE;
brut.provenance.sourceAuthority = "CERTIFIED_MAIN";
if (brut.lifecycle.firstPublishedAt === null) brut.lifecycle.firstPublishedAt = brut.lifecycle.publishedAt;

const parsed = ContentDocumentSchema.safeParse(brut);
if (!parsed.success) {
  console.log("REFUS DU CONTRAT (Zod) :");
  console.log(JSON.stringify(parsed.error.issues, null, 2));
  process.exit(1);
}

const g = evaluateInsightGates(parsed.data);
console.log(`slug: ${SLUG}`);
console.log(`CONTENT=${g.contentPass.passed} FIDELITY=${g.fidelityPass.passed} SURFACE=${g.surfacePass.passed} PUBLICATION=${g.publicationPass.passed}`);
console.log(`lifecycle=${g.lifecycle.state}`);
console.log(`indexable=${g.decision.indexable}`);
for (const r of g.decision.reasons) {
  console.log(`  motif: ${r.code}`);
  for (const d of r.details) console.log(`    - ${d}`);
}
