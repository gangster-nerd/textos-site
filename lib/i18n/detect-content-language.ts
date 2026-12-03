import { CONTENT_LOCALES, type ContentLocale } from "./locales";

/**
 * RECONNAÎTRE LA LANGUE D'UN TEXTE RENDU — pour vérifier qu'une page dit bien la langue qu'elle
 * déclare.
 *
 * ## Le trou que ce module ferme, et comment je l'ai trouvé
 *
 * `tests/html-lang.test.tsx` (lot D1) vérifie que `<html lang>` vaut la locale du GROUPE DE ROUTES
 * qui porte la page. C'est vrai, et c'est presque tautologique : le groupe décide du layout, le
 * layout décide du `lang`. Rien n'y vérifiait que le TEXTE de la page est dans cette langue — une
 * page anglaise rangée par erreur sous `app/(fr)/` aurait déclaré `fr`, et les 19 tests seraient
 * restés verts.
 *
 * La classe de défaut est nommée dans `textos-v0`,
 * `docs/missions/CONSTAT-DETECTION-LANGUE-ESPAGNOL-20261202.md` (tronc
 * `cert/textos-v1-e2e-20261023` @ `b450886`) : « Un banc dont les fixtures sont tirées de l'objet
 * testé prouve la cohérence de cet objet avec lui-même, jamais sa justesse. » Le banc espagnol du
 * produit était vert pendant que sa détection se trompait six fois sur six, parce que sa phrase
 * d'essai avait été écrite à partir de la liste qu'elle testait. Les fixtures de ce module sont
 * donc du texte RÉELLEMENT EXPORTÉ, jamais une phrase composée depuis ces listes.
 *
 * ## Les listes sont COPIÉES du produit, avec leur provenance
 *
 * Source : `textos-v0`, tronc `cert/textos-v1-e2e-20261023` @ `b450886`,
 * `src/server/textos/content-language/stopwords.ts` (`STOPWORDS.fr` et `STOPWORDS.en`).
 * Copiées plutôt que réécrites : inventer une liste de mots-outils serait exactement la
 * réimplémentation que la règle de réutilisation interdit. Seules `fr` et `en` sont reprises.
 *
 * **CONDITION DE VALIDITÉ, à reporter avec tout usage de ce module.** Ces deux listes sont mesurées
 * justes pour le couple `fr`/`en` sur de la prose réelle — français 12 sur 12, anglais 2 sur 2
 * (relevés du constat ci-dessus). Elles ne valent PAS pour l'espagnol : la liste `fr` contient
 * `la un que son entre le les ne`, que l'espagnol emploie aussi, et une phrase espagnole correcte
 * en sort donc `fr`. **Si une troisième locale entre dans `CONTENT_LOCALES`, ce module est à
 * reprendre à la source nommée ci-dessus, pas à étendre ici** — le constat établit qu'aucun ajout
 * de mots ne suffit et que c'est le mécanisme de départage qu'il faut changer.
 *
 * La liste `es` du produit n'est délibérément PAS copiée : elle est construite pour l'exclusivité
 * et non pour la fréquence, et la copier donnerait l'illusion d'un support espagnol.
 */

/**
 * Mots-outils exclusifs à chaque langue. Copie de `STOPWORDS.fr` / `STOPWORDS.en` du produit
 * (provenance en en-tête). Les formes ambiguës entre français et anglais y sont déjà absentes.
 */
const STOPWORDS: Readonly<Record<ContentLocale, ReadonlySet<string>>> = {
  fr: new Set([
    "le", "la", "les", "des", "du", "un", "une", "et", "est", "pour", "dans", "que", "qui", "vous", "votre",
    "vos", "sur", "avec", "pas", "plus", "ce", "cette", "ces", "il", "elle", "au", "aux", "ne", "sont",
    "peut", "par", "son", "sa", "ses", "leur", "mais", "ou", "comme", "tout", "aussi", "très", "quel",
    "quelle", "quels", "quelles", "chaque", "sans", "entre", "avant", "après", "selon", "nous", "être",
  ]),
  en: new Set([
    "the", "and", "is", "are", "to", "of", "in", "for", "with", "you", "your", "this", "that", "it", "be",
    "will", "can", "by", "or", "not", "when", "every", "what", "which", "how", "have", "has", "from", "at",
    "more", "than", "they", "their", "should", "before", "after", "each", "without", "between", "we", "do",
  ]),
};

/**
 * REPLI DES ACCENTS, des DEUX côtés — le texte ET la liste.
 *
 * Reprise d'un correctif mesuré sur une autre branche de ce dépôt,
 * `site/langue-racine-et-registre-20261201` @ `cf0618da` (`lib/i18n/copy-guards.ts`), elle-même
 * orientée par une mesure de la lane espagnole de `textos-v0`. Le défaut : **une lettre accentuée
 * a deux formes Unicode**, `é` précomposé (U+00E9) et `e` + accent combinant (U+0065 U+0301).
 * Elles diffèrent en octets. Un texte collé depuis une source en forme décomposée ne correspond
 * donc à aucune entrée accentuée de la liste, en silence.
 *
 * MESURÉ SUR CE DÉTECTEUR, pas supposé — avant le repli, sur une phrase française réelle :
 *   précomposé → fr, 11 marqueurs
 *   décomposé  → fr,  9 marqueurs     ← `très`, `précises`, `après`, `méthode` perdus
 *
 * La marge tenait sur cette phrase ; elle ne tiendrait pas sur un texte court. Et la portée est
 * connue : la liste `fr` compte 3 entrées accentuées sur 53 (`après`, `très`, `être`), la liste
 * `en` zéro — ce qui recoupe exactement le relevé de la lane espagnole (fr 3/53, en 0/41).
 *
 * Le repli ÉLARGIT les correspondances, donc peut produire des faux positifs. Ici le risque est
 * nul dans le sens qui compte : aucune des trois entrées repliées (`apres`, `tres`, `etre`) n'est
 * un mot anglais, donc le repli ne peut pas faire marquer l'anglais sur du français ni l'inverse.
 */
const fold = (value: string) => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "");

/** Les listes, repliées une fois au chargement. Le texte est replié à chaque appel. */
const FOLDED_STOPWORDS: Readonly<Record<ContentLocale, ReadonlySet<string>>> = Object.fromEntries(
  CONTENT_LOCALES.map((locale) => [locale, new Set([...STOPWORDS[locale]].map(fold))] as const),
) as unknown as Record<ContentLocale, ReadonlySet<string>>;

/**
 * Nombre minimal de marqueurs, et facteur de marge sur la langue suivante.
 *
 * Reprend la règle du produit — « au moins 2 mots-outils, et le double de la langue suivante » —
 * parce qu'elle est saine : le constat l'écrit explicitement (« La règle de `detectLanguage` est
 * […] Elle est saine. Le défaut est dans l'attribution des mots »). Nommées plutôt que glissées
 * dans le code : une marge est un réglage, et un réglage se discute.
 */
const MIN_MARKERS = 2;
const MARGIN_FACTOR = 2;

export interface LanguageVerdict {
  /** La locale reconnue, ou `null` quand le texte ne tranche pas. */
  readonly locale: ContentLocale | null;
  /** Marqueurs comptés par locale — ce qui permet de LIRE un verdict au lieu de le croire. */
  readonly markers: Readonly<Record<ContentLocale, number>>;
}

/**
 * La langue d'un texte, et le compte qui l'explique.
 *
 * `locale: null` n'est PAS un échec déguisé en succès : c'est « ce texte ne tranche pas ». Un
 * appelant doit le traiter comme une absence de verdict, jamais comme un accord. Le constat du
 * produit montre précisément le coût de l'inverse : un `unknown` y exemptait en silence un
 * contrôle bloquant.
 */
export function detectContentLanguage(text: string): LanguageVerdict {
  const words = fold(text.toLowerCase()).match(/[\p{L}'’-]+/gu) ?? [];
  const markers = Object.fromEntries(
    CONTENT_LOCALES.map((locale) => [
      locale,
      words.filter((word) => FOLDED_STOPWORDS[locale].has(word)).length,
    ]),
  ) as Record<ContentLocale, number>;

  const ranked = [...CONTENT_LOCALES].sort((a, b) => markers[b] - markers[a]);
  const [first, ...rest] = ranked;
  const runnerUp = rest.reduce((max, locale) => Math.max(max, markers[locale]), 0);

  const decisive = markers[first] >= MIN_MARKERS && markers[first] >= runnerUp * MARGIN_FACTOR;
  return { locale: decisive ? first : null, markers };
}
