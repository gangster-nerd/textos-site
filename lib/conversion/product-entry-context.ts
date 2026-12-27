import { selfServeCtaGate } from "@/lib/commit-to-content/publishability";
import { loadPinnedManifest } from "@/lib/product-manifest/manifest-schema";

import { conversionConfig } from "./conversion-config";
import { CHOOSEABLE_OFFER_IDS, decideProductEntry, type ProductEntryDecision } from "./product-entry";

/**
 * Décision d'entrée produit au BORD : le seul endroit qui lit l'environnement et le manifeste épinglé
 * pour l'entrée self-serve (même rôle que `delivery-context.ts` pour les CTA internes).
 */
function decide(
  intent: "measure" | "sign_in" | "choose_offer",
  position: "final" | "contextual" | "header",
  contentId: string,
  planId?: string,
): ProductEntryDecision {
  return decideProductEntry({
    mode: conversionConfig.mode,
    intent,
    gate: selfServeCtaGate(loadPinnedManifest(process.cwd())),
    entryUrl: process.env.PRODUCT_ENTRY_URL,
    contentId,
    position,
    planId,
    knownPlanIds: CHOOSEABLE_OFFER_IDS,
  });
}

export function productEntryForHomepage(): ProductEntryDecision {
  return decide("measure", "final", "textos-homepage");
}

/** Même porte, placement en haut de page d'accueil. */
export function productEntryForHero(): ProductEntryDecision {
  return decide("measure", "contextual", "textos-homepage");
}

/** « Sign in » de l'en-tête : vers les espaces existants. N'existe que si l'entrée existe. */
export function productSignInForHeader(): ProductEntryDecision {
  return decide("sign_in", "header", "site-header");
}

/**
 * « Retrouver cette offre dans mon espace » — pour un compte existant. Une ligne n'existe que si
 * l'offre VOYAGE réellement (`planCarried`), sinon la page promettrait un choix perdu en chemin.
 */
export function offersForExistingAccounts(): readonly { readonly id: string; readonly href: string }[] {
  return CHOOSEABLE_OFFER_IDS.flatMap((id) => {
    const d = decide("choose_offer", "contextual", "page-tarifs", id);
    return d.kind === "render" && d.planCarried ? [{ id, href: d.href }] : [];
  });
}

/** Faut-il dire que l'accès est sur demande ? Vrai seulement quand la connexion est servie sans création. */
export function accessOnRequest(): boolean {
  return conversionConfig.mode === "sign_in";
}
