import type { ReactNode } from "react";

import type { ContentLocale } from "@/lib/i18n/locales";

const NOM_ZONE_DEFILANTE: Readonly<Record<ContentLocale, string>> = {
  fr: "Tableau défilant horizontalement",
  en: "Horizontally scrollable table",
};

/**
 * Un tableau large défile DANS sa zone, jamais avec la page. Atteignable au clavier (WCAG 2.1.1) et
 * nommée (4.1.2). Mesures : `/tarifs` 611 px à 390 px le 27/12/2026, `/legal/offres-et-tarifs` 599 px
 * le 28/12/2026 — l'annexe est rendue depuis son Markdown et n'avait pas reçu la première correction.
 */
export function ZoneDefilante({ locale, children }: { locale: ContentLocale; children: ReactNode }) {
  return (
    <div className="table-scroll" role="region" tabIndex={0} aria-label={NOM_ZONE_DEFILANTE[locale]}>
      {children}
    </div>
  );
}
