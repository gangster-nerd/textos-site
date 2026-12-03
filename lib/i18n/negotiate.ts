import { alternatesFor } from "./alternates";
import { CONTENT_LOCALES, contentLocaleDuTag, type ContentLocale } from "./locales";

/**
 * NÉGOCIATION DE LANGUE — fonction pure, côté client.
 *
 * ## Repris, non réinventé
 *
 * Source : `textos-v0:src/lib/i18n/request-locale.ts`, `negotiateFromAcceptLanguage`, tronc
 * `cert/textos-v1-e2e-20261023` @ `b4508864`, lu le 03/12/2026. Même sémantique sur les trois
 * points où l'on se trompe :
 *
 *   1. on compare la SOUS-ÉTIQUETTE de langue (`fr`, `en`), jamais la région — servir l'anglais à
 *      un navigateur `en-GB` est juste, et refuser parce que la région diffère serait absurde ;
 *   2. `*` dit « n'importe laquelle » : ce n'est PAS une préférence, donc il rend `null` et laisse
 *      l'échelon suivant décider ;
 *   3. `null` quand l'entrée est absente, illisible, ou n'annonce aucune langue connue — jamais un
 *      repli déguisé en verdict.
 *
 * ## Une divergence, assumée et nommée
 *
 * Le produit lit l'en-tête `Accept-Language` brut et trie par `q=`. Ce site est en
 * `output: "export"` : il n'a AUCUN runtime serveur, donc aucun accès à cet en-tête. La seule
 * source équivalente est `navigator.languages`, que le navigateur livre **déjà ordonnée** par
 * préférence décroissante et sans facteurs de qualité. Cette fonction prend donc une liste
 * ordonnée, et l'ordre EST la préférence. Le tri par `q=` du produit n'est pas réimplémenté ici :
 * il n'aurait aucune entrée à trier, et un mécanisme sans consommateur est du poids.
 *
 * Le jour où ce site acquiert un runtime (middleware, ou redirection d'hébergeur sur en-tête), la
 * fonction du produit se branche telle quelle au-dessus de celle-ci : elle produit une
 * `InterfaceLocale`, celle-ci consomme une liste. Les deux axes restent distincts.
 *
 * ## Ce que cette fonction ne décide pas
 *
 * Elle dit quelle langue publiée le visiteur préfère. Elle ne décide ni d'afficher quoi que ce
 * soit, ni de rediriger. La décision d'affichage appartient au composant, et la redirection
 * automatique est écartée par l'état de l'art — voir `components/site/LanguageSuggestion.tsx`.
 */
export function negotiateContentLocale(
  declared: readonly string[] | null | undefined,
): ContentLocale | null {
  if (!Array.isArray(declared)) return null;
  for (const raw of declared) {
    if (typeof raw !== "string") continue;
    const tag = raw.trim().toLowerCase();
    if (tag === "") continue;
    // `*` n'est pas une préférence : on ne lui fait pas dire une langue.
    if (tag === "*") return null;
    // La RÉGION n'est pas la langue, et cette lecture est la même que celle d'un document reçu :
    // une seule règle nommée, dans `locales.ts`, qui dit aussi pourquoi ce n'est pas un repli.
    const language = contentLocaleDuTag(tag);
    if (language !== null) return language;
  }
  return null;
}

/** Les locales que ce site publie, pour les tests et les gardes. Ne dérive rien. */
export const NEGOTIABLE_LOCALES: readonly ContentLocale[] = CONTENT_LOCALES;

/**
 * LA DÉCISION d'afficher une suggestion, et laquelle — fonction pure, hors de tout composant.
 *
 * ## Pourquoi elle est sortie du composant
 *
 * Elle y vivait, et une mutation l'a prise en défaut : retirer le test « la langue préférée est
 * déjà celle de la page » ne faisait rougir AUCUN des six cas de l'attestation navigateur. La
 * raison n'est pas un trou de l'attestation, c'est une REDONDANCE : `alternatesFor` ne renvoie
 * jamais la locale courante, donc sur un montage correct le second test suffit.
 *
 * Mais le premier test n'est pas inutile : il protège du montage ERRONÉ. Monter
 * `<LanguageSuggestion locale="en" currentUrl="/" />` — une page française se déclarant anglaise —
 * ferait trouver une contrepartie `en` et proposerait `/en` à un anglophone qui lit déjà « de
 * l'anglais ». Aucun des six cas ne l'exerce, parce que tous les montages du site sont justes.
 *
 * Une décision qu'on ne peut mesurer que par ses effets dans un navigateur n'est mesurable que
 * pour les cas qu'on a pensé à monter. Sortie ici, elle s'éprouve au cas par cas, montage fautif
 * compris.
 */
export function suggestionFor(input: {
  pageLocale: ContentLocale;
  currentUrl: string;
  declared: readonly string[] | null | undefined;
}): { readonly locale: ContentLocale; readonly url: string } | null {
  const preferred = negotiateContentLocale(input.declared);
  if (preferred === null) return null;
  // La page est déjà dans la langue préférée : il n'y a rien à proposer. Ce test porte sur le
  // montage, pas sur la table — voir l'en-tête.
  if (preferred === input.pageLocale) return null;
  const target = alternatesFor(input.currentUrl).find((a) => a.locale === preferred);
  // Aucune contrepartie dans la langue préférée : une suggestion vers une page inexistante est
  // pire que pas de suggestion.
  return target === undefined ? null : { locale: target.locale, url: target.url };
}
