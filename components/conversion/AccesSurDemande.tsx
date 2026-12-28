import { accessOnRequest } from "@/lib/conversion/product-entry-context";
import { ACCES_COPY } from "@/lib/i18n/acces-copy";
import type { ContentLocale } from "@/lib/i18n/locales";
import { CONTACT_DU_CONTRAT } from "@/lib/legal/coordonnees";

/**
 * L'ACCÈS SUR DEMANDE — `CTA` et `ACQ10-02`. Rendu seulement quand la vitrine sert la connexion sans la
 * création de compte. Aucun délai ni réponse n'est promis : le lien ouvre un courriel, rien de plus.
 */
export function AccesSurDemande({ locale }: { locale: ContentLocale }) {
  if (!accessOnRequest() || CONTACT_DU_CONTRAT === null) return null;
  const c = ACCES_COPY[locale];
  return (
    <aside className="content-cta" data-access-on-request>
      <p className="content-cta__body">{c.accesSurDemande}</p>
      <p className="content-cta__body">{c.offreGratuite}</p>
      <a
        className="content-cta__action"
        href={`mailto:${CONTACT_DU_CONTRAT}?subject=${encodeURIComponent(c.objetCourriel)}`}
      >
        {c.demanderAcces}
      </a>
      <p className="content-cta__disclaimer">{c.demanderAccesAide}</p>
    </aside>
  );
}

export default AccesSurDemande;
