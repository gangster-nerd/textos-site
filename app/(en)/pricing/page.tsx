import type { Metadata } from "next";

import { TarifsSurface } from "@/components/site/TarifsSurface";
import { alternateLanguagesFor } from "@/lib/i18n/alternates";
import { siteConfig } from "@/lib/config/site";
import { TARIFS_EN } from "@/lib/i18n/tarifs-copy";

export const dynamic = "force-static";

export const metadata: Metadata = {
  title: TARIFS_EN.titre,
  description: TARIFS_EN.description,
  robots: { index: siteConfig.allowIndexing, follow: true },
  // Les alternates ne sont émis QUE verrou ouvert, comme sur les deux accueils : une annotation
  // `hreflang` qui pointe vers une origine non approuvée ne vaut rien, et un canonical émis depuis
  // une origine provisoire est pire que pas de canonical.
  ...(siteConfig.allowIndexing
    ? { alternates: { canonical: "/pricing", languages: alternateLanguagesFor("/pricing") } }
    : {}),
};

export default function PricingPage() {
  return <TarifsSurface copy={TARIFS_EN} locale="en" currentUrl="/pricing" />;
}
