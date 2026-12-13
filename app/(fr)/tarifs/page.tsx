import type { Metadata } from "next";

import { TarifsSurface } from "@/components/site/TarifsSurface";
import { siteConfig } from "@/lib/config/site";
import { TARIFS_FR } from "@/lib/i18n/tarifs-copy";

export const dynamic = "force-static";

export const metadata: Metadata = {
  title: TARIFS_FR.titre,
  description: TARIFS_FR.description,
  // La directive est EXPLICITE et composée avec le verrou du site, comme l'exige
  // `tests/directive-robots-explicite.test.ts` depuis le 12/12/2026. Contrairement à l'annexe,
  // cette page n'engage rien : elle a vocation à être indexée le jour où Marc ouvre le verrou.
  robots: { index: siteConfig.allowIndexing, follow: true },
};

export default function TarifsPage() {
  return <TarifsSurface copy={TARIFS_FR} />;
}
