/**
 * Locales du site — SOURCE UNIQUE.
 *
 * Une locale est une VALEUR, jamais un littéral recopié. Avant ce module, la langue du site
 * n'existait qu'à un seul endroit : `lang="en"` codé en dur dans `app/layout.tsx`, appliqué à
 * TOUTES les pages — y compris les trois pages françaises (`/`, `/legal`, `/legal/cgv`).
 *
 * LANGUE ≠ PAYS. Ce module ne décrit QUE la langue du contenu d'une page. La devise, les mentions
 * légales applicables et le marché sont un autre axe, qui ne se déduit pas d'ici (un francophone
 * peut être en Belgique, en Suisse ou au Canada).
 *
 * Ce module ne NÉGOCIE rien : il ne lit ni en-tête, ni cookie, ni position. Il nomme les locales
 * que le site publie. La négociation (`Accept-Language`) est un lot distinct, parce qu'elle
 * dépend du mode de déploiement (`output: "export"` dans `next.config.mjs` retire le runtime
 * serveur, donc tout middleware).
 */

/** Locales publiées, par ordre de déclaration. `as const` : la liste EST le type. */
export const LOCALES = ["fr", "en"] as const;

export type Locale = (typeof LOCALES)[number];

/**
 * Locale de repli. `en` et non `fr` : au SHA 6c3add64, mesuré sur l'export statique, 25 des 28
 * pages exportées sont anglaises. Le repli décrit l'état réel du corpus, pas une préférence.
 */
export const DEFAULT_LOCALE: Locale = "en";

export function isLocale(value: string): value is Locale {
  return (LOCALES as readonly string[]).includes(value);
}

/**
 * Nom du groupe de routes App Router qui porte la racine documentaire d'une locale.
 *
 * Un groupe de routes `(x)` n'apparaît PAS dans l'URL : `app/(fr)/legal/page.tsx` sert
 * toujours `/legal`. C'est ce qui permet à chaque page d'avoir son propre `<html lang>` sans
 * changer une seule URL publique — et donc sans décision SEO.
 *
 * Dérivé, jamais écrit en dur : c'est le seul endroit qui connaît la convention de nommage, et
 * `lib/routes/page-file.ts` s'en sert pour résoudre une route vers son fichier.
 */
export function localeRouteGroup(locale: Locale): string {
  return `(${locale})`;
}
