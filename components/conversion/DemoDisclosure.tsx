import { conversionConfig } from "@/lib/conversion/conversion-config";
import type { ContentLocale } from "@/lib/i18n/locales";

/**
 * L'AVERTISSEMENT DE SIMULATION EST CELUI QUE LE VISITEUR DOIT COMPRENDRE, donc il est dans sa
 * langue. C'est le texte le plus coûteux à servir en anglais sur une page française : il dit à
 * quelqu'un de ne pas saisir d'informations réelles. Non lu, il ne protège personne.
 */
export const DEMO_BANNER: Readonly<Record<ContentLocale, string>> = {
  en: "Demo environment — submissions are simulated and are not sent or stored. Use fictional information only.",
  fr: "Environnement de démonstration — les envois sont simulés : rien n'est transmis ni conservé. N'indiquez que des informations fictives.",
};

// Bandeau de démonstration. Visible en `demo` uniquement : en production, il disparaît et RIEN
// d'autre ne change. C'est la seule différence éditoriale admise entre les deux modes.
export function DemoDisclosure({ locale }: { locale: ContentLocale }) {
  if (!conversionConfig.isDemo) return null;
  return (
    <p role="note" data-demo-disclosure>
      <strong>{DEMO_BANNER[locale]}</strong>
    </p>
  );
}

export default DemoDisclosure;
