import { conversionConfig } from "@/lib/conversion/conversion-config";
import type { ContentLocale } from "@/lib/i18n/locales";

/**
 * L'AVERTISSEMENT DE SIMULATION EST CELUI QUE LE VISITEUR DOIT COMPRENDRE, donc il est dans sa
 * langue. C'est le texte le plus coûteux à servir en anglais sur une page française : il dit à
 * quelqu'un de ne pas saisir d'informations réelles. Non lu, il ne protège personne.
 */
export const DEMO_SUBMISSION_NOTICE: Readonly<Record<ContentLocale, string>> = {
  en: "Demo submission simulated. No information was sent or stored.",
  fr: "Envoi simulé. Aucune information n'a été transmise ni conservée.",
};

// Mention de soumission simulée, au-dessus de la confirmation gouvernée — laquelle reste identique
// en démo et en production.
//
// L'état vient EXCLUSIVEMENT de `conversionConfig`, jamais de l'URL. `?mode=demo` est une trace de
// navigation, pas une autorité : si le paramètre décidait de la copy, une production réelle
// pourrait afficher « aucune information n'a été transmise » sur simple modification de l'URL —
// exactement le mensonge que toute cette gouvernance existe pour rendre impossible. Inversement,
// une démo ne doit pas pouvoir masquer son disclosure en falsifiant `?mode=live`.
export function DemoSubmissionNotice({ locale }: { locale: ContentLocale }) {
  if (!conversionConfig.isDemo) return null;
  return (
    <p role="note" data-demo-submission>
      <strong>{DEMO_SUBMISSION_NOTICE[locale]}</strong>
    </p>
  );
}

export default DemoSubmissionNotice;
