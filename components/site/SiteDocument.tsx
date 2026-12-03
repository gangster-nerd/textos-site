import type { ReactNode } from "react";

import { LAYOUT_STRINGS } from "@/lib/i18n/layout-strings";
import type { ContentLocale } from "@/lib/i18n/locales";
import { SiteFooter } from "./SiteFooter";
import { SiteHeader } from "./SiteHeader";

/**
 * Élément documentaire du site : `<html>` + `<body>` + cadre.
 *
 * `lang` est un PARAMÈTRE, pas un littéral. C'est tout l'objet du lot : avant, `app/layout.tsx`
 * rendait `<html lang="en">` pour les 28 pages exportées, dont trois sont françaises (`/`,
 * `/legal`, `/legal/cgv` — mesuré sur `out/` au SHA 6c3add64). Or `<html lang>` est ce que lisent
 * EN PREMIER les lecteurs d'écran, `:lang()`, la césure et les moteurs ; un `<main lang="fr">`
 * imbriqué ne corrige que son propre sous-arbre, et laisse le lien d'évitement — premier élément
 * focusable du document — annoncé en anglais sur une page française.
 *
 * `className` est injecté par le layout appelant plutôt qu'importé ici : les variables de police
 * viennent de `geist/font/*`, qui passe par `next/font/local` et n'est résolvable que par le
 * compilateur Next. Garder cet import HORS de ce composant n'est pas une commodité de test — les
 * deux layouts racine le gardent — mais la frontière reste nette : ce composant décide de la
 * langue, pas de la typographie.
 */
export function SiteDocument({
  locale,
  className,
  children,
}: {
  locale: ContentLocale;
  className?: string;
  children: ReactNode;
}) {
  const strings = LAYOUT_STRINGS[locale];
  return (
    <html lang={locale} className={className}>
      <body>
        {/* Lien d'évitement : premier élément focusable, il permet d'atteindre le contenu sans
            traverser la navigation au clavier. Visible seulement au focus. Son texte suit la
            locale du document — sinon la première chose qu'un lecteur d'écran annonce sur une
            page française serait une phrase anglaise. */}
        <a href="#content" className="skip-link">
          {strings.skipToContent}
        </a>
        <SiteHeader locale={locale} />
        <div id="content">{children}</div>
        <SiteFooter locale={locale} />
      </body>
    </html>
  );
}

export default SiteDocument;
