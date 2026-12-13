import type { Metadata } from "next";

import { TarifsSurface } from "@/components/site/TarifsSurface";
import { siteConfig } from "@/lib/config/site";
import { TARIFS_EN } from "@/lib/i18n/tarifs-copy";

export const dynamic = "force-static";

export const metadata: Metadata = {
  title: TARIFS_EN.titre,
  description: TARIFS_EN.description,
  robots: { index: siteConfig.allowIndexing, follow: true },
};

export default function PricingPage() {
  return <TarifsSurface copy={TARIFS_EN} />;
}
