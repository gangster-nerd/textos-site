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
/**
 * LA LANGUE DE LA PAGE DE DEMANDE, déclarée parce que la route la fixe.
 *
 * `/request-measurement` vit dans `app/(en)/`, et son export sert `<html lang="en">`. L'accueil
 * FRANÇAIS lie pourtant cette page, sous un libellé français — « Demander une mesure ». Sans
 * déclaration, le lien héritait du `lang="fr"` du document et menait à une page anglaise : il
 * annonçait une langue fausse, ce qui est pire qu'un lien muet.
 *
 * Trouvé par `tests/langue-des-liens.test.ts` dans le profil `editorial:demo` — le seul où cette
 * variante est rendue. Mes constructions locales, en `production/off`, ne la voyaient pas.
 *
 * Elle n'est pas lue dans `LOCALISED_DOCUMENTS` : cette table ne porte que les PAIRES de pages
 * traduites, et `/request-measurement` n'a pas de contrepartie française. Le fait vient donc du
 * groupe de routes, nommé ici avec son chemin plutôt que supposé.
 */
const LOCALE_DE_LA_DEMANDE = "en" as const;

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
          {...(LOCALE_DE_LA_DEMANDE !== locale ? { lang: LOCALE_DE_LA_DEMANDE } : {})}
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
