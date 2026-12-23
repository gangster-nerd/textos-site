import Link from "next/link";

import {
  PRODUCT_ENTRY_COPY_VERSION,
  PRODUCT_ENTRY_HERO_LABEL,
  PRODUCT_ENTRY_VARIANT,
  conditionAccesProduit,
  type ProductEntryDecision,
} from "@/lib/conversion/product-entry";
import type { ContentLocale } from "@/lib/i18n/locales";

/**
 * Actions du haut de page d'accueil — RENDU SEUL, à partir de décisions déjà prises :
 *   - « Run a measurement » : l'entrée self-serve, même porte que `ProductEntryCta` ;
 *   - « Request an assisted measurement » : la variante interne déjà RÉSOLUE par le registre CTA.
 * Aucune des deux n'est rendue sans sa décision ; sans aucune, rien n'est rendu (ni bouton grisé, ni
 * « bientôt »). Les attributs `data-cta-*` portent variante, version et position pour la mesure
 * d'audience, sans donnée personnelle.
 */
export function HeroActions({
  productEntry,
  assisted,
  locale,
}: {
  locale: ContentLocale;
  productEntry: ProductEntryDecision;
  assisted: { readonly variant: string; readonly version: number; readonly href: string; readonly label: string } | null;
}) {
  const showEntry = productEntry.kind === "render";
  if (!showEntry && assisted === null) return null;
  // La condition ne vaut que pour l'entrée self-serve. La mesure assistée est une autre porte :
  // elle est demandée, pas ouverte sur invitation, et lui coller cette phrase serait faux.
  const condition = showEntry ? conditionAccesProduit(locale) : null;
  return (
    <>
      {condition !== null ? (
        <p className="hero__condition" data-access-condition>
          {condition}
        </p>
      ) : null}
    <p className="hero__actions" data-hero-actions>
      {/*
        `data-entry-hero` MARQUE L'ENTRÉE, PAS LE CONTENEUR — ET SON NOM N'EST PAS UN PRÉFIXE.

        Deux corrections, l'une par la porte et l'autre par le banc lui-même.

        UN. `data-hero-actions`, au <p> ci-dessus, est rendu AUSSI quand seule la mesure assistée
        existe — c'est l'état du profil `editorial:demo`, où la page porte « Demander une mesure »
        et aucune entrée self-serve. Mon premier banc lisait ce conteneur pour conclure « une
        entrée est servie », et la porte l'a refusé. Le marqueur dit maintenant ce qu'il désigne.

        DEUX. Je l'avais d'abord nommé `data-product-entry-hero`. Or `data-product-entry` en est un
        PRÉFIXE : tout `indexOf("data-product-entry")` tombait sur le lien du haut de page au lieu
        du bloc, et le découpage du bloc ne trouvait plus sa condition. Un marqueur qui préfixe un
        autre casse toute recherche par sous-chaîne, en silence et dans le bon sens — il trouve
        quelque chose.
      */}
      {showEntry && (
        <a
          className="content-cta__action"
          data-entry-hero
          href={productEntry.href}
          rel="noopener"
          data-cta-variant={PRODUCT_ENTRY_VARIANT}
          data-cta-version={PRODUCT_ENTRY_COPY_VERSION}
          data-cta-position="hero"
        >
          {PRODUCT_ENTRY_HERO_LABEL[locale]}
        </a>
      )}
      {assisted !== null && (
        <Link
          className={showEntry ? "hero__secondary" : "content-cta__action"}
          href={assisted.href}
          data-cta-variant={assisted.variant}
          data-cta-version={assisted.version}
          data-cta-position="hero"
        >
          {assisted.label}
        </Link>
      )}
    </p>
    </>
  );
}

export default HeroActions;
