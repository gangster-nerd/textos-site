/**
 * Stub de `geist/font/sans` et `geist/font/mono` pour les tests UNIQUEMENT (aliasé dans
 * `vitest.config.mts`).
 *
 * POURQUOI : `geist/font/*` passe par `next/font/local`, qui n'est résolvable que par le
 * compilateur Next. Hors build, l'import échoue au chargement du module
 * (« Directory import … next/font/local is not supported resolving ES modules »), ce qui rendrait
 * tout layout racine INTESTABLE au rendu — et renverrait les garde-fous de locale vers la seule
 * chose encore lisible : une chaîne dans un fichier source. C'est exactement le défaut qu'on
 * remplace.
 *
 * CE QUE LE STUB NE CHANGE PAS : il ne fournit qu'un nom de variable CSS. L'attribut `lang` de
 * `<html>`, le lien d'évitement et tout le texte du layout sont rendus par le vrai code. Le stub
 * ne peut donc pas faire passer un test de locale qui échouerait en production.
 *
 * La police réelle reste vérifiée là où elle existe réellement : dans l'export statique
 * (`out/_next/static/css/*`), pas ici.
 */
export const GeistSans = { variable: "--font-geist-sans-stub", className: "geist-sans-stub" };
export const GeistMono = { variable: "--font-geist-mono-stub", className: "geist-mono-stub" };
