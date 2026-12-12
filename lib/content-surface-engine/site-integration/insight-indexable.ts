import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

import matter from "gray-matter";

import { resolveContentSurface } from "@/lib/content-surface-engine/composition/resolve-content-surface";
import {
  evaluateContentPass,
  pickTextosContentPassProfile,
} from "@/lib/content-surface-engine/conformance/content-pass";
import { evaluateMarkdownFidelityPass } from "@/lib/content-surface-engine/conformance/fidelity-pass";
import { notMeasuredFidelityPass } from "@/lib/content-surface-engine/conformance/fidelity-not-measured";
import type { ContentDocument } from "@/lib/content-surface-engine/contract/content-document";
import { evaluateLifecycle } from "@/lib/content-surface-engine/lifecycle";
import {
  decideIndexable,
  evaluatePublicationPass,
  type IndexableDecision,
} from "@/lib/content-surface-engine/publication";
import { textosArticleReferencePolicy } from "@/lib/content-surface-engine/surface-policy";

/**
 * LA décision d'indexabilité d'un article, aux quatre portes — une seule fois, pour tous ses
 * appelants.
 *
 * ## Ce que ce module corrige
 *
 * `app/sitemap.ts` portait en en-tête : « The insights corpus is emitted into the public sitemap
 * ONLY when the ContentDocument is publication-eligible per the four-gate INDEXABLE conjunction :
 * CONTENT_PASS && FIDELITY_PASS && SURFACE_PASS && PUBLICATION_PASS. »
 *
 * Mesuré le 04/12/2026, sa fonction de filtre lisait **deux champs du document** —
 * `truth.publicationStatus` et `seo.indexingIntent` — et **aucun verdict de porte**. Elle
 * n'importait pas `decideIndexable`, qui était exporté et **appelé par zéro fichier** de `app/`
 * ou `lib/` : du code mort à côté d'un commentaire qui le promettait.
 *
 * Le commentaire se rassurait lui-même : « avec le corpus de 12 brouillons, la conjonction est
 * FAUSSE pour chaque article ». C'est vrai, et **pour une autre raison que celle annoncée** : les
 * douze sont des brouillons, donc le premier des deux champs suffisait. La sûreté était
 * ACCIDENTELLE. Et le commentaire annonçait lui-même la suite : « it will begin to appear here
 * without any code change here ». Le premier article publié serait donc entré au sitemap public
 * sans qu'aucune porte soit consultée.
 *
 * ## Pourquoi ce module et pas une composition neuve
 *
 * La composition aux quatre portes existait déjà et tournait : `scripts/a3r-report.ts`. Elle est
 * extraite ici telle quelle plutôt que réécrite, et le rapport l'appelle désormais aussi — une
 * seule définition, donc pas de dérive entre ce que le rapport mesure et ce que le sitemap émet.
 *
 * ## Fermé par défaut, y compris sur l'absence de mesure
 *
 * La fidélité se remesure sur le Markdown de référence quand il est sur le disque. **Quand il n'y
 * est pas, l'état est `NOT_MEASURED`, qui n'est ni un succès ni un échec mesuré — et qui ne rend
 * pas indexable.** Une absence de mesure ne vaut pas une mesure réussie ; c'est la règle que ce
 * dépôt a payée ailleurs.
 *
 * Ce module vit sous `site-integration/` : `publication/indexable.ts` et
 * `publication/publication-pass.ts` sont PRODUIT-PROPRIÉTAIRES (`OWNERSHIP.json`) et ne sont pas
 * modifiés — ils sont appelés.
 */
/**
 * La sonde de SURFACE — injectable, et c'est une contrainte de plateforme, pas un confort.
 *
 * Le rendu complet appelle `renderToStaticMarkup`. Next REFUSE qu'un module de route importe
 * `react-dom/server` : construire `app/sitemap.ts` avec ce module échouait sur
 * « You're importing a component that imports react-dom/server ». Mesuré, pas supposé — le build
 * l'a dit.
 *
 * `indexable.ts` prévoit ce cas dans son propre en-tête : « we accept a pre-computed boolean plus
 * reasons so consumers can invoke rendering however they wish (some prefer to catch throw, others
 * use a dry-run) ». La sonde est donc un PARAMÈTRE, pas une seconde composition.
 *
 * **Ce que la sonde par défaut ne couvre pas, et il faut le savoir :** elle résout la surface sans
 * la rendre. Une exception du RENDEUR, après une résolution réussie, lui échapperait. Le rapport
 * `a3r-report.ts`, qui n'est pas une route, passe la sonde complète. L'écart est donc déclaré ici
 * plutôt que caché dans deux implémentations qui dériveraient.
 */
export type SurfaceProbe = (document: ContentDocument) => {
  passed: boolean;
  reasons: readonly string[];
};

/** Résolution seule : tout ce qu'une route peut faire sans tirer `react-dom/server`. */
export const resolveOnlySurfaceProbe: SurfaceProbe = (document) => {
  try {
    resolveContentSurface(document, textosArticleReferencePolicy);
    return { passed: true, reasons: [] };
  } catch (err) {
    return { passed: false, reasons: [(err as Error).message] };
  }
};

export interface InsightGateEvaluation {
  readonly contentPass: ReturnType<typeof evaluateContentPass>;
  readonly fidelityPass: ReturnType<typeof notMeasuredFidelityPass>;
  readonly surfacePass: { readonly passed: boolean; readonly reasons: readonly string[] };
  readonly lifecycle: ReturnType<typeof evaluateLifecycle>;
  readonly publicationPass: ReturnType<typeof evaluatePublicationPass>;
  readonly decision: IndexableDecision;
}

/**
 * Les quatre verdicts ET la décision, rendus ensemble.
 *
 * Les PARTIES sont rendues, pas seulement le verdict, parce que `scripts/a3r-report.ts` en a
 * besoin pour détailler chaque porte. Sans cela il garderait sa propre composition à côté de
 * celle-ci — deux définitions de la même règle, soit exactement la dérive qui a produit le
 * défaut : un commentaire qui promettait les quatre portes à côté d'un filtre qui lisait deux
 * champs.
 */
export function evaluateInsightGates(
  document: ContentDocument,
  surfaceProbe: SurfaceProbe = resolveOnlySurfaceProbe,
): InsightGateEvaluation {
  const contentPass = evaluateContentPass({
    document,
    profile: pickTextosContentPassProfile(document),
  });

  // FIDÉLITÉ — remesurée sur la source qui fait foi, ou explicitement NON MESURÉE.
  const mdPath = path.join("content/insights", `${document.identity.slug}.md`);
  const fidelityPass = existsSync(mdPath)
    ? evaluateMarkdownFidelityPass({
        documentId: document.identity.documentId,
        authoritativeMarkdown: matter(readFileSync(mdPath, "utf8")).content,
        compiledDocument: document,
      })
    : notMeasuredFidelityPass({
        documentId: document.identity.documentId,
        producerKind: "markdown-textos-insights",
        reason: `no authoritative Markdown source at ${mdPath}`,
      });

  // SURFACE — la sonde décide. Une exception EST le verdict, elle n'est pas avalée.
  const surfacePass = surfaceProbe(document);

  const publicationPass = evaluatePublicationPass({
    document,
    surface: "reference",
    lifecycleState: evaluateLifecycle({ document, reviewWindowDays: null }).state,
  });


  const lifecycle = evaluateLifecycle({ document, reviewWindowDays: null });
  const decision = decideIndexable({
    contentPass,
    fidelityPass,
    surfacePass,
    publicationPass,
  });
  return { contentPass, fidelityPass, surfacePass, lifecycle, publicationPass, decision };
}

/** La décision seule, pour les appelants qui n'ont pas besoin du détail des portes. */
export function decideInsightIndexable(
  document: ContentDocument,
  surfaceProbe?: SurfaceProbe,
): IndexableDecision {
  return evaluateInsightGates(document, surfaceProbe).decision;
}

/** Vrai seulement si les quatre portes concluent. Aucune autre lecture n'en tient lieu. */
export function insightIsIndexable(document: ContentDocument, surfaceProbe?: SurfaceProbe): boolean {
  return decideInsightIndexable(document, surfaceProbe).indexable;
}
