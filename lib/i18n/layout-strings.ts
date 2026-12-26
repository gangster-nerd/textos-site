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
 * `lang="en"` quand le document n'est pas anglais (cf. `labelLang`), ce qui est le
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
   * Libellé de la VOIE DE CORRECTION, séparateur compris (typographie de la locale : espace
   * insécable avant le deux-points en français, pas en anglais).
   *
   * Il ne contient PAS l'adresse : elle est lue depuis `CONTACT_DU_CONTRAT`, sa déclaration
   * unique, par `lib/legal/voie-de-correction.ts`. L'écrire ici en ferait une seconde copie
   * qu'aucun test ne compare — la faute que `LOCALISED_DOCUMENTS` a corrigée pour `hreflang`.
   *
   * Il est VOLONTAIREMENT PLUS ÉTROIT que la clause contractuelle qu'il ouvre : l'art. 19.3 des
   * CGV couvre toute notification, ce libellé ne parle que de signaler une erreur. Promettre
   * moins que le contrat est sans risque ; promettre plus ne l'est pas.
   */
  reportError: string;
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
    reportError: "Signaler une erreur sur ce site\u00a0:",
    alsoAvailable: "Cette page existe aussi en français.",
  },
  en: {
    skipToContent: "Skip to content",
    mainNavLabel: "Main",
    legalNavLabel: "Legal",
    localeSwitcherLabel: "Language",
    endonym: "English",
    reportError: "Report an error on this site:",
    alsoAvailable: "This page is also available in English.",
  },
};

/**
 * Langue à déclarer sur un libellé inséré dans un document, quand le libellé n'est pas écrit dans
 * la langue de ce document. `undefined` quand les deux coïncident : un `lang` redondant n'apporte
 * rien, et une garde redondante finit par être prise pour celle qui tient.
 *
 * POURQUOI DEUX PARAMÈTRES, alors que `foreignLabelLang(documentLocale)` n'en avait qu'un : la
 * version à un paramètre tenait parce qu'UNE SEULE langue étrangère existait dans le cadre,
 * l'anglais. Tous les libellés de navigation nommaient des pages anglaises, donc la langue du
 * libellé était connue d'avance et n'avait pas à être dite — elle était écrite dans le nom de la
 * fonction et dans son type de retour (`"en" | undefined`).
 *
 * `Documents légaux` casse cette hypothèse : c'est le nom d'une page FRANÇAISE (`app/(fr)/legal`),
 * affiché aussi dans le document anglais. La langue du libellé devient une donnée reçue, pas une
 * constante du module.
 *
 * LA RÈGLE AU-DESSUS NE CHANGE PAS, elle s'applique dans l'autre sens : le libellé suit la page.
 * Un nom anglais inventé pour une page française mentirait sur sa destination exactement comme un
 * nom français pour une page anglaise.
 */
export function labelLang(
  labelLocale: ContentLocale,
  documentLocale: ContentLocale,
): ContentLocale | undefined {
  return labelLocale === documentLocale ? undefined : labelLocale;
}
