// LA VOIE DE CORRECTION, OUVERTE LÀ OÙ ON LA CHERCHE.
//
// ─── LE DÉFAUT, mesuré le 26/12/2026 sur la production servie ────────────────────────────────
//
// Le critère du registre tient en une phrase : « Identifier la version et la voie de correction. »
// Un premier relevé l'avait coté « voie non nommée ». C'est faux, et le motif qui l'a produit
// cherchait une FORME — `[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}` — là où il fallait une FONCTION.
//
// La voie est nommée cinq fois, dans les conditions générales :
//
//   art. 19.3   « Les notifications sont faites par courriel : à l'adresse du compte pour le
//                 Client, à contact@pageverb.com pour TextOS. »   ← clause GÉNÉRALE
//   art.  7.3   signaler un accès non autorisé
//   art. 11.2   résilier
//   art. 15.1   export, portabilité, effacement
//   art.  1     « joignable à contact@pageverb.com »
//
// Dix `mailto:` cliquables sur `/legal/cgv`. L'adresse n'est donc pas absente — elle est LOIN :
//
//   depuis /tarifs : /tarifs → /legal → /legal/cgv → art. 19.3
//                    trois navigations, puis un article dans 63 ko de contrat
//
//   et les six pages où l'on RENCONTRE un défaut n'en portent rien :
//     / · /en · /tarifs · /pricing · /faq · /request-measurement
//     formulaires 0 · mailto 0 · terme de contact 0
//
//   /legal lui-même DÉCRIT la voie au lieu de l'ouvrir : « l'adresse de contact indiquée dans
//   les conditions générales ». Il nomme la porte sans donner la poignée.
//
// L'énoncé juste n'est donc pas « voie non nommée » mais « voie nommée au seul endroit où
// personne ne la cherche ». La différence n'est pas de vocabulaire : « non nommée » appelle qu'on
// ÉCRIVE une adresse quelque part ; la mesure dit qu'elle est écrite cinq fois et qu'aucune page
// de défaut n'y mène. La correction est d'OUVRIR une voie existante, pas d'en inventer une.
//
// ─── CE QUE CE MODULE N'AJOUTE PAS ───────────────────────────────────────────────────────────
//
// Aucune promesse nouvelle. Pas de délai de réponse, pas de « support », pas d'engagement de
// traitement. L'adresse rendue est CELLE DU CONTRAT, lue depuis sa déclaration unique — jamais
// recopiée. Si le contrat cesse d'en désigner une, ce module n'en invente pas : il rend `null` et
// le pied de page n'affiche rien. Une voie fausse serait pire qu'une voie absente, parce qu'un
// lecteur qui la voit cesse de chercher.
//
// Le libellé est volontairement PLUS ÉTROIT que la clause : la clause couvre toute notification,
// le libellé ne parle que de signaler une erreur. Promettre moins que le contrat est sans risque ;
// promettre plus ne l'est pas.
//
// ─── CE QUE ÇA NE FERME PAS ──────────────────────────────────────────────────────────────────
//
// Le critère demande la version ET la voie. Ce module ouvre la voie sur les vingt pages. Il ne
// rend PAS la version visible : `lib/config/version-servie.ts` la pose en ATTRIBUTS de données,
// invisibles à l'écran, parce que le mandat du 25/12 interdit toute nouvelle ligne éditoriale.
// Un lecteur qui signale une erreur pourra donc dire À QUI, pas SUR QUEL BUILD.
//
// `REV` passe de « partiel » à « partiel, voie ouverte ». Il ne doit pas être coté tenu.
import { CONTACT_DU_CONTRAT } from "./coordonnees";
import { LAYOUT_STRINGS } from "@/lib/i18n/layout-strings";
import type { ContentLocale } from "@/lib/i18n/locales";

export interface VoieDeCorrection {
  /** Le libellé, dans la langue du document qui l'affiche. */
  readonly libelle: string;
  /** L'adresse du contrat, lue depuis sa déclaration unique. */
  readonly adresse: string;
  /** Le `href` cliquable correspondant. */
  readonly href: string;
}

/**
 * La voie de correction à afficher dans un document de cette locale, ou `null` si le contrat ne
 * désigne aucune adresse.
 *
 * POURQUOI `adresse` EST UN PARAMÈTRE et non une lecture directe de la constante : sans lui, la
 * branche `null` ne serait vérifiable par aucun test — `CONTACT_DU_CONTRAT` est un `const`, et une
 * garde qui ne peut pas éprouver son cas d'absence ne garde que le cas présent. La valeur par
 * défaut fait que les appelants n'ont rien à savoir de ce détail.
 */
export function voieDeCorrection(
  locale: ContentLocale,
  adresse: string | null = CONTACT_DU_CONTRAT,
): VoieDeCorrection | null {
  if (adresse === null) return null;
  return {
    libelle: LAYOUT_STRINGS[locale].reportError,
    adresse,
    href: `mailto:${adresse}`,
  };
}
