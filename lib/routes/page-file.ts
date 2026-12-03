import { existsSync } from "node:fs";
import path from "node:path";

import { CONTENT_LOCALES, localeRouteGroup, type ContentLocale } from "@/lib/i18n/locales";

/**
 * Résolution ROUTE → FICHIER, en un seul endroit.
 *
 * Depuis que chaque locale a sa propre racine documentaire (`app/(fr)/`, `app/(en)/`), le chemin
 * du fichier d'une route n'est plus `app/<segments>/page.tsx`. Six endroits du dépôt
 * reconstruisaient ce chemin à la main (`delivery-context`, `attribution-manifest`, et quatre
 * fichiers de tests) : six copies d'une convention, dont chacune pouvait dériver seule et sans
 * bruit — un `routeExists()` qui répond `false` ferait taire un CTA sans qu'aucun test ne rougisse.
 *
 * Ce module est la seule chose qui connaît la convention. Il CHERCHE la route dans chaque groupe
 * de locale, puis à la racine de `app/` (les fichiers hors page, et toute route qui ne serait pas
 * portée par une locale).
 */

/** Racines candidates d'une route, par ordre de recherche. */
function searchRoots(root: string): string[] {
  return [
    ...CONTENT_LOCALES.map((locale) => path.join(root, "app", localeRouteGroup(locale))),
    path.join(root, "app"),
  ];
}

/**
 * Chemin ABSOLU du fichier de route, ou `null` s'il n'existe dans aucun groupe.
 * `segments` sont les segments d'URL (sans slash), p. ex. `["legal", "cgv"]`.
 */
export function resolvePageFile(
  root: string,
  segments: readonly string[],
  file = "page.tsx",
): string | null {
  for (const base of searchRoots(root)) {
    const candidate = path.join(base, ...segments, file);
    if (existsSync(candidate)) return candidate;
  }
  return null;
}

/** La route a-t-elle un fichier de page réel, dans l'un des groupes de locale ? */
export function pageFileExists(root: string, segments: readonly string[]): boolean {
  return resolvePageFile(root, segments) !== null;
}

/** Idem, pour une route dynamique dont le dernier segment est le slug. */
export function dynamicPageFileExists(root: string, collection: string): boolean {
  return resolvePageFile(root, [collection, "[slug]"]) !== null;
}

/**
 * Locale PORTEUSE d'une route : le groupe dans lequel son fichier vit réellement.
 *
 * C'est l'inverse de `resolvePageFile` et c'est ce qui permet de vérifier l'export SANS table
 * écrite à la main. Une table serait une seconde vérité : elle pourrait rester juste pendant
 * qu'une page change de groupe, et le contrôle passerait en ayant cessé de regarder la réalité.
 *
 * Essaie la route exacte, puis sa variante dynamique (dernier segment = slug).
 * Renvoie `null` pour une route qui n'est portée par aucun groupe de locale (p. ex. un fichier
 * resté à la racine de `app/`).
 */
export function routeLocale(root: string, segments: readonly string[]): ContentLocale | null {
  for (const locale of CONTENT_LOCALES) {
    const base = path.join(root, "app", localeRouteGroup(locale));
    const exact = path.join(base, ...segments, "page.tsx");
    const dynamic =
      segments.length > 0
        ? path.join(base, ...segments.slice(0, -1), "[slug]", "page.tsx")
        : null;
    if (existsSync(exact)) return locale;
    if (dynamic !== null && existsSync(dynamic)) return locale;
  }
  return null;
}
