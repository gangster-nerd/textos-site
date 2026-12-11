// Pied de page public. Comme `SiteHeader`, aucun état connecté, aucune promesse self-serve : des
// destinations de gouvernance et une identité minimale, jamais inventée.
//
// LOCALE : l'`aria-label` suit la locale du document. Les libellés de destination, eux, suivent
// LEUR PAGE, pas le document qui les affiche — c'est la règle de `lib/i18n/layout-strings.ts`, et
// elle joue ici dans les deux sens :
//
//   • `Privacy`, `Methodology`, `FAQ` nomment des pages anglaises → libellé anglais, marqué
//     `lang="en"` hors document anglais ;
//   • `Documents légaux` nomme `app/(fr)/legal`, qui est française et s'intitule ainsi (`<h1>` et
//     `<title>`) → libellé français, marqué `lang="fr"` hors document français.
//
// Inverser l'un ou l'autre produirait un lien qui ment sur sa destination. Traduire « Documents
// légaux » en « Legal documents » pour le document anglais serait exactement cette faute :
// l'étiquette promettrait une page anglaise, le visiteur recevrait une page française.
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
          <a href="/legal" lang={frLabel}>Documents légaux</a>
          <a href="/methodology/authority-presence" lang={enLabel}>Methodology</a>
          <a href="/faq" lang={enLabel}>FAQ</a>
        </nav>
      </div>
    </footer>
  );
}

export default SiteFooter;
