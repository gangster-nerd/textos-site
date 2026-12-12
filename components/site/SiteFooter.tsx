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
import { LAYOUT_STRINGS, labelLang } from "@/lib/i18n/layout-strings";
import type { ContentLocale } from "@/lib/i18n/locales";

export function SiteFooter({ locale }: { locale: ContentLocale }) {
  const year = new Date().getFullYear();
  const enLabel = labelLang("en", locale);
  const frLabel = labelLang("fr", locale);
  return (
    <footer className="site-footer">
      <div className="site-footer__inner">
        <p className="site-footer__mark">TextOS © {year}</p>
        <nav className="site-footer__nav" aria-label={LAYOUT_STRINGS[locale].legalNavLabel}>
          <a href="/privacy" lang={enLabel}>Privacy</a>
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
