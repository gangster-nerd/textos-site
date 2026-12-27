// CE QUE L'ACHETEUR LIT AVANT DE SOUSCRIRE — `REMBOURSEMENT`, `MULTI`.
//
// TEXTES VALIDÉS PAR MARC le 27/12/2026, dans les deux langues. Ils se changent avec son accord.
//
// AUCUNE RÈGLE NOUVELLE. Chaque phrase d'`avant` reformule une clause en vigueur, nommée dans `source`
// et relue par `tests/avant-de-souscrire.test.ts` contre `legal/cgv.md`. Une phrase sans clause ne
// s'ajoute pas ici : la vitrine ne crée pas d'obligation.
//
// TROIS ENTREPRISES DANS PRO : Marc a retiré la limite « d'une même marque » le 27/12/2026. L'annexe
// n'a jamais porté cette réserve.
import type { ContentLocale } from "./locales";

export interface PhraseSourcee {
  readonly texte: string;
  /** Article des conditions générales. */
  readonly source: string;
}

interface OffrePourPlusieurs {
  readonly offre: string;
  readonly espaces: string;
  readonly mensuel: number;
  readonly annuel: number;
}

export interface SouscriptionCopy {
  readonly titreAvant: string;
  readonly avant: readonly PhraseSourcee[];
  readonly lienCgv: string;
  readonly titrePlusieurs: string;
  readonly trois: (o: OffrePourPlusieurs) => string;
  readonly huit: (o: OffrePourPlusieurs) => string;
  readonly quotasPartages: string;
}

/** Espace insécable avant « € » : un montant ne se coupe pas en fin de ligne. */
const fr = (n: number) => `${n.toLocaleString("fr-FR")}\u00a0€`;
const en = (n: number) => `€${n.toLocaleString("en-US")}`;

export const SOUSCRIPTION_COPY: Readonly<Record<ContentLocale, SouscriptionCopy>> = {
  fr: {
    titreAvant: "Avant de souscrire",
    avant: [
      { texte: "Un abonnement est conclu pour un mois ou un an, selon votre choix, et se renouvelle automatiquement.", source: "11.2" },
      { texte: "Vous pouvez le résilier à tout moment, depuis votre espace ou par courriel. La résiliation prend effet à la fin de la période en cours, puis votre compte revient à l'offre gratuite.", source: "11.2" },
      { texte: "Les sommes déjà payées ne sont pas remboursées, sauf lorsque la loi l'impose.", source: "10.5" },
      { texte: "Aucun dépassement n'est facturé.", source: "9.2" },
      { texte: "Une hausse de prix vous est notifiée au moins trente jours avant votre renouvellement, et ne s'applique qu'à partir de celui-ci.", source: "9.5" },
    ],
    lienCgv: "Lire les conditions générales",
    titrePlusieurs: "Vous suivez plusieurs entreprises ?",
    trois: (o) => `Trois entreprises tiennent dans ${o.offre}, pour ${fr(o.mensuel)} par mois.`,
    huit: (o) =>
      `L'offre ${o.offre} comprend ${o.espaces} espaces de mesure. Huit entreprises y tiennent, pour ${fr(o.mensuel)} par mois ou ${fr(o.annuel)} par an, sans option à ajouter.`,
    quotasPartages: "Les quantités de suivi et de contenus sont celles de l'offre : elles se partagent entre vos espaces.",
  },
  en: {
    titreAvant: "Before you subscribe",
    avant: [
      { texte: "A subscription runs for one month or one year, as you choose, and renews automatically.", source: "11.2" },
      { texte: "You may terminate it at any time, from your workspace or by email. Termination takes effect at the end of the current term, and your account then returns to the free plan.", source: "11.2" },
      { texte: "Amounts already paid are not refunded, except where the law requires it.", source: "10.5" },
      { texte: "No overage is billed.", source: "9.2" },
      { texte: "A price increase is notified at least thirty days before your renewal, and applies only from that renewal.", source: "9.5" },
    ],
    lienCgv: "Read the terms (in French)",
    titrePlusieurs: "Tracking several companies?",
    trois: (o) => `Three companies fit in ${o.offre}, for ${en(o.mensuel)} per month.`,
    huit: (o) =>
      `The ${o.offre} plan includes ${o.espaces} measurement workspaces. Eight companies fit, for ${en(o.mensuel)} per month or ${en(o.annuel)} per year, with no option to add.`,
    quotasPartages: "Tracking and content quantities belong to the plan: your workspaces share them.",
  },
};
