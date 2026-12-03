// Pied de page public. Comme `SiteHeader`, aucun état connecté, aucune promesse self-serve : deux
// destinations de gouvernance (confidentialité, méthode) et une identité minimale, jamais inventée.
//
// LOCALE : même règle que l'en-tête — l'`aria-label` suit la locale du document, les libellés de
// destination restent anglais et sont marqués `lang="en"` hors document anglais, parce que les
// pages derrière eux sont anglaises.
import { LAYOUT_STRINGS, foreignLabelLang } from "@/lib/i18n/layout-strings";
import type { ContentLocale } from "@/lib/i18n/locales";

export function SiteFooter({ locale }: { locale: ContentLocale }) {
  const year = new Date().getFullYear();
  const foreign = foreignLabelLang(locale);
  return (
    <footer className="site-footer">
      <div className="site-footer__inner">
        <p className="site-footer__mark">TextOS © {year}</p>
        <nav className="site-footer__nav" aria-label={LAYOUT_STRINGS[locale].legalNavLabel}>
          <a href="/privacy" lang={foreign}>Privacy</a>
          <a href="/methodology/authority-presence" lang={foreign}>Methodology</a>
          <a href="/faq" lang={foreign}>FAQ</a>
        </nav>
      </div>
    </footer>
  );
}

export default SiteFooter;
