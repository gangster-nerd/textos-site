import type { MetadataRoute } from "next";
import { siteConfig } from "@/lib/config/site";
import { loadCollection, isIndexable } from "@/lib/content/content-loader";
import {
  listInsightEntries,
  listGovernedTopics,
} from "@/lib/content-surface-engine/site-integration";
import { decideIndexability } from "@/lib/content-surface-engine/site-integration/indexability-authority";
import { textosArticleReferencePolicy } from "@/lib/content-surface-engine/surface-policy";

export const dynamic = "force-static";

const PAGES_INDEXABLES = ["/tarifs", "/pricing", "/questions-frequentes"] as const;

/**
 * A3R §8 — éligibilité des insights au sitemap public.
 *
 * CORRIGÉ le 04/12/2026. Cet en-tête promettait déjà la conjonction aux quatre portes —
 * CONTENT_PASS && FIDELITY_PASS && SURFACE_PASS && PUBLICATION_PASS — et la fonction qui filtrait
 * réellement lisait DEUX CHAMPS du document, sans consulter le moindre verdict. `decideIndexable`
 * existait, était exporté, et n'était appelé par aucun fichier de `app/` ni de `lib/`.
 *
 * Le commentaire se rassurait lui-même : « avec le corpus de 12 brouillons la conjonction est
 * FAUSSE pour chaque article, donc 0 URL ». C'était vrai pour une AUTRE raison — les douze sont
 * des brouillons, le premier champ suffisait — et il annonçait la suite : « it will begin to
 * appear here without any code change here ». Le premier article publié serait entré au sitemap
 * public sans qu'aucune porte soit consultée.
 *
 * La décision est maintenant prise par `decideInsightIndexable`, qui appelle les quatre
 * évaluateurs. Elle est partagée avec `scripts/a3r-report.ts` : une seule définition, donc le
 * rapport et le sitemap ne peuvent pas diverger.
 *
 * `siteConfig.allowIndexing == false` reste le verrou EXTÉRIEUR, fermé par défaut : une
 * construction non indexable rend un sitemap VIDE quel que soit l'état du corpus.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  if (!siteConfig.allowIndexing) return [];

  const faqDocs = loadCollection("faq").filter(isIndexable);
  // AUTORITÉ UNIQUE (08/12/2026). Le sitemap consultait les quatre portes directement ;
  // il passe par l'autorité partagée, qui y ajoute l'intention éditoriale, la politique de
  // surface et l'autorisation globale — et que la page d'article et la page thématique
  // consultent désormais aussi. Le document est REMIS à l'autorité, jamais son slug.
  const insightEntries = listInsightEntries().filter(
    (e) =>
      decideIndexability({
        document: e.document,
        locale: "en",
        policy: textosArticleReferencePolicy,
        originApproved: siteConfig.allowIndexing,
      }).indexable,
  );

  const faqLatest = faqDocs.length
    ? faqDocs.reduce(
        (acc, doc) =>
          doc.frontmatter.updatedAt > acc ? doc.frontmatter.updatedAt : acc,
        faqDocs[0].frontmatter.updatedAt,
      )
    : null;

  const entries: MetadataRoute.Sitemap = [
    { url: `${siteConfig.origin}/`, priority: 1 },
    // Version anglaise de la page d'accueil (la page `/` est en français depuis le 25/11/2026).
    { url: `${siteConfig.origin}/en`, priority: 0.9 },
    // `SITEMAP`, 28/12/2026 : les pages écrites à la main qui déclarent `index` quand le verrou s'ouvre.
    // `tests/sitemap-pages-publiques.test.ts` confronte cette liste à leur propre directive robots.
    ...PAGES_INDEXABLES.map((chemin) => ({ url: `${siteConfig.origin}${chemin}`, priority: 0.8 })),
  ];

  if (faqDocs.length > 0) {
    entries.push({
      url: `${siteConfig.origin}/faq`,
      ...(faqLatest ? { lastModified: new Date(faqLatest) } : {}),
      priority: 0.7,
    });
    for (const doc of faqDocs) {
      entries.push({
        url: `${siteConfig.origin}/faq/${doc.slug}`,
        lastModified: new Date(doc.frontmatter.updatedAt),
        priority: 0.6,
      });
    }
  }

  if (insightEntries.length > 0) {
    entries.push({
      url: `${siteConfig.origin}/insights`,
      priority: 0.7,
    });
    for (const e of insightEntries) {
      entries.push({
        url: `${siteConfig.origin}/insights/${e.document.identity.slug}`,
        ...(e.document.lifecycle.updatedAt
          ? { lastModified: new Date(e.document.lifecycle.updatedAt) }
          : {}),
        priority: 0.6,
      });
    }
    const publiclyEligibleIds = new Set(
      insightEntries.map((e) => e.document.identity.documentId),
    );
    for (const topic of listGovernedTopics()) {
      const eligibleInTopic = topic.documentIds.filter((id) =>
        publiclyEligibleIds.has(id),
      );
      if (eligibleInTopic.length > 0) {
        entries.push({
          url: `${siteConfig.origin}/insights/topic/${topic.slug}`,
          priority: 0.5,
        });
      }
    }
  }

  return entries;
}
