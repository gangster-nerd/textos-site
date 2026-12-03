import { pageFileExists } from "@/lib/routes/page-file";

import { conversionConfig } from "./conversion-config";
import type { CtaDeliveryContext } from "./cta-resolver";

/**
 * Contexte de livraison réel — le seul endroit qui touche l'environnement et le filesystem.
 *
 * Il vivait en privé dans `content-gates`, où seuls les documents pouvaient l'atteindre. La page
 * d'accueil porte désormais la même proposition commerciale et doit être soumise EXACTEMENT aux
 * mêmes contrôles : route réelle, endpoint configuré, mentions légales publiées. D'où un module
 * partagé — et non un second contexte pour la homepage.
 *
 * Le remonter ici plutôt que de le recopier évite la dérive qui aurait suivi — deux contextes,
 * l'un vérifiant l'existence de la route et l'autre l'oubliant, sans que rien ne le signale.
 */
export function deliveryContext(): CtaDeliveryContext {
  return {
    mode: conversionConfig.mode,
    // Résolution déléguée à `lib/routes/page-file` : depuis que chaque locale a sa propre racine
    // documentaire, une route vit dans `app/(fr)/…` ou `app/(en)/…`. Reconstruire le chemin ici
    // répondrait `false` pour TOUTES les routes et éteindrait les CTA en silence.
    routeExists: (route) => pageFileExists(process.cwd(), route.split("/").filter(Boolean)),
    endpointConfigured: conversionConfig.formEndpoint !== null,
    legalNoticePublished: conversionConfig.legalNoticePublished,
  };
}
