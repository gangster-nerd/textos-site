// Pied de page public. Comme `SiteHeader`, aucun état connecté, aucune promesse self-serve : des
// destinations de gouvernance et une identité minimale, jamais inventée.
//
// LOCALE : tout suit la langue du document. Une page qui n'existe que dans l'autre langue le dit dans son
// libellé — « Confidentialité (en anglais) », « Legal documents (in French) ». Remplace, le 28/12/2026, la
// règle « le libellé suit sa page » : elle ne mentait pas, mais le visiteur ne comprenait pas le lien
// (`CTA`). Les libellés vivent dans `lib/i18n/liens-autre-langue.ts`.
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
//
// LA VOIE DE CORRECTION EST HORS DE LA NAV, et ce n'est pas une question de mise en page. La règle
// de ce fichier est « le libellé suit SA PAGE ». Un `mailto:` n'a pas de page : il n'a ni titre
// dont hériter, ni langue propre, et le marquer `lang` n'aurait aucun sens. Le ranger parmi des
// destinations le ferait relire comme l'une d'elles — un lien de plus dont on attend une page.
//
// Son libellé, lui, suit le DOCUMENT et non une destination, parce qu'il s'adresse au lecteur de
// cette page-ci. C'est l'exception que la règle appelle, pas son contournement : la règle protège
// les promesses de destination, et il n'y a pas de destination à promettre ici.
//
// Mesuré le 26/12/2026 : l'adresse passe d'UNE page servie (`/legal/cgv`) à TOUTES — 28 à ce jour. Le but,
// elle était introuvable d'où l'on rencontre un défaut — mais c'est aussi un changement d'exposition
// réel, et il appartient à Marc de le connaître plutôt que de le découvrir.
//
// L'IDENTIFIANT DE VERSION est posé sur le `<footer>` lui-même, en ATTRIBUT et non en texte : le
// mandat du 25/12 interdit toute nouvelle ligne éditoriale, et c'est une donnée de diagnostic, pas
// une phrase adressée au lecteur. Conséquence assumée, et dite à Marc : il identifie la version
// pour qui sait le lire, pas pour qui lit la page.
//
// COMPLÉTÉ LE 28/12/2026 : l'attribut reste, et la même valeur est aussi écrite en une ligne courte. L'attribut seul
// ne répondait pas au grief `VERSION` — « savoir quelle version on a sous les yeux ». C'est une ligne nouvelle : elle
// est soumise à Marc avec les autres textes avant publication.
//
// LES DEUX TIENNENT ENSEMBLE SUR CE COMPOSANT, et c'est voulu : le pied est la seule surface
// présente sur chaque page. Qui constate un défaut y trouve À QUI écrire, et SUR QUOI porte son
// signalement. Séparés, chacun manquerait la moitié de « identifier la version et la voie ».
import { LAYOUT_STRINGS } from "@/lib/i18n/layout-strings";
import { lienFaq, lienVers, type PageUneLangue } from "@/lib/i18n/liens-autre-langue";
import { voieDeCorrection } from "@/lib/legal/voie-de-correction";
import { revisionServie } from "@/lib/config/version-opaque";
import { TARIFS_PAR_LOCALE } from "@/lib/i18n/tarifs-copy";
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

/** Un libellé et l'identifiant opaque, rien d'autre : ni date, ni dépôt, ni promesse. */
const LIBELLE_VERSION: Readonly<Record<ContentLocale, string>> = { fr: "Version du site :", en: "Site version:" };

export function SiteFooter({ locale }: { locale: ContentLocale }) {
  const year = new Date().getFullYear();
  const lien = (page: PageUneLangue) => {
    const { href, libelle, hrefLang } = lienVers(page, locale);
    return <a key={href} href={href} hrefLang={hrefLang}>{libelle}</a>;
  };
  const faq = lienFaq(locale);
  const voie = voieDeCorrection(locale);
  // L'ENVIRONNEMENT EST LU ICI, et passé — jamais lu dans le module. C'est ce qui rend les deux
  // branches de `revisionServie` éprouvables : hors déploiement elle rend `null`, et l'attribut
  // n'est alors PAS posé. Un attribut vide dirait « version inconnue » au lieu de ne rien dire.
  const revision = revisionServie(process.env);
  return (
    <footer className="site-footer" {...(revision === null ? {} : { "data-served-revision": revision })}>
      <div className="site-footer__inner">
        <p className="site-footer__mark">TextOS © {year}</p>
        <nav className="site-footer__nav" aria-label={LAYOUT_STRINGS[locale].legalNavLabel}>
          {lien("/privacy")}
          <a href={TARIFS_PAR_LOCALE[locale].href}>{TARIFS_PAR_LOCALE[locale].libelle}</a>
          {lien("/legal/offres-et-tarifs")}
          {lien("/legal")}
          {lien("/methodology/authority-presence")}
          <a href={faq.href}>{faq.libelle}</a>
        </nav>
        {voie === null ? null : (
          <p className="site-footer__report" data-report-path="">
            {voie.libelle}{" "}
            <a href={voie.href}>{voie.adresse}</a>
          </p>
        )}
        {revision === null ? null : (
          <p className="site-footer__report" data-version-lisible="">
            {LIBELLE_VERSION[locale]} {revision}
          </p>
        )}
      </div>
    </footer>
  );
}

export default SiteFooter;
