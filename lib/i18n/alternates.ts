import { CONTENT_LOCALES, type ContentLocale } from "./locales";

/**
 * L'ARBORESCENCE DE LOCALES — une seule déclaration de « quelle page est la traduction de quelle
 * page ».
 *
 * ## Pourquoi une déclaration, et pas une dérivation
 *
 * `lib/routes/page-file.ts` sait dans quel groupe de locale vit un fichier. Il ne sait PAS, et ne
 * peut pas savoir, que `/` et `/en` sont deux versions du même document : rien dans l'arborescence
 * de fichiers ne l'exprime. Le lien entre deux traductions est une information de contenu. Elle se
 * déclare.
 *
 * ## Ce que cette déclaration remplace
 *
 * Au SHA `53f0d46`, le couple `{ fr: "/", en: "/en" }` était écrit DEUX FOIS — `app/(fr)/page.tsx`
 * et `app/(en)/en/page.tsx`, lignes 46 des deux — sans rien qui vérifie qu'elles s'accordent. Deux
 * vérités sur la même chose : l'une pouvait changer seule, et `hreflang` aurait annoncé aux moteurs
 * une paire de traductions que l'autre page ne confirmait pas. Les deux pages dérivent désormais
 * d'ici.
 *
 * ## Ce que cette table n'est PAS
 *
 * Elle ne dit pas qu'une page POURRAIT être traduite : elle dit quelles traductions EXISTENT. Une
 * entrée pour une URL qui ne répond pas ferait proposer au visiteur un lien mort, et annoncerait
 * aux moteurs une traduction absente. `tests/locale-tree.test.tsx` vérifie chaque URL contre
 * l'export réel.
 *
 * Elle ne décrit pas non plus les pages à une seule langue — elles sont la majorité du site
 * (mesuré : 26 des 28 pages exportées n'ont aucune contrepartie). Pour elles, le sélecteur ne rend
 * RIEN : offrir un choix qui n'existe pas est un mensonge d'interface.
 */

/** Un document publié, et l'URL sous laquelle chacune de ses langues est servie. */
export interface LocalisedDocument {
  /** Identité logique du document, stable à travers ses traductions. */
  readonly id: string;
  /** Locale → URL servie. Une locale absente = cette traduction n'existe pas. */
  readonly urls: Readonly<Partial<Record<ContentLocale, string>>>;
}

/**
 * Les documents qui existent en plusieurs langues.
 *
 * UN SEUL aujourd'hui, et c'est l'état réel du site, pas une limite de ce module : la page
 * d'accueil est le seul document dont deux versions linguistiques sont publiées. Les autres pages
 * existent dans une langue et une seule. Ajouter une entrée ici sans publier la page correspondante
 * ferait échouer `tests/locale-tree.test.tsx`, qui lit l'export.
 */
export const LOCALISED_DOCUMENTS: readonly LocalisedDocument[] = [
  { id: "homepage", urls: { fr: "/", en: "/en" } },
];

/**
 * CE MODULE NE CONNAÎT QUE LES PAGES ÉCRITES À LA MAIN.
 *
 * Les documents de `content/` portent leur relation de traduction sur eux-mêmes
 * (`translationFamilyId`), et `lib/i18n/content-families.ts` en dérive les familles et leurs URL.
 * Rien n'est recopié ici : une URL de corpus écrite à la main dériverait au premier renommage de
 * slug, et le sélecteur proposerait un lien mort.
 *
 * La CONSOMMATION de ces familles — sélecteur sur une page de contenu, `hreflang`, `sitemap` par
 * locale — est le lot suivant. J'ai d'abord écrit ici un point d'injection avec un état mutable de
 * module ; je l'ai retiré : personne ne l'appelait, et un état global mutable dans un build
 * statique est dépendant de l'ordre d'import. Le raccord se fera en passant les familles en
 * paramètre, quand il y aura une famille à passer. **Il n'y en a aucune aujourd'hui** — mesuré :
 * 17 documents, tous `en`, aucun `translationFamilyId`.
 */

/** Toutes les paires (locale, URL) de la table, à plat. */
function entries(): ReadonlyArray<{ id: string; locale: ContentLocale; url: string }> {
  return LOCALISED_DOCUMENTS.flatMap((doc) =>
    CONTENT_LOCALES.flatMap((locale) => {
      const url = doc.urls[locale];
      return url === undefined ? [] : [{ id: doc.id, locale, url }];
    }),
  );
}

/**
 * Défauts STRUCTURELS de la table, en clair. Une table qui se contredit ferait proposer au visiteur
 * un choix faux ; mieux vaut un message qui nomme l'incohérence qu'un comportement qui la masque.
 *
 * Exporté plutôt que lancé à l'import : c'est un test qui doit rougir, pas un build qui doit
 * mourir à la première faute de frappe.
 */
export function localeTreeViolations(): readonly string[] {
  const problems: string[] = [];
  const seenUrls = new Map<string, string>();
  const seenIds = new Set<string>();

  for (const doc of LOCALISED_DOCUMENTS) {
    if (seenIds.has(doc.id)) problems.push(`identité dupliquée : ${doc.id}`);
    seenIds.add(doc.id);

    const declared = CONTENT_LOCALES.filter((l) => doc.urls[l] !== undefined);
    // Un document à une seule langue n'a pas de contrepartie : il n'a rien à faire dans une table
    // d'alternatives, et y figurer ferait rendre un sélecteur à une seule entrée.
    if (declared.length < 2) {
      problems.push(`${doc.id} : ${declared.length} langue(s) déclarée(s), il en faut au moins 2`);
    }
  }

  for (const { id, locale, url } of entries()) {
    if (!url.startsWith("/")) problems.push(`${id}/${locale} : URL non absolue « ${url} »`);
    const previous = seenUrls.get(url);
    if (previous !== undefined) {
      problems.push(`URL ${url} déclarée deux fois (${previous} et ${id}/${locale})`);
    }
    seenUrls.set(url, `${id}/${locale}`);
  }
  return problems;
}

/** La locale DÉCLARÉE d'une URL de la table, ou `null` si l'URL n'y figure pas. */
export function declaredLocaleOf(url: string): ContentLocale | null {
  return entries().find((e) => e.url === url)?.locale ?? null;
}

/**
 * Les AUTRES langues dans lesquelles la page servie à `url` existe, avec leur URL.
 * Vide pour une page sans contrepartie — c'est le cas de la plupart des pages du site.
 */
export function alternatesFor(url: string): ReadonlyArray<{ locale: ContentLocale; url: string }> {
  const current = entries().find((e) => e.url === url);
  if (current === undefined) return [];
  return entries()
    .filter((e) => e.id === current.id && e.locale !== current.locale)
    .map(({ locale, url: alternateUrl }) => ({ locale, url: alternateUrl }));
}

/**
 * La table `languages` de `metadata.alternates` pour une URL — toutes les langues du document,
 * la courante comprise, comme `hreflang` l'exige.
 *
 * `undefined` hors de la table : une page sans traduction ne déclare aucune alternative plutôt
 * qu'une table d'un seul élément, qui n'apprendrait rien à un moteur.
 */
export function alternateLanguagesFor(
  url: string,
): Readonly<Record<string, string>> | undefined {
  const current = entries().find((e) => e.url === url);
  if (current === undefined) return undefined;
  const languages = Object.fromEntries(
    entries().filter((e) => e.id === current.id).map((e) => [e.locale, e.url]),
  );
  return Object.keys(languages).length > 1 ? languages : undefined;
}
