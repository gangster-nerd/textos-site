// L'AUTORITÉ UNIQUE D'INDEXABILITÉ.
//
// Décision de Marc du 08/12/2026 : l'indexabilité est déterminée par une autorité unique,
// réutilisant les quatre portes existantes, l'intention éditoriale, la politique de surface
// et l'autorisation globale d'indexation ; le résultat est partagé par les pages d'articles,
// les directives robots, le sitemap et les pages thématiques. Aucune règle SEO parallèle.
//
// Le défaut qu'elle ferme, mesuré avant d'être corrigé
// ---------------------------------------------------
// Trois surfaces répondaient à la même question par trois chemins :
//
//   app/sitemap.ts                      les quatre portes
//   insights/[slug] (page d'article)    compiled.metadata.robots, soit `effectiveIndexing`
//   insights/topic/[slug]               deux champs du document, le prédicat même que
//                                       c44065d avait retiré du sitemap
//
// Mesure du désaccord, sur un document du corpus publié SANS toucher à sa provenance :
//
//   page d'article   robots {"index":true,"follow":true}   canonical émis
//   sitemap          quatre portes : false                 motif publication-pass-failed
//
// Et le verrou extérieur ne couvrait pas la directive : le MÊME document, `siteOrigin` nul,
// rendait toujours `index:true`. Le `canonical` était tenu, `robots` non. Ce qui contenait
// l'écart était `robots.txt` servant `Disallow: /` — un interrupteur global qui n'a pas été
// conçu pour ça, et qui disparaît le jour où l'indexation s'ouvre.
//
// Ce que l'autorité N'EST PAS
// ---------------------------
// Elle n'est pas injectée dans le moteur de surface. Le cliquet de `resolve-content-surface`
// — une politique peut seulement RÉTROGRADER une intention — est correct ; le défaut n'était
// pas une logique fausse, c'était DEUX AUTORITÉS répondant à la même question. Corriger le
// moteur aurait réparé ce qui n'est pas cassé, et créé la seconde architecture interdite.
//
// Elle ne décide pas non plus de deux questions voisines, que Marc distingue explicitement :
//   - la VISIBILITÉ des brouillons en Preview reste à `previewVisibility` ;
//   - la PUBLICATION ÉDITORIALE reste `truth.publicationStatus`, portée par le document.
// L'indexabilité est la troisième, et elle seule vit ici.
//
// Et `app/robots.ts` n'entre pas dans son périmètre : il décide du SITE, pas d'un document.
//
// Deux contraintes de forme, et ce sont des contrats
// --------------------------------------------------
// 1. L'autorité REÇOIT le document que la sélection a retenu ; elle ne va pas le chercher.
//    Une signature qui prend un slug et retrouve le document est une SECONDE SÉLECTION même
//    quand elle retrouve le bon : c'est la forme qui est interdite, pas le résultat. Ce
//    module n'importe donc rien qui atteigne le corpus, et un test le vérifie en lisant sa
//    source — pas en faisant confiance à cette phrase.
// 2. Elle REÇOIT la locale ; elle ne la déduit pas. C'est ce qui la rend réutilisable pour
//    les variantes françaises et internationales à venir sans ouvrir de chantier
//    multilingue : la locale est portée dans le verdict et, AUJOURD'HUI, ne change aucune
//    décision. Un test épingle cette égalité, pour que le jour où elle doit compter, le
//    changement soit énoncé et non glissé.

import type { ContentDocument } from "../contract/content-document";
import type { ResolvedContentSurface } from "../contract/resolved-content-surface";
import type { SurfacePolicy } from "../contract/surface-policy";
import { resolveContentSurface } from "../composition/resolve-content-surface";
import type { ContentLocale } from "@/lib/i18n/locales";
import { evaluateInsightGates, type SurfaceProbe } from "./insight-indexable";

export const INDEXABILITY_AUTHORITY_VERSION = "indexability-authority@1" as const;

export interface IndexabilityRequest {
  /** Le document que la sélection a RETENU. Jamais un slug. */
  readonly document: ContentDocument;
  /** La locale de la surface qui demande. Reçue, jamais déduite. */
  readonly locale: ContentLocale;
  /** La politique de la surface qui demande — c'est elle qui peut rétrograder. */
  readonly policy: SurfacePolicy;
  /** L'autorisation globale d'indexation (`siteConfig.allowIndexing`). */
  readonly originApproved: boolean;
}

export interface IndexabilityVerdict {
  readonly authorityVersion: typeof INDEXABILITY_AUTHORITY_VERSION;
  /** La page peut-elle être indexée. */
  readonly indexable: boolean;
  /** Les liens de la page peuvent-ils être suivis. */
  readonly follow: boolean;
  /** Un `canonical` peut-il être déclaré (voir la note ci-dessous). */
  readonly canonicalAllowed: boolean;
  /** La locale reçue, reportée telle quelle. */
  readonly locale: ContentLocale;
  /** Les motifs de refus, nommés depuis les sorties du moteur et des portes. */
  readonly refusals: readonly string[];
  /** La surface résolue, quand elle a pu l'être — pour que l'appelant ne la résolve pas deux fois. */
  readonly resolved: ResolvedContentSurface | null;
}

/**
 * Décide l'indexabilité. Une seule résolution de surface, une seule composition.
 *
 * `follow` : faux seulement quand le DOCUMENT lui-même n'est pas publiable — un brouillon
 * ne doit pas propager de signal de lien. Quand le refus ne vient que du verrou global ou
 * d'une rétrogradation de politique, les liens restent suivables. C'est la convention déjà
 * en vigueur dans le dépôt (brouillon `follow:false`, page de liste verrou fermé
 * `follow:true`), reprise ici au lieu d'être réinventée.
 *
 * `canonicalAllowed` : lié aux QUATRE PORTES et à l'origine, pas à `indexable`. Un document
 * publiable dont la surface rétrograde l'intention garde son `canonical` — c'est le
 * comportement actuel, et un `canonical` sur une page `noindex` consolide des signaux.
 * Le lier à `indexable` aurait retiré un canonical que personne n'a demandé de retirer.
 */
export function decideIndexability(request: IndexabilityRequest): IndexabilityVerdict {
  const { document, locale, policy, originApproved } = request;

  // UNE seule résolution, et c'est le moteur qui la fait. Son échec est le motif de surface
  // que les portes liront : la sonde ne refait pas le travail, elle le rapporte.
  let resolved: ResolvedContentSurface | null = null;
  let surfaceRefusal: string | null = null;
  try {
    resolved = resolveContentSurface(document, policy);
  } catch (err) {
    surfaceRefusal = (err as Error).message;
  }
  const probe: SurfaceProbe = () =>
    resolved !== null
      ? { passed: true, reasons: [] }
      : { passed: false, reasons: [surfaceRefusal ?? "surface non résolue"] };

  const gates = evaluateInsightGates(document, probe);
  const refusals: string[] = [];

  if (!gates.decision.indexable) {
    // Les motifs viennent de la décision des portes, pas d'une relecture des champs.
    // `reasons` porte un code et des détails ; on garde le CODE, qui est le motif nommé,
    // et on laisse les détails à l'appelant qui voudra les lire sur la décision.
    refusals.push(...gates.decision.reasons.map((r) => r.code));
  }

  // L'intention éditoriale et la politique de surface, lues dans le verdict DU MOTEUR
  // (`effectiveIndexing`), jamais recomposées ici — recomposer serait la règle parallèle.
  if (resolved !== null && resolved.metadata.effectiveIndexing !== "index") {
    refusals.push(
      resolved.metadata.indexingDowngraded
        ? "surface-policy-downgraded"
        : "editorial-intent-noindex",
    );
  }

  if (!originApproved) refusals.push("origin-not-approved");

  const documentIsPublishable = gates.decision.indexable;
  const indexable =
    originApproved &&
    documentIsPublishable &&
    resolved !== null &&
    resolved.metadata.effectiveIndexing === "index";

  return {
    authorityVersion: INDEXABILITY_AUTHORITY_VERSION,
    indexable,
    follow: documentIsPublishable,
    canonicalAllowed: originApproved && documentIsPublishable,
    locale,
    refusals,
    resolved,
  };
}

/** Forme Next.js de la directive, pour que chaque surface n'invente pas la sienne. */
export function robotsFromVerdict(verdict: IndexabilityVerdict): {
  index: boolean;
  follow: boolean;
} {
  return { index: verdict.indexable, follow: verdict.follow };
}
