/**
 * TEXTES DE LA COQUILLE DU SITE, par langue — et les métadonnées de la racine du document.
 *
 * POURQUOI CE MODULE. `app/layout.tsx` déclarait `<html lang="en">` pour TOUTES les pages, un lien
 * d'évitement « Skip to content » et des métadonnées (titre, description, Open Graph) en anglais —
 * alors que la page servie à `/` est française. La racine du document annonçait donc la mauvaise
 * langue, et le premier élément focusable au clavier était dans la mauvaise langue aussi.
 *
 * Pour un produit dont la promesse est la visibilité dans les réponses d'IA, l'attribut `lang` de la
 * racine n'est pas un détail : c'est le premier signal de langue qu'un moteur lit.
 *
 * TYPÉ PAR LE REGISTRE. Chaque table est un `Record<SiteLocale, …>` : ajouter une langue à
 * `SITE_LOCALES` ne compile plus tant que ses textes manquent. Le compilateur ÉNUMÈRE ce qui reste à
 * écrire, au lieu qu'on le découvre en lisant une page à moitié traduite. C'est le motif de
 * `textos-v0` (`src/lib/i18n/**`), et celui que `lib/i18n/fr-homepage.ts` applique déjà à l'échelle
 * d'une page.
 *
 * CE QUI N'EST PAS ICI. Les textes de page restent dans leurs modules — ce fichier ne porte que la
 * coquille, c'est-à-dire ce qui entoure toutes les pages d'une langue. Et aucune affirmation
 * commerciale n'y entre : les descriptions ci-dessous sont soumises aux gardes de copie
 * (`lib/i18n/copy-guards.ts`), qui refusent un superlatif ou une garantie dans chaque langue.
 */
import type { SiteLocale } from "./locales";

export interface ShellCopy {
  /** Premier élément focusable au clavier : il doit être dans la langue de la page. */
  readonly skipToContent: string;
  /** Titre par défaut de la racine du document. */
  readonly title: string;
  /** Gabarit des titres de page. */
  readonly titleTemplate: string;
  /** Description de la racine du document. Soumise aux gardes de copie de sa langue. */
  readonly description: string;
  /** Description Open Graph. Soumise aux mêmes gardes. */
  readonly ogDescription: string;
  /** Libellé du lien vers l'autre version, affiché DANS la langue de destination. */
  readonly switchLabel: string;
  /**
   * Page « non trouvée ». Elle était en ANGLAIS sur tout le site, français compris — un lecteur
   * arrivant sur une URL morte d'une page française lisait « Page not found ».
   */
  readonly notFound: {
    readonly title: string;
    readonly heading: string;
    readonly body: string;
    readonly backHome: string;
    readonly browse: string;
    readonly orRead: string;
  };
}

export const SHELL_COPY: Readonly<Record<SiteLocale, ShellCopy>> = {
  fr: {
    skipToContent: "Aller au contenu",
    title: "TextOS — Système d'intelligence d'autorité",
    titleTemplate: "%s | TextOS",
    description:
      "TextOS mesure la façon dont les moteurs de réponse citent votre marque : de manière reproductible, avec sa dispersion et sa complétude. Pas un score, une mesure.",
    ogDescription:
      "Mesurer la présence d'autorité dans les moteurs de réponse, de façon reproductible et défendable.",
    switchLabel: "Version française",
    notFound: {
      title: "Page introuvable",
      heading: "Page introuvable",
      body: "La page demandée n'existe pas.",
      backHome: "Revenir à l'accueil",
      browse: "parcourir les analyses",
      orRead: "ou lire la FAQ",
    },
  },
  en: {
    skipToContent: "Skip to content",
    title: "TextOS — Authority Intelligence System",
    titleTemplate: "%s | TextOS",
    description:
      "TextOS measures how AI answer engines cite your brand — reproducibly, with dispersion and completeness. Not a score. A measurement.",
    ogDescription:
      "Measure authority presence in AI answer engines — reproducibly and defensibly.",
    switchLabel: "English version",
    notFound: {
      title: "Page not found",
      heading: "Page not found",
      body: "The page you requested does not exist.",
      backHome: "Return to the homepage",
      browse: "browse Insights",
      orRead: "or read the FAQ",
    },
  },
};

export function shellCopy(locale: SiteLocale): ShellCopy {
  return SHELL_COPY[locale];
}
