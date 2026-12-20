import { PRODUCT_ENTRY_COPY, PRODUCT_ENTRY_COPY_VERSION, PRODUCT_ENTRY_VARIANT, type ProductEntryDecision } from "@/lib/conversion/product-entry";
import type { ContentLocale } from "@/lib/i18n/locales";

// Entrée self-serve vers le produit — RENDU SEUL. Reçoit une décision déjà prise
// (`productEntryForHomepage`) : `none` ne rend rien, jamais un bouton grisé ni un « bientôt ».
//
// LA LOCALE EST REÇUE, JAMAIS DÉDUITE — même règle que `SiteHeader` et `SiteFooter`. Le composant
// ne sait pas dans quel groupe de routes il vit ; la page le lui dit. Déduire ici reviendrait à
// recomposer une information que l'appelant possède déjà.
export function ProductEntryCta({ decision, locale }: { decision: ProductEntryDecision; locale: ContentLocale }) {
  if (decision.kind !== "render") return null;
  const copy = PRODUCT_ENTRY_COPY[locale];
  return (
    <aside
      className="content-cta"
      data-product-entry
      data-cta-variant={PRODUCT_ENTRY_VARIANT}
      data-cta-version={PRODUCT_ENTRY_COPY_VERSION}
    >
      <p className="content-cta__title">{copy.title}</p>
      <p className="content-cta__body">{copy.body}</p>
      <a className="content-cta__action" href={decision.href} rel="noopener">
        {copy.primaryLabel}
      </a>
      <p className="content-cta__disclaimer">{copy.disclaimer}</p>
    </aside>
  );
}

export default ProductEntryCta;
