import type { Metadata } from "next";

import { siteConfig } from "./site";

/**
 * Métadonnées de la racine documentaire — FACTORISÉES, parce qu'il y a désormais une racine par
 * locale (`app/(fr)/layout.tsx`, `app/(en)/layout.tsx`).
 *
 * Deux copies dériveraient : l'une garderait le verrou `allowIndexing`, l'autre l'oublierait, et
 * un build non approuvé deviendrait indexable sur la moitié du site sans qu'aucun test ne le voie.
 *
 * CE LOT NE TRADUIT PAS CES MÉTADONNÉES. Le titre et la description sont le texte PUBLIC du site :
 * les réécrire serait une décision éditoriale, pas une correction d'accessibilité. Les localiser
 * est un lot distinct, à soumettre. La valeur est donc identique pour les deux racines — et
 * identique, octet pour octet, à celle de `app/layout.tsx` au SHA 6c3add64.
 */
export function rootMetadata(): Metadata {
  return {
    metadataBase: new URL(siteConfig.origin),
    robots: siteConfig.allowIndexing
      ? { index: true, follow: true }
      : { index: false, follow: false },
    title: {
      default: "TextOS — Authority Intelligence System",
      template: "%s | TextOS",
    },
    description:
      "TextOS measures how AI answer engines cite your brand — reproducibly, with dispersion and completeness. Not a score. A measurement.",
    // Origine provisoire : pas de canonical. Une valeur inconnue se déclare absente,
    // jamais par une valeur fausse (localhost / URL qui 404).
    ...(siteConfig.allowIndexing ? { alternates: { canonical: "/" } } : {}),
    openGraph: {
      type: "website",
      siteName: "TextOS",
      // Origine provisoire : pas d'og:url absolu (valeur inconnue = absente, jamais fausse).
      ...(siteConfig.allowIndexing ? { url: siteConfig.origin } : {}),
      title: "TextOS — Authority Intelligence System",
      description:
        "Measure authority presence in AI answer engines — reproducibly and defensibly.",
    },
  };
}
