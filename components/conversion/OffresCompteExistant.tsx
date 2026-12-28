import { OFFRES } from "@/lib/config/tarifs";
import { offersForExistingAccounts } from "@/lib/conversion/product-entry-context";
import { ACCES_COPY } from "@/lib/i18n/acces-copy";
import type { ContentLocale } from "@/lib/i18n/locales";

/** `ACQ10-02` — un compte existant retrouve l'offre choisie après connexion. Rien si elle ne voyage pas. */
export function OffresCompteExistant({ locale }: { locale: ContentLocale }) {
  const offres = offersForExistingAccounts(locale);
  if (offres.length === 0) return null;
  return (
    <section data-existing-account-offers>
      <p>{ACCES_COPY[locale].dejaUnAcces}</p>
      <ul>
        {offres.map((o) => (
          <li key={o.id}>
            <a href={o.href} rel="noopener" data-chosen-offer={o.id}>
              {OFFRES.find((x) => x.nom.toLowerCase() === o.id)?.nom ?? o.id}
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default OffresCompteExistant;
