// MESURE (non commise) — un document PUBLIABLE qui demande « noindex » est-il refusé par les portes ?
import { loadManagedCorpus } from "@/lib/content-surface-engine/conformance/corpus-loader";
import { evaluateInsightGates } from "@/lib/content-surface-engine/site-integration/insight-indexable";
import { ContentDocumentSchema } from "@/lib/content-surface-engine/contract/content-document";
import { resolveContentSurface } from "@/lib/content-surface-engine/composition/resolve-content-surface";
import { textosArticleReferencePolicy } from "@/lib/content-surface-engine/surface-policy";

const base = loadManagedCorpus().find((d) => d.identity.slug === "observatory-not-cms")!;
for (const intent of ["index", "noindex"]) {
  const brut = structuredClone(base) as Record<string, any>;
  brut.truth.publicationStatus = "published";
  brut.seo.indexingIntent = intent;
  brut.provenance.sourceSha = "a0efa146a8691938b624c156d99f4663f6f92218";
  brut.provenance.sourceAuthority = "CERTIFIED_MAIN";
  const p = ContentDocumentSchema.safeParse(brut);
  if (!p.success) { console.log(`${intent}: REFUS ZOD ${JSON.stringify(p.error.issues.map(i=>i.message))}`); continue; }
  const g = evaluateInsightGates(p.data);
  const s = resolveContentSurface(p.data, textosArticleReferencePolicy);
  console.log(`indexingIntent=${intent.padEnd(8)} indexable(4 portes)=${g.decision.indexable}  surface.indexability=${JSON.stringify((s as any).indexability ?? (s as any).seo ?? null)}`);
}
