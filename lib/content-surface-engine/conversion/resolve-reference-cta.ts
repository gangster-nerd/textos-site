// A2 — CTA resolution for the REFERENCE surface.
//
// The CTA registry is the authority on which sales propositions may appear on which surface.
// This bridge maps semantic CTA intents carried on a ContentDocument (opaque `ctaIntentId`
// strings, see contract/content-document.ts / ConversionSchema) to CTA variants approved for
// the TextOS reference surface. Fail-closed: unknown intents, disabled variants, missing
// destinations all resolve to `null`.
//
// Semantic intents (mission-declared candidates):
//   * MEASURE_BRAND   → `measurement_request` (approved on `product_article` surface)
//   * EXPLORE_PRODUCT → currently no approved variant (fail-closed placeholder)
//   * READ_DEEPER     → currently no approved variant (fail-closed placeholder)
//
// The bridge NEVER hardcodes a product URL. Every destination comes from the registry.
//
// DELIVERY GATE — the same one the homepage, FAQ and methodology CTAs go through
// (`ctaDeliveryViolations`): `CONVERSION_MODE=off` renders no CTA, the destination must be an
// exported route, and `live` requires the endpoint and the published legal notice. The context is
// INJECTED (required) so this module stays pure and no caller can forget it: before this gate,
// insights articles rendered CTAs pointing to a page that said "not accepting submissions".

import type { CtaVariant } from "@/lib/conversion/cta-registry";
import { contentLocaleDuTag } from "@/lib/i18n/locales";
import { getCtaVariant } from "@/lib/conversion/cta-registry";
import { ctaDeliveryViolations, type CtaDeliveryContext } from "@/lib/conversion/cta-resolver";
import type { ResolvedContentSurface } from "../contract/resolved-content-surface";

export type SemanticCtaIntent =
  | "MEASURE_BRAND"
  | "EXPLORE_PRODUCT"
  | "READ_DEEPER";

const INTENT_TO_REGISTRY_ID: Record<SemanticCtaIntent, string> = {
  MEASURE_BRAND: "measurement_request",
  EXPLORE_PRODUCT: "claim_lookup", // currently disabled — resolves to null
  READ_DEEPER: "trial", // currently disabled — resolves to null
};

export interface ResolvedReferenceCta {
  intent: SemanticCtaIntent;
  variantId: string;
  version: number;
  title: string;
  body: string;
  primaryLabel: string;
  destination: string;
  disclaimer: string | null;
}

export interface ResolveReferenceCtaInput {
  resolved: ResolvedContentSurface;
  intent: string;
  /** Delivery context (`deliveryContext()` at the edge, an explicit one in tests). */
  delivery: CtaDeliveryContext;
}

function isSemanticIntent(candidate: string): candidate is SemanticCtaIntent {
  return candidate === "MEASURE_BRAND"
    || candidate === "EXPLORE_PRODUCT"
    || candidate === "READ_DEEPER";
}

function acceptable(variant: CtaVariant | undefined): variant is CtaVariant & { destination: string } {
  if (!variant) return false;
  if (variant.status !== "approved") return false;
  if (variant.destination === null) return false;
  return true;
}

/**
 * Resolve a semantic CTA intent for a given resolved surface. Returns `null` when:
 *   - the surface policy denies CTAs (`resolved.conversion.effectiveCtaAllowed === false`)
 *   - the intent is not recognized
 *   - the registry variant is not `approved` or has no destination
 *   - the variant is not authorized on the reference `product_article` surface
 *   - the variant is not deliverable (`ctaDeliveryViolations`: mode `off`, missing route, `live`
 *     without endpoint or legal notice)
 *
 * Never throws. The renderer must accept `null` as "no CTA rendered" — no grey button, no
 * "coming soon", no dead link.
 */
export function resolveReferenceCta(input: ResolveReferenceCtaInput): ResolvedReferenceCta | null {
  const { resolved, intent } = input;
  if (!resolved.conversion.effectiveCtaAllowed) return null;
  if (!isSemanticIntent(intent)) return null;

  const registryId = INTENT_TO_REGISTRY_ID[intent];
  const variant = getCtaVariant(registryId);
  if (!acceptable(variant)) return null;

  // Reference is a product_article surface (per TextOS policy); the variant must permit it.
  if (!variant.allowedSurfaces.includes("product_article")) return null;
  if (ctaDeliveryViolations(variant, input.delivery).length > 0) return null;

  // LA LANGUE DU CTA EST CELLE DU DOCUMENT QUI LE PORTE, jamais une valeur par défaut : un bloc
  // commercial dans une autre langue que sa page est exactement le défaut que ce lot ferme.
  // `resolved.language` est une étiquette BCP 47 venue du document, donc du DEHORS, et
  // `contentLocaleDuTag` est la seule porte d'entrée dans le type.
  const locale = contentLocaleDuTag(resolved.language);
  // AUCUN REPLI. Un document dans une langue que le site ne publie pas ne reçoit pas un CTA
  // anglais « en attendant » : le contrat de cette fonction est déjà « null = aucun CTA rendu »,
  // et c'est la réponse juste. Servir une proposition commerciale dans la mauvaise langue est
  // pire que n'en servir aucune — et un repli silencieux est ce que `locales.ts` interdit.
  if (locale === null) return null;

  return {
    intent,
    variantId: variant.id,
    version: variant.version,
    title: variant.title[locale],
    body: variant.body[locale],
    primaryLabel: variant.primaryLabel[locale],
    destination: variant.destination,
    disclaimer: variant.disclaimer?.[locale] ?? null,
  };
}
