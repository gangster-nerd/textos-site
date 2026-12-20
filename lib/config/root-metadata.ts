import type { Metadata } from "next";

import type { ContentLocale } from "@/lib/i18n/locales";
import { siteConfig } from "./site";

/** Étiquette Open Graph d'une locale. Déclarée, jamais déduite d'un code ISO. */
const OPEN_GRAPH_LOCALE: Readonly<Record<ContentLocale, string>> = {
  fr: "fr_FR",
  en: "en_US",
};

/**
 * L'étiquette Open Graph d'une locale, pour les pages qui composent LEUR PROPRE `openGraph`.
 *
 * Elles doivent l'appeler, et ce n'est pas une commodité : **Next.js ne fusionne pas `openGraph`
 * en profondeur.** Une page qui en déclare un REMPLACE entièrement celui de son layout racine, et
 * perd donc `locale` sans que rien ne le signale. Mesuré sur l'export — quatre pages sortaient
 * sans `og:locale` : les trois `reference-preview/*`, qui composent le leur, et `404.html`, qui
 * vit hors de tout groupe de locale.
 *
 * NOTE DU 20/12/2026, sans rien retirer de la mesure ci-dessus : les trois `reference-preview/*`
 * ne sont plus exportées (décision de Marc). Le relevé reste exact à sa date ; le défaut qu'il
 * décrit, lui, ne disparaît pas avec ces pages — toute page qui déclare son propre `openGraph`
 * perd `locale`, et c'est `tests/locale-tree.test.tsx` F, qui vérifie TOUTES les pages
 * exportées, qui continue de l'attraper.
 *
 * `tests/locale-tree.test.tsx` F vérifie désormais TOUTES les pages exportées, pas seulement
 * celles de la table : c'est la seule forme qui attrape la prochaine page à composer son propre
 * `openGraph`.
 */
export function openGraphLocale(locale: ContentLocale): string {
  return OPEN_GRAPH_LOCALE[locale];
}

/**
 * Accroche Open Graph par locale. L'anglais porte les chaînes du SHA `6c3add64`, inchangées.
 * Le français n'en a AUCUNE, délibérément : en l'absence d'accroche, Next.js dérive `og:title` et
 * `og:description` du titre et de la description de la page, qui sont français et déjà approuvés.
 * Inventer une accroche française ici serait écrire de la copie publique.
 */
const OPEN_GRAPH_COPY: Readonly<Record<ContentLocale, { title?: string; description?: string }>> = {
  fr: {},
  en: {
    title: "TextOS — Authority Intelligence System",
    description:
      "Measure authority presence in AI answer engines — reproducibly and defensibly.",
  },
};

/**
 * Métadonnées de la racine documentaire — FACTORISÉES, parce qu'il y a désormais une racine par
 * locale (`app/(fr)/layout.tsx`, `app/(en)/layout.tsx`).
 *
 * Deux copies dériveraient : l'une garderait le verrou `allowIndexing`, l'autre l'oublierait, et
 * un build non approuvé deviendrait indexable sur la moitié du site sans qu'aucun test ne le voie.
 *
 * CE LOT NE TRADUIT PAS CES MÉTADONNÉES. Le titre et la description sont le texte PUBLIC du site :
 * les réécrire serait une décision éditoriale, pas une correction d'accessibilité. Les localiser
 * est un lot distinct, à soumettre. La valeur est donc identique pour les deux racines — et
 * identique, octet pour octet, à celle de `app/layout.tsx` au SHA 6c3add64.
 */
export function rootMetadata(locale: ContentLocale): Metadata {
  return {
    metadataBase: new URL(siteConfig.origin),
    robots: siteConfig.allowIndexing
      ? { index: true, follow: true }
      : { index: false, follow: false },
    title: {
      default: "TextOS — Authority Intelligence System",
      template: "%s | TextOS",
    },
    description:
      "TextOS measures how AI answer engines cite your brand — reproducibly, with dispersion and completeness. Not a score. A measurement.",
    // AUCUN canonical ici, et c'est une correction du 10/12/2026.
    //
    // Ce layout posait `alternates: { canonical: "/" }` dès que l'indexation était permise.
    // Un `canonical` identifie UNE page ; posé sur un layout, il est hérité par toute page
    // qui n'en pose pas un à elle. Mesuré sur un export construit verrou ouvert :
    //
    //   construction consommateur :  7 pages déclaraient être l'accueil
    //                                (404, legal, legal/cgv, privacy, request-measurement x2,
    //                                 reference-preview/quality-ledger-observation)
    //   construction apercu       : 27 pages
    //   verrou ferme              :  0 - aucun canonical n'est emis, le defaut est INVISIBLE
    //
    // Le dernier chiffre est le piege : rien ne se voit aujourd'hui, et tout se realise le
    // jour ou l'indexation s'ouvre. C'est pourquoi ca se corrige AVANT la decision.
    //
    // Et l'heritage transforme un refus en mensonge. Depuis que les routes conditionnent leur
    // canonical au verdict d'indexabilite (`verdict.canonicalAllowed && ...`), une page qui
    // RENONCE a se declarer canonique n'en emettait pas zero : elle heritait de celui de
    // l'accueil. `reference-preview/quality-ledger-observation` - un brouillon - se declarait
    // ainsi etre la page d'accueil. Omettre doit vouloir dire ABSENT.
    //
    // NOTE DU 20/12/2026 : `reference-preview/quality-ledger-observation` n'est plus exporte
    // (decision de Marc). Les deux relevés ci-dessus restent exacts a leur date et ne sont pas
    // reecrits. Le cas discriminant qu'ils nommaient a ete REPORTE sur un brouillon fabrique :
    // `scripts/epreuve-autorite-indexabilite.sh` acte 0, mode `--brouillon`. Sans ce report,
    // l'assertion passait au vert sur un fichier absent, c'est-a-dire sans rien mesurer.
    //
    // Le commentaire d'origine enoncait deja la regle juste : « une valeur inconnue se declare
    // absente, jamais par une valeur fausse ». La ligne qu'il surmontait faisait l'inverse.
    // La page d'accueil pose son propre canonical (`app/(fr)/page.tsx`) et ne perd rien.
    openGraph: {
      type: "website",
      siteName: "TextOS",
      // La locale du document, DÉCLARÉE. Elle manquait : les deux pages légales françaises
      // n'émettaient aucun `og:locale`, et un aperçu de partage n'avait donc rien pour savoir
      // dans quelle langue la page est écrite.
      locale: OPEN_GRAPH_LOCALE[locale],
      // Origine provisoire : pas d'og:url absolu (valeur inconnue = absente, jamais fausse).
      ...(siteConfig.allowIndexing ? { url: siteConfig.origin } : {}),
      // `title` et `description` Open Graph : LES ANGLAIS SONT CONSERVÉS À L'IDENTIQUE, et il n'y
      // en a aucun pour le français.
      //
      // Le défaut mesuré : ces deux valeurs étaient posées en dur, en anglais, pour TOUTES les
      // locales — et elles ÉCRASAIENT celles des pages. Sur l'export, `/legal` et `/legal/cgv`,
      // deux pages françaises, émettaient `og:title` « TextOS — Authority Intelligence System ».
      //
      // Le remède n'est PAS de les traduire : écrire une accroche française serait une décision
      // éditoriale, pas une correction d'accessibilité. Pour le français, on les OMET — Next.js
      // les dérive alors du `title` et de la `description` résolus de la page, donc du français
      // déjà écrit et déjà approuvé. Rien n'est inventé.
      //
      // Et rien n'est perdu côté anglais : les deux chaînes sont celles du SHA 6c3add64, au
      // caractère près. Vérifié sur l'export : `/en` et `/faq` émettent les mêmes `og:title` et
      // `og:description` qu'avant ce lot.
      ...OPEN_GRAPH_COPY[locale],
    },
  };
}
