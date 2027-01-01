// L'ACCÈS, DIT AVANT LE CLIC — `CTA`, `ACQ10-02`.
//
// Aucun délai, aucune réponse promise. Les textes de remboursement et de plusieurs entreprises ne sont PAS
// ici : ils attendent la validation de Marc et vivent, en proposition, dans le dépôt produit.
import type { ContentLocale } from "./locales";

export interface AccesCopy {
  /** Distingue la connexion (compte existant) de l'inscription (fermée) : contradiction relevée par 10-P, `NAV`. */
  readonly accesSurDemande: string;
  /** `ENTREE` : gratuité, durée et limite, dites avant l'écran de connexion. Source : annexe §1. */
  readonly offreGratuite: string;
  readonly demanderAcces: string;
  readonly demanderAccesAide: string;
  readonly objetCourriel: string;
  readonly dejaUnAcces: string;
  /** Le renvoi placé sous la grille : l'entrée par offre est plus bas, après les modalités. */
  readonly choisirUneOffre: string;
}

export const ACCES_COPY: Readonly<Record<ContentLocale, AccesCopy>> = {
  fr: {
    accesSurDemande: "« Se connecter » s'adresse aux personnes qui ont déjà un compte. Pour en obtenir un, demandez un accès : l'inscription libre n'est pas encore ouverte.",
    offreGratuite: "Une offre gratuite existe, sans durée déterminée : un suivi réduit et un seul contenu, livré une fois.",
    demanderAcces: "Demander un accès",
    demanderAccesAide: "Le lien ouvre un courriel : indiquez votre site et votre marché.",
    objetCourriel: "Demande d'accès à TextOS",
    choisirUneOffre: "Choisir une offre",
    dejaUnAcces: "Vous avez déjà un accès ? Connectez-vous et retrouvez cette offre dans votre espace :",
  },
  en: {
    accesSurDemande: "“Sign in” is for people who already have an account. To get one, request access: self-service sign-up is not open yet.",
    offreGratuite: "There is a free plan with no fixed end date: reduced tracking and a single piece of content, delivered once.",
    demanderAcces: "Request access",
    demanderAccesAide: "The link opens an email: tell us your site and your market.",
    objetCourriel: "TextOS access request",
    choisirUneOffre: "Choose a plan",
    dejaUnAcces: "Already have access? Sign in and find this plan in your workspace:",
  },
};
