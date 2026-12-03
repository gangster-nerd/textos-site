import type { ContentLocale } from "./locales";

/**
 * Textes du LAYOUT (le cadre du document), par locale.
 *
 * Périmètre strict : seulement ce que le layout écrit lui-même. Le contenu des pages n'est pas
 * ici, et traduire une page n'autorise pas à reformuler ce qu'elle promet.
 *
 * CE QUI N'EST PAS TRADUIT, ET POURQUOI : les libellés de navigation (`Insights`, `Methodology`,
 * `FAQ`, `Privacy`) sont les NOMS de destinations dont le contenu est anglais — mesuré sur
 * l'export au SHA 6c3add64. Les traduire ferait pointer un libellé français vers une page
 * anglaise : un lien qui ment sur sa destination. Ils sont donc laissés tels quels et marqués
 * `lang="en"` quand le document n'est pas anglais (cf. `foreignLabelLang`), ce qui est le
 * traitement correct d'un nom en langue étrangère dans un document : les lecteurs d'écran le
 * prononcent dans la bonne langue au lieu de l'écorcher.
 *
 * Le jour où ces pages existent en français, le libellé suit la page — pas l'inverse.
 */
export interface LayoutStrings {
  /** Lien d'évitement : premier élément focusable du document. */
  skipToContent: string;
  /** `aria-label` de la navigation principale. */
  mainNavLabel: string;
  /** `aria-label` de la navigation de pied de page. */
  legalNavLabel: string;
  /** `aria-label` du sélecteur de langue. */
  localeSwitcherLabel: string;
  /** Nom de la langue DANS cette langue (endonyme) — « Français », jamais « French ». */
  endonym: string;
  /**
   * Phrase de la SUGGESTION, écrite DANS cette langue, affichée quand c'est CETTE locale que le
   * navigateur du visiteur préfère. Elle est en langue cible et non en langue de la page : la
   * personne à qui elle s'adresse lit cette langue-là, et une phrase française proposant
   * l'anglais serait adressée à quelqu'un qui ne la lit pas.
   *
   * Elle ne promet rien du produit : elle dit qu'une autre version de CETTE page existe.
   */
  alsoAvailable: string;
}

export const LAYOUT_STRINGS: Record<ContentLocale, LayoutStrings> = {
  fr: {
    skipToContent: "Aller au contenu",
    mainNavLabel: "Navigation principale",
    legalNavLabel: "Informations légales",
    localeSwitcherLabel: "Langue",
    endonym: "Français",
    alsoAvailable: "Cette page existe aussi en français.",
  },
  en: {
    skipToContent: "Skip to content",
    mainNavLabel: "Main",
    legalNavLabel: "Legal",
    localeSwitcherLabel: "Language",
    endonym: "English",
    alsoAvailable: "This page is also available in English.",
  },
};

/**
 * Langue à déclarer sur un libellé anglais inséré dans un document d'une autre locale.
 * `undefined` quand le document est déjà anglais : un `lang="en"` redondant n'apporte rien.
 */
export function foreignLabelLang(documentLocale: ContentLocale): "en" | undefined {
  return documentLocale === "en" ? undefined : "en";
}
