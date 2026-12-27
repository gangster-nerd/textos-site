// L'ACCÈS, DIT AVANT LE CLIC — `CTA`, `ACQ10-02`.
//
// Aucun délai, aucune réponse promise. Les textes de remboursement et de plusieurs entreprises ne sont PAS
// ici : ils attendent la validation de Marc et vivent, en proposition, dans le dépôt produit.
import type { ContentLocale } from "./locales";

export interface AccesCopy {
  readonly accesSurDemande: string;
  readonly demanderAcces: string;
  readonly demanderAccesAide: string;
  readonly objetCourriel: string;
  readonly dejaUnAcces: string;
}

export const ACCES_COPY: Readonly<Record<ContentLocale, AccesCopy>> = {
  fr: {
    accesSurDemande: "L'accès à TextOS n'est pas encore ouvert à l'inscription libre.",
    demanderAcces: "Demander un accès",
    demanderAccesAide: "Le lien ouvre un courriel : indiquez votre site et votre marché.",
    objetCourriel: "Demande d'accès à TextOS",
    dejaUnAcces: "Vous avez déjà un accès ? Connectez-vous et retrouvez cette offre dans votre espace :",
  },
  en: {
    accesSurDemande: "TextOS is not open to free sign-up yet.",
    demanderAcces: "Request access",
    demanderAccesAide: "The link opens an email: tell us your site and your market.",
    objetCourriel: "TextOS access request",
    dejaUnAcces: "Already have access? Sign in and find this plan in your workspace:",
  },
};
