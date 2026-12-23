// LA COPIE DES PAGES DE TARIFS, PAR LANGUE — réutilisée, pas inventée.
//
// Décision du 13/12/2026 : les montants et les noms d'offres sont mécaniques, la PHRASE ne l'est
// pas. Aucune phrase n'est écrite ici qui ne soit déjà servie publiquement ailleurs sur ce site,
// parce qu'une page de tarifs est une surface commerciale et qu'une phrase neuve y est une
// affirmation neuve — soumise au manifeste produit, et à l'arbitrage de Marc, pas au mien.
//
// Ce qui est réutilisé, verbatim :
//   FR — `app/(fr)/page.tsx` : « TextOS est en développement actif. »
//   EN — `lib/conversion/measurement-request-copy.ts` : « Scope and delivery are handled manually
//        while TextOS is in active development. »
//
// CE QUI MANQUE, ET POURQUOI IL N'Y A PAS DE TEXTE DE REMPLACEMENT.
//
// La phrase anglaise dit DEUX choses : le produit est en développement, ET le périmètre est traité
// manuellement. La française ne dit que la première. Le français n'a donc pas, aujourd'hui,
// d'équivalent servi de « comment cela se passe concrètement ».
//
// `commentProceder` est donc `null` dans LES DEUX langues, et le paragraphe n'est jamais rendu :
// chaque langue affiche la phrase qu'elle sert déjà, entière, et rien de plus. Le champ reste —
// c'est l'endroit unique et nommé où la phrase de Marc entrera, par langue, quand il la donnera.
//
// Un texte de remplacement visible — « à compléter », « TODO » — serait servi à un client, ce qui
// est exactement la faute trouvée le 12/12 sur le hub de sujet : un écran écrit pour l'aperçu qui
// atteint le servi sans avoir été relu. Une phrase manquante est honnête ; un marqueur de travail
// sur une page publique ne l'est pas.
//
// CE QUI MANQUAIT EN FRANÇAIS — l'équivalent de « scope and delivery are handled manually » — a
// été rendu le 19/12/2026 et figure maintenant dans `etatDuProduit` de `TARIFS_FR`. Le français
// porte donc les mêmes deux faits que l'anglais, dans une phrase chacun.
//
// `commentProceder` reste `null` dans les deux langues : il n'y a rien de plus à dire tant
// qu'aucun parcours n'aboutit. Le champ demeure l'endroit unique et nommé si cela change.
//
// `tests/tarifs-une-seule-source.test.ts` vérifie que ces phrases existent bien, verbatim, à leur
// source — pour qu'une reformulation ailleurs ne laisse pas une copie orpheline ici.

import type { ContentLocale } from "@/lib/i18n/locales";

export interface TarifsCopy {
  readonly titre: string;
  readonly description: string;
  /** L'état du produit, repris d'une surface déjà servie dans cette langue. */
  readonly etatDuProduit: string;
  /** Comment procéder. `null` quand aucune phrase servie n'existe dans cette langue. */
  readonly commentProceder: string | null;
  readonly enTeteOffre: string;
  readonly enTeteMensuel: string;
  readonly enTeteAnnuel: string;
  readonly gratuit: string;
  readonly parMois: string;
  readonly parAn: string;
  readonly sansObjet: string;
  readonly titreRecharges: string;
  readonly titreOptions: string;
  readonly enTeteContenu: string;
  readonly enTetePrix: string;
  readonly enTeteValidite: string;
  readonly reserveA: string;
  readonly horsTaxes: string;
  readonly lienAnnexe: string;
  /**
   * LE COMPARATIF DES QUATRE OFFRES — `null` dans une langue qui ne peut pas le servir.
   *
   * Ce n'est pas un titre manquant : c'est la DÉCLARATION qu'aucune des trois lignes de ce
   * tableau n'a de source dans cette langue. Leurs valeurs sont la prose française de l'annexe
   * — « 150 unités », « une photo tous les 15 jours » — et l'annexe qui engage n'existe qu'en
   * français. Même pattern que `commentProceder`, et même raison : plutôt rien qu'un texte de
   * remplacement servi à un client.
   */
  readonly titreComparatif: string | null;
  readonly enTeteCompteur: string | null;
}

export const TARIFS_FR: TarifsCopy = {
  titre: "Tarifs",
  description: "Les offres et les tarifs du service TextOS, hors taxes.",
  // LA PHRASE FRANÇAISE, arbitrage du 19/12/2026 — forme A sur deux proposées.
  //
  // Elle porte les DEUX faits que porte la phrase anglaise servie sur `/request-measurement` :
  // le traitement manuel, et l'état du produit. La forme écartée — « Le périmètre et la livraison
  // sont traités manuellement. » en second paragraphe — disait le manuel SANS sa raison, ce qui se
  // lit comme un mode de fonctionnement permanent plutôt que comme un état présent. Une traduction
  // qui perd la condition de sa phrase source dit moins, elle ne dit pas autrement.
  //
  // Ce qu'elle ne dit pas : aucune date, aucune promesse d'automatisation, aucune promesse de
  // disponibilité. « Pendant que » décrit le présent sans annoncer sa fin, comme le `while` anglais.
  //
  // Mesuré avant l'arbitrage, les deux formes posées tour à tour et construites : les deux passent
  // `verify:product-manifest` (17 provenances, EC=0), donc le choix était éditorial et non
  // technique. La forme A laisse les deux pages à trois paragraphes chacune ; la forme B donnait au
  // français un paragraphe de plus qu'à l'anglais.
  etatDuProduit:
    "Le périmètre et la livraison sont traités manuellement pendant que TextOS est en développement actif.",
  commentProceder: null,
  enTeteOffre: "Offre",
  enTeteMensuel: "Par mois",
  enTeteAnnuel: "Par an",
  gratuit: "gratuit",
  parMois: "par mois",
  parAn: "par an",
  sansObjet: "—",
  titreRecharges: "Recharges prépayées",
  titreOptions: "Options",
  enTeteContenu: "Contenu",
  enTetePrix: "Prix",
  enTeteValidite: "Validité",
  reserveA: "Réservé à",
  horsTaxes: "Tous les montants sont en euros, hors taxes.",
  lienAnnexe: "Le détail contractuel de chaque offre figure dans l’annexe « Offres et tarifs ».",
  titreComparatif: "Les quatre offres, ligne à ligne",
  enTeteCompteur: "Compteur",
};

export const TARIFS_EN: TarifsCopy = {
  titre: "Pricing",
  description: "TextOS plans and prices, excluding tax.",
  // La phrase anglaise servie dit DEUX choses — le développement actif ET le traitement manuel —
  // là où la française n'en dit qu'une. La garder entière ici et répéter « in active development »
  // dans un second paragraphe produisait la redondance mesurée sur l'artefact construit le
  // 13/12/2026 : « TextOS is in active development. Scope and delivery are handled manually while
  // TextOS is in active development. » Une phrase servie se reprend entière ou pas du tout ; la
  // tronquer pour éviter la répétition reviendrait à réécrire une affirmation publique.
  etatDuProduit:
    "Scope and delivery are handled manually while TextOS is in active development.",
  commentProceder: null,
  enTeteOffre: "Plan",
  enTeteMensuel: "Per month",
  enTeteAnnuel: "Per year",
  gratuit: "free",
  parMois: "per month",
  parAn: "per year",
  sansObjet: "—",
  titreRecharges: "Prepaid top-ups",
  titreOptions: "Options",
  enTeteContenu: "Contents",
  enTetePrix: "Price",
  enTeteValidite: "Validity",
  reserveA: "Available for",
  horsTaxes: "All amounts are in euros, excluding tax.",
  lienAnnexe:
    "The contractual detail of each plan is set out in the “Offres et tarifs” annexe (in French).",
  // `null` : voir `titreComparatif` à l'interface. Les trois lignes de ce tableau sont la prose
  // française de l'annexe, et aucune n'a d'équivalent anglais dans ce dépôt.
  titreComparatif: null,
  enTeteCompteur: null,
};

// L'ENTRÉE « TARIFS » PAR LOCALE — une seule déclaration, DEUX consommateurs.
//
// Elle vivait en privé dans `components/site/SiteFooter.tsx`. L'en-tête en a besoin depuis le
// 20/12 (décision de Marc : accès aux tarifs sans URL donnée à la main), et recopier le couple
// { route, libellé } dans un second composant est exactement la faute que `LOCALISED_DOCUMENTS`
// a corrigée pour `hreflang` : deux copies qu'aucun test ne compare.
//
// LE LIBELLÉ N'EST PAS ÉCRIT ICI. Il vient du titre que la page se donne (`TARIFS_FR.titre` /
// `TARIFS_EN.titre`), donc renommer la page renomme les deux liens et aucun ne peut mentir sur
// sa destination.
//
// ET C'EST LA SEULE DESTINATION BILINGUE DE L'EN-TÊTE. Les autres items pointent des pages
// anglaises et portent `lang="en"` hors document anglais ; celui-ci pointe la page de la locale
// du document, donc son libellé est dans la langue du document et ne doit PAS être marqué.
export const TARIFS_PAR_LOCALE = {
  fr: { href: "/tarifs", libelle: TARIFS_FR.titre },
  en: { href: "/pricing", libelle: TARIFS_EN.titre },
} as const satisfies Record<ContentLocale, { href: string; libelle: string }>;
