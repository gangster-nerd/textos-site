import Link from "next/link";

import { alternatesFor } from "@/lib/i18n/alternates";
import { LAYOUT_STRINGS } from "@/lib/i18n/layout-strings";
import type { ContentLocale } from "@/lib/i18n/locales";

/**
 * SÉLECTEUR DE LANGUE VISIBLE — le choix explicite du visiteur.
 *
 * ## Pourquoi un sélecteur avant toute négociation
 *
 * C'est la seule réponse qui marche **sans runtime serveur, sans permission et sans deviner**. Le
 * site est en `output: "export"` : il n'y a aucun middleware pour négocier, et la géolocalisation
 * du navigateur exigerait une autorisation explicite avant l'affichage d'une page. Un lien, lui,
 * ne demande rien à personne et dit exactement ce qu'il fait.
 *
 * ## Il ne rend RIEN quand il n'y a rien à offrir
 *
 * 25 des 28 pages exportées n'ont aucune contrepartie linguistique (mesuré). Sur celles-là ce
 * composant rend `null` : un sélecteur affichant une seule langue, ou pointant vers une page
 * inexistante, proposerait un choix qui n'existe pas. L'absence de choix est une information
 * juste ; un faux choix n'en est pas une.
 *
 * ## Ce qu'il ne fait pas
 *
 * Il ne redirige personne, ne mémorise rien et ne devine rien. Ce sont des liens. La mémorisation
 * d'un choix et la suggestion automatique sont le lot de négociation, parce qu'elles n'ont de
 * consommateur qu'à ce moment-là — et parce que mémoriser quoi que ce soit touche une affirmation
 * publique de `/privacy` (« no data is collected outside the measurement-request form ») dont la
 * réécriture est une décision éditoriale, pas la mienne.
 *
 * ## Endonymes
 *
 * « Français », pas « French ». Un visiteur cherche le nom de sa langue DANS sa langue : c'est le
 * seul libellé qu'il reconnaît à coup sûr, et la seule raison pour laquelle `hrefLang` et `lang`
 * portent ici la locale de la DESTINATION et non celle du document courant.
 */
export function LocaleSwitcher({
  locale,
  currentUrl,
}: {
  locale: ContentLocale;
  currentUrl: string;
}) {
  const alternates = alternatesFor(currentUrl);
  if (alternates.length === 0) return null;

  return (
    <nav className="locale-switcher" aria-label={LAYOUT_STRINGS[locale].localeSwitcherLabel}>
      {/* La langue courante est affichée, PAS cliquable : un lien vers la page qu'on lit déjà
          n'emmène nulle part. C'est aussi ce qui la désigne — dans un `<nav aria-label="Langue">`,
          l'entrée qui n'est pas un lien est celle où l'on est.

          PAS d'`aria-current` ici, et ce n'est PAS un oubli : `tests/product-proof.test.ts:141`
          interdit la chaîne `aria-current="true"` dans TOUT l'export de l'accueil anglais. Son
          intention, écrite au-dessus de l'assertion, est plus étroite que sa portée — elle visait
          le faux chrome applicatif du bloc Product Proof, « une surface qui n'a rien à actionner ».
          Un sélecteur de langue, lui, actionne vraiment. Mais ce garde-fou appartient à une autre
          surface que la mienne, et je ne restreins pas le garde-fou d'un autre pour faire passer
          mon code. La collision est remontée ; `<html lang>` et le libellé non cliquable portent
          déjà l'information. Si elle est tranchée, c'est ICI qu'`aria-current="true"` revient. */}
      <span className="locale-switcher__current" lang={locale}>
        {LAYOUT_STRINGS[locale].endonym}
      </span>
      {alternates.map((alternate) => (
        <Link
          key={alternate.locale}
          href={alternate.url}
          hrefLang={alternate.locale}
          lang={alternate.locale}
          className="locale-switcher__link"
        >
          {LAYOUT_STRINGS[alternate.locale].endonym}
        </Link>
      ))}
    </nav>
  );
}

export default LocaleSwitcher;
