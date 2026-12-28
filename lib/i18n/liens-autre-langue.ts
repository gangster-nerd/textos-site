// LES LIENS QUI CHANGENT DE LANGUE, dits dans la langue du lecteur (`CTA`, contre-recette du 28/12/2026).
//
// Une page française montrait « Methodology », « FAQ », « Privacy » ; une page anglaise, « Offres et
// tarifs », « Documents légaux ». Le mot étranger évitait de promettre une page traduite, au prix d'un
// lien que le lecteur ne comprenait pas. Le libellé est maintenant dans SA langue et nomme celle de la
// page : il reste impossible de croire à une page traduite.
//
// `hrefLang` déclare la langue de la DESTINATION ; le texte du lien, lui, suit le document.
import { FAQ_ACHAT, FAQ_PAR_LOCALE } from "./faq-achat";
import type { ContentLocale } from "./locales";

const PAGES = {
  "/insights": { langue: "en", fr: "Articles (en anglais)", en: "Insights" },
  "/methodology/authority-presence": { langue: "en", fr: "Méthode (en anglais)", en: "Methodology" },
  "/privacy": { langue: "en", fr: "Confidentialité (en anglais)", en: "Privacy" },
  "/legal/offres-et-tarifs": { langue: "fr", fr: "Offres et tarifs", en: "Contractual plan details (in French)" },
  "/legal": { langue: "fr", fr: "Documents légaux", en: "Legal documents (in French)" },
} as const satisfies Record<string, { langue: ContentLocale; fr: string; en: string }>;

export type PageUneLangue = keyof typeof PAGES;

/** La FAQ existe dans les deux langues depuis le 28/12/2026 (`ACQ10-10`) : le lien reste dans celle du lecteur. */
export function lienFaq(document: ContentLocale) {
  return { href: FAQ_PAR_LOCALE[document], libelle: FAQ_ACHAT[document].titrePage, hrefLang: undefined };
}

export function lienVers(href: PageUneLangue, document: ContentLocale) {
  const page = PAGES[href];
  return { href, libelle: page[document], hrefLang: page.langue === document ? undefined : page.langue };
}
