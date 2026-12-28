import { FAQ_PAR_LOCALE } from "./faq-achat";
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
 * (mesuré le 13/12/2026 : 27 des 31 pages exportées n'ont aucune contrepartie). Pour elles, le
 * sélecteur ne rend RIEN : offrir un choix qui n'existe pas est un mensonge d'interface.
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
 * TROIS aujourd'hui, et c'est l'état réel du site, pas une limite de ce module. Les autres pages
 * existent dans une langue et une seule. Ajouter une entrée ici sans publier la page correspondante
 * ferait échouer `tests/locale-tree.test.tsx`, qui lit l'export.
 *
 * ## La seconde paire, déclarée le 13/12/2026
 *
 * `/tarifs` et `/pricing` sont le MÊME document en deux langues — mêmes montants, même structure,
 * la même donnée `lib/config/tarifs.ts` rendue par le même composant. Avant cette entrée, rien ne
 * le disait, et MESURÉ sur l'artefact verrou ouvert, les conséquences étaient trois :
 *
 *   /            2 alternates   fr + en
 *   /en          2 alternates   fr + en
 *   /tarifs      0 alternate    ← aucun hreflang, aucun canonical, aucun sélecteur
 *   /pricing     0 alternate    ← idem
 *
 * Donc : un moteur ne pouvait pas savoir que les deux pages sont des traductions l'une de l'autre,
 * et un lecteur arrivé sur l'une n'avait aucun chemin vers l'autre. Sur la surface COMMERCIALE du
 * site, c'est le cas où l'annotation sert le plus : deux pages de prix sans lien entre elles se
 * concurrencent au lieu de se compléter.
 *
 * Rien ici ne dépend du choix des domaines : la paire est déclarée en chemins, dans la forme que
 * l'accueil utilise déjà. Le jour où un marché reçoit un domaine propre, c'est la FORME des URL qui
 * changera — pas le fait que ces deux pages soient le même document.
 */
export const LOCALISED_DOCUMENTS: readonly LocalisedDocument[] = [
  { id: "homepage", urls: { fr: "/", en: "/en" } },
  { id: "pricing", urls: { fr: "/tarifs", en: "/pricing" } },
  // Troisième paire, 28/12/2026 (`ACQ10-10`) : la FAQ répond dans la langue du lecteur.
  { id: "faq", urls: { fr: FAQ_PAR_LOCALE.fr, en: FAQ_PAR_LOCALE.en } },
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
/**
 * L'ACCUEIL DE LA LOCALE COURANTE — dérivé de la paire déclarée, jamais écrit à la main.
 *
 * CE QUI N'ALLAIT PAS, mesuré le 25/12/2026 par une garde qui lit l'export : `SiteHeader` liait
 * `href="/"` EN DUR, quelle que soit la langue de la page.
 *
 *   /en, /faq, /insights, /authors/…, /404 — toutes anglaises — renvoyaient à l'accueil FRANÇAIS
 *
 * **Le contrôle le plus évident de la page éjectait un lecteur anglophone hors de sa vitrine.**
 * C'est `ACQ10-12`, « aucun parcours commercial anglais continu » — pas là où on le cherchait, et
 * pas une 404 : une discontinuité au logo, sur toutes les pages anglaises à la fois.
 *
 * Le couple `{ fr: "/", en: "/en" }` est déclaré une seule fois, juste au-dessus, et porte déjà
 * exactement cette information. Il suffisait de la lire.
 */
export function accueilDeLaLocale(locale: ContentLocale): string {
  const accueil = LOCALISED_DOCUMENTS.find((d) => d.id === "homepage");
  if (accueil === undefined) {
    throw new Error("la paire d'accueil n'est plus déclarée : l'en-tête ne sait plus où renvoyer");
  }
  const url = accueil.urls[locale];
  if (url === undefined) {
    // Une locale sans accueil déclaré : rendre « / » par défaut recréerait exactement le défaut
    // qu'on corrige, en silence et pour la langue suivante.
    throw new Error(`aucun accueil déclaré pour la locale « ${locale} »`);
  }
  return url;
}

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
