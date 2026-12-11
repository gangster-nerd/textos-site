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
//    quand elle retrouve le bon : c'est la forme qui est interdite, pas le résultat.
//
//    La frontière exacte, parce qu'une formulation trop large promet ce que la chaîne ne
//    tient pas : **l'autorité ne choisit pas quel document ; elle lit des preuves sur le
//    document qu'on lui donne.** Elle touche bien le disque — `evaluateInsightGates` lit la
//    source Markdown pour MESURER la fidélité — et lire une preuve n'est pas sélectionner.
//    Ce qui est interdit est d'atteindre un CATALOGUE, c'est-à-dire un module qui rend des
//    documents.
//
//    Gardé, et dérivé : le test marche le graphe d'imports TRANSITIF de ce module et refuse
//    tout catalogue à n'importe quelle profondeur. Sa première version était une liste de
//    sept noms tenue à la main, qui ne voyait ni `evaluateInsightGates` ni ce qu'il importe
//    — l'ensemble de recherche était énuméré au lieu d'être dérivé, le défaut même que ce
//    dépôt traque ailleurs. Mis à l'épreuve, le graphe attrape deux catalogues là où la
//    liste n'en voyait aucun.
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
 * Trois axes, trois critères — la distinction que Marc pose explicitement :
 *
 *   indexable         l'AUTORITÉ entière : quatre portes + intention + politique + origine
 *   follow            la PUBLICATION seule
 *   canonicalAllowed  la PUBLICATION, plus l'origine approuvée
 *
 * POURQUOI `follow` suit la publication et non le verdict — formulation d'A6-D en relecture
 * indépendante, conservée parce qu'elle est plus forte que la mienne :
 *
 *   `index` et `follow` répondent à des questions sur des OBJETS DIFFÉRENTS. `index` porte
 *   sur l'éligibilité de CETTE page. `follow` porte sur le droit des AUTRES pages à recevoir
 *   du signal à travers elle.
 *
 * Un échec de porte est une preuve sur CE document. `fidelity NOT_MEASURED` dit « nous
 * n'avons pas pu certifier ce document contre sa source faisant foi » — un énoncé sur notre
 * capacité de mesure, pas sur le caractère privé du contenu. Lier `follow` au verdict entier
 * propagerait vers l'extérieur une lacune de certification locale, c'est-à-dire l'inverse
 * d'un confinement.
 *
 * Le cas le plus défavorable n'est pas la fidélité mais `content-pass` en échec — un
 * document publié au contenu malformé. Sous `follow = published`, cette page transmet du
 * signal vers d'AUTRES pages, qui sont saines, et n'est pas indexée elle-même. Un `nofollow`
 * ne protégerait rien et réduirait l'exploration des pages correctes. La règle tient dans son
 * cas le plus défavorable, et c'est ce qui la justifie — mon argument d'origine (« un
 * brouillon n'est pas public ») n'expliquait que le cas du brouillon.
 *
 * `canonicalAllowed` suit la publication pour une raison distincte : un canonical sur une
 * page non publiée désignerait comme autoritative une URL qui n'a pas à l'être.
 *
 * CORRIGÉ le 08/12/2026, et c'était ma régression. En branchant l'autorité j'avais lié ces
 * deux-là aux quatre portes. Avant, la page lisait `isPublished` pour les deux
 * (`[slug]/page.tsx` à 64d6980). Conséquence mesurée par le témoin de l'article né de
 * l'API : un article PUBLIÉ qui échoue la fidélité recevait `nofollow` et perdait son
 * canonical, alors que le pôle thématique de la même construction émettait `follow`. Deux
 * réponses dans le même export, et une page publiée privée de signaux qu'elle avait avant.
 *
 * Un brouillon, lui, garde `follow:false` : il n'est pas public, et une URL accessible à un
 * relecteur ne doit pas propager de signal de lien. C'est la convention du dépôt, reprise
 * et non réinventée.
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

  const gatesPass = gates.decision.indexable;
  // L'axe PUBLICATION, lu sur le document. Ce n'est pas un champ SEO : c'est l'acte
  // éditorial, et il gouverne ce qui est servi, listé et suivable.
  const published = document.truth.publicationStatus === "published";
  const indexable =
    originApproved &&
    gatesPass &&
    resolved !== null &&
    resolved.metadata.effectiveIndexing === "index";

  return {
    authorityVersion: INDEXABILITY_AUTHORITY_VERSION,
    indexable,
    follow: published,
    // `originApproved` est REDONDANT ici, et il faut le dire pour qu'il ne soit pas pris
    // demain pour la garde qui tient : les cinq routes passent déjà
    // `siteOrigin: allowIndexing ? origin : null` à `compileAuthority`, donc aucun canonical
    // n'existe verrou fermé, par ce chemin-là. Relevé par A6-D, qui allait écrire que ce lot
    // fermait un trou sur le canonical et a vérifié avant de l'affirmer.
    //
    // Conservé parce qu'il est cohérent avec les cinq autres pages du dépôt et inoffensif,
    // mais LE SEUL TROU QUE CE LOT FERME EST SUR `robots`. Le terme opérant est `published`.
    // Une garde redondante finit par être prise pour celle qui tient.
    canonicalAllowed: originApproved && published,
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
