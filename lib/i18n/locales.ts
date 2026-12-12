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
 * `product-truth` de la CI refusent déjà.
 *
 * ## LA CONDITION PORTE SUR LA LOCALE DE MARCHÉ, PAS SUR LA LANGUE
 *
 * Correction de ma première rédaction, qui disait « une langue n'entre ici que si le produit peut
 * tenir ce que la page dira **dans cette langue** ». C'est trop grossier, et le produit le montre.
 *
 * Le produit tient une table FERMÉE de locales de marché supportées. Deux propriétés comptent ici,
 * et elles sont dans le code produit, pas dans une intention : une entrée y est une **décision**,
 * jamais une capacité déduite d'un code ISO ; et **aucun repli géographique n'est autorisé** —
 * toute locale absente de la table est refusée explicitement, sans substitution par la région
 * voisine ni par la langue seule.
 *
 * Conséquence directe : « telle langue est ouverte » est une phrase sans objet. Ce qui est ouvert,
 * ce sont des locales de marché, une par une. Une entrée de `CONTENT_LOCALES` nomme bien une
 * LANGUE — c'est le bon axe pour `<html lang>` et pour le texte d'une page — mais **son admission
 * se décide sur les locales de marché de ses lecteurs**. Ajouter une langue sans nommer lesquelles
 * ferait promettre au site une mesure que le produit refuse, en silence, exactement là où le repli
 * géographique est interdit.
 *
 * La table du produit fait foi et se lit à la source au moment d'ajouter une locale. Elle n'est
 * pas recopiée ici : ce dépôt est PUBLIC, le dépôt produit ne l'est pas, et une copie dériverait.
 *
 * La condition s'applique aux pages qui **promettent une mesure**. Une page sans promesse liée à un
 * marché — des mentions légales, par exemple — ne dépasse pas le produit du seul fait d'exister
 * dans une langue de plus.
 *
 * Et la troisième condition du produit tient telle quelle : une personne identifiée doit pouvoir
 * relire la traduction et tenir sa terminologie dans le temps.
 *
 * **Le garde-fou n'est pas écrit** : il n'y a que deux locales, toutes deux adossées à un marché
 * supporté (`fr`→`fr-FR`, `en`→`en-US`), et une table de marchés recopiée ici dériverait en
 * silence de celle du produit. Il appartient au lot qui ouvrira une troisième locale, avec le
 * raccord P1 — c'est là que la table devra être lue, pas devinée.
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
 * `DEFAULT_INTERFACE_LOCALE` vaut `fr`. Elle n'est pas une préférence, elle décrit l'état réel du
 * corpus publié. Mesuré sur l'export statique :
 *
 *     16 pages déclarent `en` · 3 déclarent `fr` (`/`, `/legal`, `/legal/cgv`) · 28 au total
 *
 * **CORRECTION.** Cette ligne a d'abord annoncé « 25 des 28 pages sont anglaises ». C'était faux, et
 * la faute est instructive : les 28 fichiers exportés ne déclarent pas tous une langue. NEUF sont
 * des documents d'erreur de Next — les routes qui appellent `notFound()` à l'export, p. ex. les
 * hubs de sujet vides — identifiables par `id="__next_error__"`, `noindex`, et SANS attribut `lang`.
 * Je les avais comptés comme anglais. Vérifié sur une construction de `main` : ils y sont déjà sans
 * `lang`, à l'identique, donc ce chantier n'a rien régressé — mais le compte, lui, était inventé par
 * soustraction au lieu d'être lu. 16 + 3 + 9 = 28, et c'est la seule addition qui ferme.
 *
 * Le sens de la décision ne bouge pas : l'anglais domine le corpus publié de 16 à 3. Le produit, lui,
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
 * La locale de CONTENU que porte une étiquette BCP 47, ou `null`.
 *
 * `en-US` → `en`. `fr-CA` → `fr`. `es-ES` → `null`, parce que `es` n'est pas dans la table.
 *
 * ## Pourquoi ce n'est PAS le repli géographique que la doctrine interdit
 *
 * La table du produit refuse toute locale de MARCHÉ absente, « sans substitution par la région
 * voisine ni par la langue seule ». Cette fonction ne substitue rien : elle LIT l'axe langue d'une
 * étiquette qui porte une langue ET une région. `en-US` ne devient pas `en` par défaut de mieux ;
 * il déclare déjà la langue `en`. L'opération interdite serait l'inverse — tenir `es-MX` pour
 * mesurable parce que `es-ES` l'est, ou ouvrir `es` parce qu'un document le réclame.
 *
 * La porte reste donc fermée : une étiquette dont la langue n'est pas dans la table rend `null`,
 * et aucun appelant n'en tire une locale. Ajouter une langue reste une décision, pas une
 * conséquence d'un code reçu.
 *
 * Utile exactement là où une étiquette vient du DEHORS : un en-tête `Accept-Language`, ou le
 * document d'un paquet reçu. Les treize documents du site déclarent déjà une locale de la table ;
 * un seul paquet reçu déclarait `en-US`, et c'est ce qui a fait perdre son `og:locale` à sa page.
 */
export function contentLocaleDuTag(tag: unknown): ContentLocale | null {
  if (typeof tag !== "string") return null;
  const normalise = tag.trim().toLowerCase();
  if (normalise === "") return null;
  const langue = normalise.split("-")[0];
  return isContentLocale(langue) ? langue : null;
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
