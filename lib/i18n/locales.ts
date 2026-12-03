/**
 * Les langues du CONTENU PUBLIÉ du site — table FERMÉE.
 *
 * ## Trois axes de langue, qui ne se déduisent jamais l'un de l'autre
 *
 * Le produit en nomme déjà deux, et sa doctrine est reprise ici mot pour mot parce qu'elle vaut
 * identiquement sur la vitrine (provenance : `textos-v0`, tronc `cert/textos-v1-e2e-20261023`
 * @ `b450886`, `src/lib/i18n/locales.ts`, blob `6409ed6d0763369e500747088a624d210ff766d7`) :
 *
 *  1. **langue de l'INTERFACE** — les mots de TextOS adressés à un opérateur connecté.
 *     `INTERFACE_LOCALES` côté produit. **Pas cet axe** : la vitrine n'a pas d'opérateur.
 *  2. **langue du CLIENT** — son marché, ses questions mesurées, ses articles. Fermée par
 *     `LOCALE_TO_MARKET` côté produit. **Pas cet axe** non plus.
 *  3. **langue du CONTENU PUBLIÉ** — la langue dans laquelle une page publique est écrite, lue par
 *     un visiteur qui n'a pas de compte. **C'est cet axe, et il est propre au site.**
 *
 * On ne réutilise donc pas `INTERFACE_LOCALES` : ce serait exactement la dérivation que la doctrine
 * produit interdit (« Les deux tables sont indépendantes par construction […] Rien ici ne doit
 * dériver l'une de l'autre »). Ce qu'on réutilise, c'est sa FORME — table fermée, `as const`, une
 * seule porte d'entrée dans le type — et sa règle : « Une entrée ici est une décision, pas une
 * capacité déduite d'un code ISO. » Un code de langue accepté au hasard produirait un site à moitié
 * traduit sans que rien n'échoue.
 *
 * ## Ajouter une langue
 *
 * Le critère du produit (arbitrage D2, `docs/design/i18n-20261120/DECISIONS-RO.md`) s'applique ici
 * avec une transposition, et sa deuxième condition est la plus contraignante pour la vitrine :
 * **publier une page qui promet la mesure d'un marché que le produit ne sait pas mesurer ferait
 * dépasser le site au-delà du produit** — ce que `pnpm verify:product-manifest` et le job
 * `product-truth` de la CI refusent déjà. Une langue n'entre donc ici que si le produit peut tenir
 * ce que la page dira dans cette langue, et si une personne identifiée peut relire la traduction et
 * tenir sa terminologie dans le temps.
 *
 * ## Ce module ne négocie rien
 *
 * Il ne lit ni en-tête, ni cookie, ni position : il nomme les langues que le site publie. La
 * négociation est un lot distinct, et le produit a DÉJÀ sa fonction pure pour cela
 * (`negotiateFromAcceptLanguage`, même dossier côté produit). Elle ne peut pas être appelée
 * par-dessus `output: "export"`, qui retire tout runtime serveur — c'est le point
 * d'implémentation qui est en question, jamais la capacité.
 */

/** Les langues de contenu publiées, par ordre de déclaration. `as const` : la liste EST le type. */
export const CONTENT_LOCALES = ["fr", "en"] as const;

export type ContentLocale = (typeof CONTENT_LOCALES)[number];

/**
 * La langue servie quand aucune autre source ne répond.
 *
 * `en` — et c'est une DIVERGENCE ASSUMÉE avec le produit, dont
 * `DEFAULT_INTERFACE_LOCALE` vaut `fr`. Elle n'est pas une préférence : au SHA `6c3add64`, mesuré
 * sur l'export statique, **25 des 28 pages exportées sont anglaises** ; seules `/`, `/legal` et
 * `/legal/cgv` sont françaises. Le repli décrit l'état réel du corpus publié. Le produit, lui,
 * replie en français parce que son interface est française. Les deux valeurs sont justes sur leur
 * propre axe, et c'est précisément pourquoi les tables ne se dérivent pas.
 *
 * Ce n'est PAS un repli de traduction : une clé manquante doit échouer, jamais retomber
 * silencieusement sur une autre langue (même doctrine « fail closed » que le traducteur produit).
 */
export const DEFAULT_CONTENT_LOCALE: ContentLocale = "en";

/** Vrai pour une langue de contenu de la table. Le seul moyen d'entrer dans le type. */
export function isContentLocale(value: unknown): value is ContentLocale {
  return typeof value === "string" && (CONTENT_LOCALES as readonly string[]).includes(value);
}

/**
 * Nom du groupe de routes App Router qui porte la racine documentaire d'une locale.
 *
 * Un groupe de routes `(x)` n'apparaît PAS dans l'URL : `app/(fr)/legal/page.tsx` sert toujours
 * `/legal`. C'est ce qui permet à chaque page d'avoir son propre `<html lang>` sans changer une
 * seule URL publique — et donc sans décision SEO.
 *
 * À noter, parce que la conclusion du produit ne se transporte PAS ici : l'arbitrage D1 côté
 * produit a écarté l'option « chemin d'URL `/en/...` » au motif que « le référencement ne compte
 * pas : l'application est `noindex, nofollow` ». Sur la vitrine, le référencement compte. La même
 * question se posera donc au lot d'arborescence, avec une réponse qui peut légitimement différer ;
 * elle n'est pas héritée.
 *
 * Dérivé, jamais écrit en dur : c'est le seul endroit qui connaît la convention de nommage, et
 * `lib/routes/page-file.ts` s'en sert pour résoudre une route vers son fichier.
 */
export function localeRouteGroup(locale: ContentLocale): string {
  return `(${locale})`;
}
