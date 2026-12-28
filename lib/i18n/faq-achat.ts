// LES QUATRE QUESTIONS D'UN ACHETEUR — `ACQ10-10` : moteur couvert, limites, coût, conditions de l'essai.
//
// Aucune réponse n'est une affirmation neuve : chacune reprend un document DÉJÀ publié et porte ses
// `preuves`, des extraits que `tests/faq-achat.test.ts` recherche mot pour mot dans l'annexe. Si
// l'annexe change, la garde rougit avant que la FAQ ne mente.
//
// Aucun plafond chiffré : les quantités restent sur la page des tarifs et dans l'annexe.
import type { ContentLocale } from "./locales";

export interface QuestionAchat {
  readonly id: "moteur" | "limites" | "cout" | "essai";
  readonly question: string;
  readonly reponse: string;
  readonly preuves: readonly string[];
}

export interface FaqAchatCopy {
  readonly titrePage: string;
  readonly description: string;
  readonly titre: string;
  readonly questions: readonly QuestionAchat[];
  readonly voirTarifs: string;
}

const PREUVES = {
  moteur: ["**Ce qui est dû aujourd'hui porte donc sur Perplexity.**"],
  limites: ["**Aucun résultat de présence, de citation, de trafic ou de chiffre d'affaires n'est garanti**", "**aucun dépassement n'est facturé**", "la fonction concernée s'arrête jusqu'au renouvellement du quota", "| Contenus livrés | 1, une seule fois |", "Les recharges sont réservées aux offres payantes. Elles ne sont pas proposées à l'offre Découverte."],
  cout: ["Tous les montants sont en euros, hors taxes.", "Le service ne devient jamais payant sans souscription expresse du Client"],
  essai: ["n'a pas de durée déterminée", "1, une seule fois", "| Prix mensuel | gratuit |", "sans passage payant automatique"],
} as const;

/** Où vit la FAQ dans chaque langue. */
export const FAQ_PAR_LOCALE: Readonly<Record<ContentLocale, string>> = { fr: "/questions-frequentes", en: "/faq" };

export const FAQ_ACHAT: Readonly<Record<ContentLocale, FaqAchatCopy>> = {
  fr: {
    titrePage: "Questions fréquentes",
    description: "Le moteur mesuré, les limites, le coût et l'offre gratuite de TextOS.",
    titre: "Avant de choisir",
    voirTarifs: "Voir les quantités et les prix de chaque offre",
    questions: [
      {
        id: "moteur",
        question: "Quel moteur de réponse est mesuré ?",
        reponse:
          "Perplexity, et lui seul aujourd'hui. Les autres ne seront nommés qu'une fois leur capture vérifiée.",
        preuves: PREUVES.moteur,
      },
      {
        id: "limites",
        question: "Quelles sont les limites ?",
        reponse:
          "Chaque offre a ses quantités. Quand une quantité mensuelle est épuisée, la fonction concernée s'arrête jusqu'au renouvellement. Les offres payantes peuvent aussi acheter une recharge. Le contenu de l'offre gratuite n'est livré qu'une fois : il ne se renouvelle pas et ne se recharge pas. Aucun dépassement n'est facturé. TextOS mesure ce que les réponses montrent : il ne garantit pas que votre marque sera citée.",
        preuves: PREUVES.limites,
      },
      {
        id: "cout",
        question: "Combien cela coûte-t-il ?",
        reponse:
          "Une offre gratuite, et trois offres payantes au mois ou à l'année. Les prix sont en euros, hors taxes. Le service ne devient jamais payant sans souscription de votre part.",
        preuves: PREUVES.cout,
      },
      {
        id: "essai",
        question: "Que comprend l'offre gratuite ?",
        reponse:
          "L'offre Découverte est gratuite et sans durée déterminée. Elle comprend un suivi réduit et un seul contenu, livré une fois. Un essai d'une offre payante peut aussi vous être proposé : il se termine sans passage payant automatique.",
        preuves: PREUVES.essai,
      },
    ],
  },
  en: {
    titrePage: "FAQ",
    description: "The engine measured, the limits, the cost and the free plan.",
    titre: "Before you choose",
    voirTarifs: "See the allowances and price of each plan",
    questions: [
      {
        id: "moteur",
        question: "Which answer engine is measured?",
        reponse:
          "Perplexity, and only Perplexity today. Others are named here only once their capture is verified.",
        preuves: PREUVES.moteur,
      },
      {
        id: "limites",
        question: "What are the limits?",
        reponse:
          "Each plan has its own allowances. When a monthly allowance runs out, that function stops until it renews. Paid plans can also buy a top-up. The free plan's piece of content is delivered once: it does not renew and cannot be topped up. No overage is ever billed. TextOS measures what answers show: it does not guarantee that your brand will be cited.",
        preuves: PREUVES.limites,
      },
      {
        id: "cout",
        question: "How much does it cost?",
        reponse:
          "One free plan, and three paid plans billed monthly or yearly. Prices are in euros, excluding tax. The service never becomes paid unless you subscribe.",
        preuves: PREUVES.cout,
      },
      {
        id: "essai",
        question: "What does the free plan include?",
        reponse:
          "The Découverte plan is free, with no fixed end date. It includes reduced tracking and a single piece of content, delivered once. You may also be offered a trial of a paid plan: it ends without any automatic charge.",
        preuves: PREUVES.essai,
      },
    ],
  },
};
