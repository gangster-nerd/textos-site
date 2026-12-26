// A3R §7 — CSE-backed topic hub route.
//
// The topic hub is a thin adapter over the governed CSE read model :
//   - governed topic id = slug
//   - list of matching insights derived from `topic-catalog`
//   - PUBLIC/indexable eligibility is derived from the 4-gate INDEXABLE set
//     for the current build ; not from filesystem heuristics
//
// Preview may render topic hubs for editorial review ; production only renders
// hubs that carry ≥1 four-gate INDEXABLE article, and never surfaces draft
// targets. The empty-hub state fails cleanly with notFound() in Production.

import { accueilDeLaLocale } from "@/lib/i18n/alternates";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { siteConfig } from "@/lib/config/site";
import {
  decideIndexability,
  type IndexabilityVerdict,
} from "@/lib/content-surface-engine/site-integration/indexability-authority";
import { textosArticleReferencePolicy } from "@/lib/content-surface-engine/surface-policy";
import type { ContentDocument } from "@/lib/content-surface-engine/contract/content-document";
import { previewVisibility } from "@/lib/config/preview-visibility";
import {
  listGovernedTopics,
  documentsForTopic,
} from "@/lib/content-surface-engine/site-integration";
import { serializeJsonLd } from "@/lib/schema-org/serialize";

export const dynamic = "force-static";
export const dynamicParams = false;

const EMPTY_TOPIC_SENTINEL = "__no_topic__";

export function generateStaticParams() {
  const topics = listGovernedTopics();
  if (topics.length === 0) return [{ slug: EMPTY_TOPIC_SENTINEL }];
  return topics.map((t) => ({ slug: t.slug }));
}

function humanLabel(slug: string): string {
  return slug
    .split("-")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

/**
 * AUTORITÉ UNIQUE (08/12/2026). Cette page portait DEUX FOIS le prédicat à deux champs que
 * `c44065d` avait retiré du sitemap — `publicationStatus === "published" && indexingIntent
 * === "index"` — et il y pilotait `robots: index` et le `canonical`. Ce n'était donc pas un
 * filtre d'affichage : c'était une seconde autorité d'indexabilité.
 *
 * Et l'en-tête de ce fichier promettait déjà « eligibility is derived from the 4-gate
 * INDEXABLE set », comme celui du sitemap le promettait avant correction. Un commentaire qui
 * se rassure lui-même ne garde rien.
 *
 * Le document est REMIS à l'autorité, jamais son slug : une autorité qui retrouve son
 * document est une seconde sélection même quand elle retrouve le bon.
 */
function verdictPour(document: ContentDocument): IndexabilityVerdict {
  return decideIndexability({
    document,
    locale: "en",
    policy: textosArticleReferencePolicy,
    originApproved: siteConfig.allowIndexing,
  });
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  if (slug === EMPTY_TOPIC_SENTINEL) {
    return { title: "Not found", robots: { index: false, follow: false } };
  }
  const label = humanLabel(slug);
  const canonical = `/insights/topic/${slug}`;
  const docs = documentsForTopic(slug);
  const hasPublic = docs.some((d) => verdictPour(d).indexable);
  return {
    title: `${label} — Insights`,
    description: `TextOS insights on ${label.toLowerCase()}.`,
    ...(siteConfig.allowIndexing && hasPublic
      ? { alternates: { canonical } }
      : {}),
    // LA DIRECTIVE EST TOUJOURS EXPLICITE, jamais `undefined`.
    //
    // TROUVÉE le 12/12/2026 par `tests/directive-robots-explicite.test.ts`, écrite pour la même
    // faute sur `methodology/[slug]` et `faq/[slug]`. Je ne l'avais pas cherchée ici : c'est la
    // garde qui l'a nommée. Deux défauts, de polarité inverse :
    //
    //   1. `undefined` quand le site est ouvert ET que le sujet a des articles publics, donc
    //      AUCUNE balise émise dans le cas même où la page veut être indexée. Le résultat
    //      dépendait du défaut du moteur plutôt que d'une décision lisible.
    //   2. `follow: siteConfig.allowIndexing` : verrou fermé, le hub refusait de transmettre du
    //      signal à ses propres articles. Or `follow` ne porte pas sur cette page, il porte sur
    //      le droit des AUTRES pages à recevoir du signal à travers elle. Il reste vrai.
    //
    // La forme est celle de `/insights` : les deux conditions se composent, et le ternaire
    // disparaît — il n'y avait aucune raison d'exprimer une décision par une absence.
    robots: {
      index: siteConfig.allowIndexing && hasPublic,
      follow: true,
    },
  };
}

export default async function Page({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  if (slug === EMPTY_TOPIC_SENTINEL) notFound();

  const label = humanLabel(slug);
  const allDocs = documentsForTopic(slug);
  // PR21 §3 : draft visibility governs listing ; indexability governs sitemap
  // and JSON-LD dates. Public builds without preview authorisation never list
  // drafts, regardless of indexing state.
  const publicOnly = !previewVisibility.showDraftContent;
  // Ce que la page LISTE est une question de PUBLICATION, pas d'indexabilité, et c'est le
  // même critère que `/insights` et que `generateStaticParams` de la page d'article. Marc
  // distingue explicitement les trois — visibilité en Preview, publication, indexabilité —
  // et le commentaire PR21 ci-dessus l'énonce déjà : la visibilité est gouvernée par la
  // visibilité, JAMAIS par l'indexation.
  //
  // Ce qui a été corrigé ici, deux fois
  // -----------------------------------
  // Avant le 08/12, ce filtre lisait `publicationStatus === "published" && indexingIntent
  // === "index"` : un champ d'indexabilité décidait d'une liste. En branchant l'autorité
  // j'ai retiré ce champ — et je l'ai remplacé par les quatre portes, ce qui déplaçait le
  // défaut d'un cran au lieu de le fermer : le pôle listait alors sur un critère que les
  // deux autres surfaces n'appliquent pas.
  //
  // Et je l'avais justifié par « sur les douze brouillons les deux critères rendent le même
  // ensemble » — une égalité mesurée sur un ENSEMBLE VIDE, c'est-à-dire la conformité par
  // vacuité, dans le commentaire d'un correctif dont l'objet était de la fermer.
  //
  // Pourquoi la publication et pas les portes, en deux faits mesurés
  // ---------------------------------------------------------------
  // 1. La porte de fidélité exige une source Markdown à `content/insights/<slug>.md`
  //    (insight-indexable.ts:121). Un article né de l'API n'en a pas, donc il échoue la
  //    fidélité. Si cette liste suivait les portes, TOUT article né de l'API serait absent
  //    des pôles : une règle qui exclut d'avance le mode de production normal n'est pas
  //    stricte, elle est fausse.
  // 2. Ce filtre décidait, jusqu'au 12/12/2026, si la page EXISTAIT : une liste vide rendait
  //    `notFound()`. Un critère d'indexabilité ici ne produisait donc pas « une liste
  //    incomplète » mais UNE PAGE QUI DISPARAÎT. Ce `notFound()` est retiré depuis, et
  //    l'argument n'en est pas affaibli mais déplacé : le critère décide désormais ce que la
  //    page MONTRE, et une surface qui montre moins que les deux autres reste une divergence.
  //
  // L'indexabilité du pôle reste décidée par l'autorité, dans `hasPublic` (generateMetadata).
  const visible = publicOnly
    ? allDocs.filter((d) => d.truth.publicationStatus === "published")
    : allDocs;

  // UN POLE VIDE DIT QU'IL N'A RIEN A MONTRER, PAS QU'IL EST INTROUVABLE.
  //
  // Décision du 12/12/2026. Avant, ces huit URL étaient servies en HTTP 200 avec un corps
  // VIDE sans JavaScript — mesuré en ligne, pas déduit :
  //
  //   /insights/topic/how-we-build        200 · aucun texte visible · titre « Page not found »
  //   /insights/topic/sujet-inexistant    404 · le message complet et visible
  //
  // Un slug JAMAIS généré se comportait correctement ; ce sont les URL générées qui étaient
  // cassées. `notFound()` appelé PENDANT le rendu d'une page exportée statiquement produit un
  // fichier dont le corps « introuvable » n'est résolu qu'à l'hydratation : sans JavaScript,
  // rien. La page disait donc trois choses contradictoires à la fois — « j'existe » par son
  // statut 200, « je n'existe pas » par son titre, et rien du tout par son corps. Un soft 404,
  // c'est-à-dire pire qu'un refus franc.
  //
  // L'état vide ci-dessous existait déjà, mais était réservé au mode aperçu. Le retrait du
  // `notFound()` suffit à le rendre : il est produit par le serveur, donc présent dans le HTML
  // SERVI, ce qui est tout l'objet — c'était la production côté client qui créait le corps vide.

  const canonical = `/insights/topic/${slug}`;
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": "urn:textos:org",
        name: "TextOS",
      },
      {
        "@type": "CollectionPage",
        "@id": `urn:textos:topic-hub:${slug}`,
        name: `${label} — Insights`,
        description: `Governed TextOS insights on ${label.toLowerCase()}.`,
        ...(siteConfig.allowIndexing
          ? { url: `${siteConfig.origin}${canonical}` }
          : {}),
        inLanguage: "en",
        numberOfItems: visible.length,
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }}
      />
      <main>
        <nav aria-label="Breadcrumb">
          <ol>
            <li>
              <Link href={accueilDeLaLocale("en")}>TextOS</Link>
            </li>
            <li>
              <Link href="/insights">Insights</Link>
            </li>
            <li aria-current="page">{label}</li>
          </ol>
        </nav>
        <header>
          <p className="kicker">Topic</p>
          <h1>{label}</h1>
        </header>
        {visible.length === 0 ? (
          <section data-empty-state="topic-hub">
            {/*
              Ce texte est SERVI depuis le 12/12/2026, plus seulement affiché en aperçu, et il
              portait deux fautes que seul l'aperçu rendait tolérables. Il disait « scaffolded
              from the governed corpus » — du vocabulaire interne, que Marc interdit à l'écran —
              et « when articles land they will appear here », une promesse d'avenir, que le
              manifeste produit interdit. Le registre est maintenant celui de `/insights`, dont
              l'état vide dit « No articles are currently published in this section. »
            */}
            <h2>No articles on this topic yet</h2>
            <p>
              No articles are currently published on this topic.{" "}
              <Link href="/insights">Browse all insights</Link>.
            </p>
          </section>
        ) : (
          <ul>
            {visible.map((d) => {
              const isDraft = d.truth.publicationStatus !== "published";
              return (
                <li key={d.identity.documentId}>
                  <Link href={`/insights/${d.identity.slug}`}>{d.identity.title}</Link>
                  <p className="data-label">{d.identity.description}</p>
                  {isDraft ? (
                    <span data-role="topic-hub-draft-badge">draft · not public</span>
                  ) : null}
                </li>
              );
            })}
          </ul>
        )}
      </main>
    </>
  );
}
