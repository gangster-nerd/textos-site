import type { Metadata } from "next";

import { TarifsSurface } from "@/components/site/TarifsSurface";
import { productEntryForHomepage } from "@/lib/conversion/product-entry-context";
import { alternateLanguagesFor } from "@/lib/i18n/alternates";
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
  // Les alternates ne sont émis QUE verrou ouvert, comme sur les deux accueils : une annotation
  // `hreflang` qui pointe vers une origine non approuvée ne vaut rien, et un canonical émis depuis
  // une origine provisoire est pire que pas de canonical.
  ...(siteConfig.allowIndexing
    ? { alternates: { canonical: "/tarifs", languages: alternateLanguagesFor("/tarifs") } }
    : {}),
};

export default function TarifsPage() {
  // La décision d'entrée produit est PRISE ICI et passée déjà faite — la surface ne la prend
  // pas. Même porte que les deux accueils : `productEntryForHomepage` lit les trois conditions
  // et rend `none` tant qu'elles ne sont pas toutes remplies.
  return <TarifsSurface copy={TARIFS_FR} locale="fr" currentUrl="/tarifs" productEntry={productEntryForHomepage("fr")} />;
}
