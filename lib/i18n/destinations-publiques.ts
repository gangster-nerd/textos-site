/**
 * LES DESTINATIONS PUBLIQUES DU SITE — une seule déclaration, deux consommateurs.
 *
 * POURQUOI CE FICHIER EXISTE. `ACQ10-05` demande que « le seul chemin qui ne demande pas de compte »
 * mène quelque part. Aujourd'hui `/request-measurement` sert, en mode `off`, un titre, une intro et
 * « This form is not accepting submissions yet » — et son CORPS s'arrête là. Les seuls liens de la
 * page viennent de l'en-tête et du pied : la page elle-même ne répond rien à « et maintenant ? ».
 *
 * Pour lui faire proposer les pages qui existent, il fallait leurs adresses et leurs libellés. Ils
 * étaient écrits EN DUR dans `SiteHeader.tsx`. Les recopier dans une deuxième page aurait créé la
 * seconde déclaration du même fait que ce dépôt passe deux jours à retirer — et le jour où une
 * destination bouge, l'une des deux aurait menti.
 *
 * Donc : une table, et l'en-tête la consomme comme la page. **Ce fichier ne crée aucune
 * destination** ; il déplace celles qui existaient déjà dans le balisage de l'en-tête.
 *
 * CE QU'IL NE PORTE PAS : l'entrée produit et la connexion. Elles sont gouvernées par
 * `decideProductEntry`, qui refuse ou rend selon trois conditions — elles ne sont pas des
 * destinations publiques inconditionnelles, et les mettre ici les rendrait toujours.
 */

import { insightsMontrable } from "@/lib/content/insights-visibles";

import type { ContentLocale } from "./locales";
import { labelLang } from "./layout-strings";
import { TARIFS_PAR_LOCALE } from "./tarifs-copy";

export interface DestinationPublique {
  readonly href: string;
  readonly libelle: string;
  /** `lang` à poser sur le lien quand sa destination n'est pas dans la langue du document. */
  readonly lang: string | undefined;
}

/**
 * Les pages qu'un visiteur SANS COMPTE peut ouvrir aujourd'hui, dans l'ordre de l'en-tête.
 *
 * Les trois dernières sont des pages anglaises quelle que soit la langue du document — c'est
 * `ACQ10-12`, non tranché — donc elles portent un `lang` étranger quand la page est française.
 * La page de tarifs, elle, existe dans les deux langues.
 */
export function destinationsPubliques(locale: ContentLocale): readonly DestinationPublique[] {
  const foreign = labelLang("en", locale);
  return [
    { href: TARIFS_PAR_LOCALE[locale].href, libelle: TARIFS_PAR_LOCALE[locale].libelle, lang: undefined },
    ...(insightsMontrable() ? [{ href: "/insights", libelle: "Insights", lang: foreign }] : []),
    { href: "/methodology/authority-presence", libelle: "Methodology", lang: foreign },
    { href: "/faq", libelle: "FAQ", lang: foreign },
  ];
}
