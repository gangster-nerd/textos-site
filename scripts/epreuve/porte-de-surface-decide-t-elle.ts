// MESURE (non commise) — SURFACE_PASS peut-elle être la SEULE porte fermée, telle que
// `app/sitemap.ts` la consulte (sonde `resolveOnlySurfaceProbe`, sans rendu) ?
//
// `resolveContentSurface` ne lève que DEUX exceptions : SurfaceNotAllowedError (étape 1) et
// UncertifiedProvenanceError (étape 2). On balaye ces deux conditions, et toutes les autres
// variations qui ferment une porte, sur les douze documents du corpus, et l'on cherche UN cas
// où SURFACE=FAIL alors que PUBLICATION=PASS. S'il n'en existe aucun, le retrait de SURFACE ne
// peut changer aucune décision de sitemap : la porte est DÉCORATIVE pour cette décision.
import { loadManagedCorpus } from "@/lib/content-surface-engine/conformance/corpus-loader";
import { evaluateInsightGates } from "@/lib/content-surface-engine/site-integration/insight-indexable";
import { ContentDocumentSchema } from "@/lib/content-surface-engine/contract/content-document";

const SHA_MAIN = "a0efa146a8691938b624c156d99f4663f6f92218";
const SHA_INCONNU = "0000000000000000000000000000000000000000";

const mutations: Record<string, (d: any) => void> = {
  "aucune (publiable)": () => {},
  "allowedSurfaces=[native]": (d) => { d.truth.allowedSurfaces = ["native"]; },
  "allowedSurfaces=[native,reference]": (d) => { d.truth.allowedSurfaces = ["native", "reference"]; },
  "sourceSha inconnu de T0": (d) => { d.provenance.sourceSha = SHA_INCONNU; },
  "sourceSha retiré (non-Git)": (d) => { delete d.provenance.sourceSha; d.provenance.sourceAuthority = "UNCERTIFIED"; },
  "body vidé": (d) => { d.body = []; },
  "claimIds vidé": (d) => { d.truth.claimIds = []; },
  "status=draft + noindex": (d) => { d.truth.publicationStatus = "draft"; d.seo.indexingIntent = "noindex"; },
  "noindex seul": (d) => { d.seo.indexingIntent = "noindex"; },
  "conversionAllowed=false": (d) => { d.conversion.conversionAllowed = false; },
};

let cas = 0, refusesParZod = 0;
const surfaceSeule: string[] = [];
const paires = new Map<string, number>();

for (const base of loadManagedCorpus()) {
  for (const [nom, muter] of Object.entries(mutations)) {
    const d = structuredClone(base) as any;
    d.truth.publicationStatus = "published";
    d.seo.indexingIntent = "index";
    d.provenance.sourceSha = SHA_MAIN;
    d.provenance.sourceAuthority = "CERTIFIED_MAIN";
    if (d.lifecycle.firstPublishedAt === null) d.lifecycle.firstPublishedAt = d.lifecycle.publishedAt;
    muter(d);
    const p = ContentDocumentSchema.safeParse(d);
    if (!p.success) { refusesParZod++; continue; }
    cas++;
    const g = evaluateInsightGates(p.data);
    const cle = `SURFACE=${g.surfacePass.passed ? "PASS" : "FAIL"} PUBLICATION=${g.publicationPass.passed ? "PASS" : "FAIL"}`;
    paires.set(cle, (paires.get(cle) ?? 0) + 1);
    if (!g.surfacePass.passed && g.publicationPass.passed) {
      surfaceSeule.push(`${base.identity.slug} · ${nom}`);
    }
  }
}

console.log(`cas mesurés : ${cas}  (refusés par le contrat Zod avant mesure : ${refusesParZod})`);
for (const [cle, n] of [...paires].sort()) console.log(`  ${cle} : ${n} cas`);
console.log(
  surfaceSeule.length === 0
    ? "\nAUCUN cas où SURFACE=FAIL et PUBLICATION=PASS.\n→ Sur cet espace de mesure, retirer SURFACE_PASS de la conjonction ne change aucune décision."
    : `\n${surfaceSeule.length} cas où SURFACE seule ferme :\n` + surfaceSeule.map((s) => "  " + s).join("\n"),
);
