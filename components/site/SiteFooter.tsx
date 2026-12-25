// Pied de page public. Comme `SiteHeader`, aucun état connecté, aucune promesse self-serve : des
// destinations de gouvernance et une identité minimale, jamais inventée.
//
// LOCALE : l'`aria-label` suit la locale du document. Les libellés de destination, eux, suivent
// LEUR PAGE, pas le document qui les affiche — c'est la règle de `lib/i18n/layout-strings.ts`, et
// elle joue ici dans les deux sens :
//
//   • `Privacy`, `Methodology`, `FAQ` nomment des pages anglaises → libellé anglais, marqué
//     `lang="en"` hors document anglais ;
//   • `Offres et tarifs` et `Documents légaux` nomment des pages FRANÇAISES et s'intitulent ainsi
//     → libellé français, marqué `lang="fr"` hors document français.
//
// Inverser l'un ou l'autre produirait un lien qui ment sur sa destination. Traduire « Documents
// légaux » en « Legal documents » pour le document anglais serait exactement cette faute :
// l'étiquette promettrait une page anglaise, le visiteur recevrait une page française.
//
// POURQUOI DEUX ENTRÉES PLUTÔT QU'UNE. La recette CPO du 12/12/2026 a reçu l'accès aux offres —
// un prospect atteint l'annexe et les CGV depuis n'importe quelle page — mais a relevé un écart :
// « le libellé "Documents légaux" n'annonce pas les tarifs ». Le lien marchait, le mot ne disait
// pas ce qu'il y avait derrière, et un prospect qui cherche un prix ne reconnaissait pas le
// chemin. La preuve attendue : « une lecture des tarifs clairement accessible SOUS UN LIBELLÉ
// D'OFFRE ».
//
// Deux voies possibles, et le choix suit la même règle que le reste de ce fichier.
//
//   RENOMMER `/legal` pour qu'il annonce les deux — écarté. Ce serait renommer une page de l'arbre
//   contractuel pour les besoins d'un pied de page, alors que son nom décrit correctement ce
//   qu'elle est : un index de documents légaux.
//
//   AJOUTER une entrée vers l'annexe, libellée de SON nom — retenu. `/legal/offres-et-tarifs`
//   s'intitule « Offres et tarifs » (son `title`, et son `<h1>` le contient). Le libellé suit donc
//   sa page, comme les autres, et le prospect obtient un chemin direct sous un mot qui dit où il
//   mène. Aucune page légale n'est renommée, et `Documents légaux` garde l'index qu'il nomme.
//
// L'ORDRE N'EST PAS DÉCORATIF : l'entrée d'offre précède l'index, parce que c'est elle que cherche
// un prospect venu pour un prix. Rien n'est promis ici qui ne soit dans l'annexe — ce lien NOMME
// une page, il n'annonce aucun montant.
//
// CE QUE CETTE ENTRÉE N'A PAS CORRIGÉ, mesuré le 13/12/2026 sur la production servie.
//
// Elle a rendu les prix trouvables depuis n'importe quelle page. Elle ne les a PAS rendus
// trouvables hors du contrat : la destination est l'annexe, et c'était l'UNIQUE chemin vers un
// prix depuis les deux accueils — vérifié en sortant les quatorze liens de chacun, où les seules
// occurrences des mots « offre » et « tarif » étaient cette entrée elle-même.
//
// Deux conséquences qu'un lien de pied ne pouvait pas porter :
//   • un prospect lisait ses prix DANS un document qui engage, au milieu d'articles et de renvois ;
//   • l'accueil ANGLAIS envoyait ses prix vers un document FRANÇAIS, sans équivalent — `/pricing`,
//     `/en/pricing`, `/offers` répondaient tous 404. Or l'accueil anglais fait 6 780 caractères
//     contre 3 388 au français : la surface commerciale est anglaise.
//
// D'où une entrée de PLUS, et par locale : `/tarifs` en français, `/pricing` en anglais — des
// pages de présentation qui n'engagent rien. Le libellé suit sa page comme les autres, donc il
// change avec elle et n'a pas besoin d'être marqué : chacune est dans la langue de son document.
//
// L'entrée vers l'annexe RESTE. La retirer priverait d'un chemin direct celui qui cherche le
// contrat, et les deux ne disent pas la même chose : l'une présente, l'autre engage.
import { LAYOUT_STRINGS, labelLang } from "@/lib/i18n/layout-strings";
import { TARIFS_PAR_LOCALE } from "@/lib/i18n/tarifs-copy";
import { DEPOT_DE_LA_VITRINE, versionServie } from "@/lib/config/version-servie";
import type { ContentLocale } from "@/lib/i18n/locales";

/**
 * La page de tarifs de chaque locale, et son libellé pris du titre de CETTE page.
 *
 * Le libellé n'est pas écrit ici : il vient de `TARIFS_FR.titre` / `TARIFS_EN.titre`, donc du nom
 * que la page se donne. Renommer la page renomme le lien, et il ne peut pas mentir sur sa
 * destination — c'est la règle du haut de ce fichier, appliquée par construction plutôt que par
 * recopie.
 *
 * LA DÉCLARATION A ÉTÉ DÉPLACÉE LE 20/12/2026 vers `lib/i18n/tarifs-copy.ts`, parce que
 * l'EN-TÊTE en a besoin aussi (décision de Marc : accès aux tarifs sans URL donnée à la main).
 * Elle était privée ici ; la recopier dans un second composant aurait été la faute que
 * `LOCALISED_DOCUMENTS` a corrigée pour `hreflang` — deux copies qu'aucun test ne compare.
 * Une déclaration, deux consommateurs.
 */

export function SiteFooter({ locale }: { locale: ContentLocale }) {
  const version = versionServie();
  const year = new Date().getFullYear();
  const enLabel = labelLang("en", locale);
  const frLabel = labelLang("fr", locale);
  return (
    /*
      LA VERSION SERVIE, EN ATTRIBUTS ET NON EN TEXTE — et les deux choix sont décidés ici.

      OÙ. Le pied de page, donc TOUTES les pages. Le produit n'en rend que deux, et j'ai d'abord
      voulu l'imiter ; le critère l'interdit : « le SHA servi par L'ADRESSE QU'IL CONSULTE ». Un
      testeur qui consulte `/tarifs` et ne trouve l'attribut que sur l'accueil n'atteste pas la
      page qu'il regarde. Le pied de page est déjà partout, donc l'équivalent minimal n'est pas
      « deux surfaces » mais « la surface commune ».

      EN ATTRIBUTS, PAS EN TEXTE VISIBLE. Le mandat du 25/12 limite la vitrine aux corrections
      mandatées et interdit toute nouvelle ligne éditoriale. Un attribut de données n'est pas de la
      copie : il n'ajoute aucun mot lu par un acheteur, et c'est aussi la convention que le produit
      emploie — un testeur sait déjà où regarder.

      RIEN N'EST RENDU hors déploiement : `versionServie` rend `null` et les trois attributs
      disparaissent ensemble. Pas de « dev », pas de valeur d'attente.
    */
    <footer
      className="site-footer"
      {...(version !== null
        ? {
            "data-served-commit": version.commit,
            "data-served-repo": DEPOT_DE_LA_VITRINE,
            "data-served-at": version.construitLe,
            ...(version.ref !== null ? { "data-served-ref": version.ref } : {}),
          }
        : {})}
    >
      <div className="site-footer__inner">
        <p className="site-footer__mark">TextOS © {year}</p>
        <nav className="site-footer__nav" aria-label={LAYOUT_STRINGS[locale].legalNavLabel}>
          <a href="/privacy" lang={enLabel}>Privacy</a>
          <a href={TARIFS_PAR_LOCALE[locale].href}>{TARIFS_PAR_LOCALE[locale].libelle}</a>
          <a href="/legal/offres-et-tarifs" lang={frLabel}>Offres et tarifs</a>
          <a href="/legal" lang={frLabel}>Documents légaux</a>
          <a href="/methodology/authority-presence" lang={enLabel}>Methodology</a>
          <a href="/faq" lang={enLabel}>FAQ</a>
        </nav>
      </div>
    </footer>
  );
}

export default SiteFooter;
