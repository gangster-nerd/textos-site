/**
 * REGISTRE DES LANGUES DU SITE PUBLIC — la liste déclarée, et un seul comportement pour ce qui n'y est pas.
 *
 * POURQUOI CE MODULE. Avant lui, « quelles langues textos.io sert-il ? » n'avait aucune réponse dans
 * le code. Le site est français avec UNE page anglaise écrite à la main (`app/en/page.tsx`), reliée
 * par deux liens `hrefLang`, et `app/layout.tsx` déclarait `<html lang="en">` pour TOUTES les pages
 * — y compris françaises. Ajouter une langue était donc un travail d'archéologie, et la racine du
 * document annonçait déjà la mauvaise langue pour un produit dont la promesse est la visibilité dans
 * les réponses d'IA.
 *
 * CE QU'IL NE FAIT PAS. Il n'ajoute aucune langue, et il n'introduit pas de routage par langue. Il
 * déclare ce qui existe, pour que l'ajout d'une langue devienne BORNÉ : le compilateur énumère les
 * tables à remplir, et un test dit quand c'est complet. C'est le motif déjà éprouvé dans
 * `textos-v0` (`src/lib/i18n/**`), et celui que `lib/i18n/fr-homepage.ts` applique déjà à l'échelle
 * d'une page — vérité dans le registre de capacités, traduction à part, test de parité.
 *
 * CONTRAINTE D'ARCHITECTURE À NE PAS CONTOURNER. `site-runtime-architecture.spec.md` §0 INV-1 impose
 * un rendu static-first, et `next.config.mjs` l'applique par `output: "export"`. Il n'y a donc pas
 * de middleware : la langue ne peut JAMAIS être négociée côté serveur (ni `Accept-Language`, ni
 * `headers()`). Elle vient du chemin, et d'elle seule. Toute fonction de ce module est pure.
 */

/**
 * Les langues que le site public sert. Une entrée ici est une décision produit (A1.1) et de
 * publication (A1.5) — jamais une capacité déduite d'un code ISO.
 *
 * `fr` est la langue principale ; `en` existe depuis le 25/11/2026 sous la forme d'une page d'accueil
 * unique. Aucune autre langue n'est déclarée : l'espagnol demande la décision de Marc, et ce module
 * existe précisément pour qu'elle se prenne sans réécrire le site.
 */
export const SITE_LOCALES = ["fr", "en"] as const;

export type SiteLocale = (typeof SITE_LOCALES)[number];

/** Langue servie quand le chemin n'en désigne aucune : la racine `/` est française. */
export const DEFAULT_SITE_LOCALE: SiteLocale = "fr";

export function isSiteLocale(value: unknown): value is SiteLocale {
  return typeof value === "string" && (SITE_LOCALES as readonly string[]).includes(value);
}

/**
 * La langue d'un chemin, et le SEUL endroit qui en décide.
 *
 * Règle, lisible et contestable : le premier segment du chemin s'il désigne une langue déclarée,
 * sinon la langue par défaut. `/en` et `/en/...` sont anglais ; tout le reste est français, ce qui
 * décrit exactement le site d'aujourd'hui sans rien y changer.
 *
 * Un premier segment INCONNU rend la langue par défaut et non `null` : ce n'est pas un repli
 * silencieux mais la description du site réel — `/insights` est une page française, pas une page
 * dans une langue « insights ». Le jour où un segment de langue deviendra obligatoire sur toutes les
 * routes, c'est cette fonction qui changera, à un seul endroit, avec son test.
 */
export function siteLocaleOfPath(pathname: string): SiteLocale {
  const first = pathname.replace(/^\/+/, "").split("/")[0] ?? "";
  return isSiteLocale(first) ? first : DEFAULT_SITE_LOCALE;
}

/** Valeur de l'attribut `lang` d'un document, dérivée du chemin. Jamais un littéral dans un layout. */
export function htmlLangOfPath(pathname: string): SiteLocale {
  return siteLocaleOfPath(pathname);
}
