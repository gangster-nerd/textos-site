// MESURE (non commise) — quels motifs de refus sont ATTEIGNABLES depuis app/sitemap.ts ?
import { loadManagedCorpus } from "@/lib/content-surface-engine/conformance/corpus-loader";
import { evaluateInsightGates } from "@/lib/content-surface-engine/site-integration/insight-indexable";
import { ContentDocumentSchema } from "@/lib/content-surface-engine/contract/content-document";

const base = structuredClone(loadManagedCorpus()[0]) as any;
base.truth.publicationStatus = "published";
base.seo.indexingIntent = "index";
base.provenance.sourceSha = "a0efa146a8691938b624c156d99f4663f6f92218";
base.provenance.sourceAuthority = "CERTIFIED_MAIN";
if (base.lifecycle.firstPublishedAt === null) base.lifecycle.firstPublishedAt = base.lifecycle.publishedAt;

// seo-indexing-intent-forbidden-for-status : index + non publié. Le contrat l'accepte-t-il ?
const d = structuredClone(base);
d.truth.publicationStatus = "draft";
d.seo.indexingIntent = "index";
const p = ContentDocumentSchema.safeParse(d);
console.log("index + draft, depuis le disque :",
  p.success ? "ACCEPTÉ par le contrat" : `REFUSÉ par le contrat — ${p.error.issues.map((i:any)=>i.message).join(" / ")}`);

// lifecycle : quel état le chemin du sitemap peut-il produire ?
const etats = new Set<string>();
for (const doc of loadManagedCorpus()) etats.add(evaluateInsightGates(doc).lifecycle.state);
const g = evaluateInsightGates(ContentDocumentSchema.parse(base));
etats.add(g.lifecycle.state);
console.log("états de cycle de vie observables depuis ce chemin :", [...etats].join(", "));
console.log("   (evaluateLifecycle est appelé sans `previous` et avec reviewWindowDays:null —");
console.log("    SOURCE_CHANGED, MATURITY_CHANGED et NEEDS_REVIEW exigent l'un ou l'autre)");
