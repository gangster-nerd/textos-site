/**
 * LES LIBELLÉS DE L'ÉCRAN DES MODALITÉS — et rien d'autre.
 *
 * `MODALITES` : rendre « les quotas commerciaux intelligibles AVANT engagement », avec
 * EXCLUSIVEMENT les conditions effectivement établies et AUCUNE obligation commerciale nouvelle.
 *
 * ─── CE FICHIER NE PORTE AUCUN NOMBRE ──────────────────────────────────────────────────────────
 *
 * Les quantités, les périodicités, la durée, la carte et les sorties viennent de
 * `product-catalog/textos-v0.offer-comparison.json`, projection épinglée du produit
 * (`306ec108c`), chargée et vérifiée par `lib/config/modalites-produit.ts`. Une surface qui
 * choisirait un nombre créerait la seconde déclaration du même fait — la faute que ce dépôt retire
 * depuis deux jours.
 *
 * ─── LE VOCABULAIRE FRANÇAIS VIENT DU CONTRAT, PAS DE MOI ──────────────────────────────────────
 *
 * `legal/offres-et-tarifs.md` nomme déjà les cinq compteurs — « Contenus livrés », « Espaces de
 * mesure », « Clés API actives », « unités de suivi », « invocations de l'API » — et il explique
 * déjà le régime d'allocation : « Les Espaces de mesure et les Clés API actives sont des
 * allocations : elles ne se consomment pas ». Ces termes sont REPRIS. Inventer un vocabulaire
 * parallèle à celui d'un document qui engage en créerait un second, et c'est le document qui
 * ferait foi.
 *
 * L'anglais, lui, est nouveau : l'annexe est française et le dit elle-même.
 *
 * ─── TROIS COLONNES, ET LA TROISIÈME EST « PRO », PAS « PAYANT » ───────────────────────────────
 *
 * La projection donne `paid` avec `planId: "pro"`. L'écrire « abonnement payant » ferait croire que
 * ces nombres valent pour Essentiel et Agence — ce que l'annexe dément : 5 contenus par mois pour
 * Essentiel, 20 pour Pro, 50 pour Agence. **Une colonne mal nommée est un overclaim silencieux.**
 */

import type { ContentLocale } from "./locales";
import type { GenreOffre, Regime } from "@/lib/config/modalites-produit";

/**
 * L'ORDRE DE LECTURE DES COMPTEURS — celui de l'annexe contractuelle, pas celui de la donnée.
 *
 * La projection les sérialise dans l'ordre ALPHABÉTIQUE de leurs identifiants anglais
 * (`api_invocations` d'abord), ce qui n'est pas une intention produit mais un artefact de
 * sérialisation. « La donnée décide » aurait été un bon principe s'il avait décidé quelque chose ;
 * ici il met en tête le compteur qui intéresse le moins un prospect, et `MODALITES` demande des
 * quotas INTELLIGIBLES.
 *
 * L'ordre retenu est donc celui du tableau de `legal/offres-et-tarifs.md` — suivi, contenus,
 * espaces, clés — c'est-à-dire l'ordre qu'un document qui engage s'est déjà donné. Les invocations
 * de l'API ferment la marche : l'annexe ne les met pas au tableau, elle les traite en prose comme
 * une limite technique.
 *
 * Un compteur absent de cette liste est rendu quand même, à la fin : une surface qui tairait un
 * quota parce qu'il est nouveau serait pire qu'une surface mal ordonnée.
 */
export const ORDRE_COMPTEURS: readonly string[] = [
  "tracking_units",
  "delivered_contents",
  "workspaces",
  "api_keys",
  "api_invocations",
];

export interface ModalitesCopy {
  readonly titre: string;
  /** Une phrase, factuelle, qui dit ce que le tableau est. Elle ne vend rien. */
  readonly chapeau: string;
  readonly enTeteLigne: string;
  readonly colonnes: Readonly<Record<GenreOffre, string>>;
  /** Les cinq compteurs, par identifiant du produit. */
  readonly compteurs: Readonly<Record<string, string>>;
  /** Comment se lit chaque régime. Jamais déduit d'un libellé : lu dans la donnée. */
  readonly regimes: Readonly<Record<Regime, string>>;
  readonly ligneDuree: string;
  readonly ligneCarte: string;
  readonly ligneSortie: string;
  readonly oui: string;
  readonly non: string;
  /** Ce qu'on affiche quand le produit ne l'a pas établi. Jamais « aucune ». */
  readonly nonEtabli: string;
  readonly jours: string;
  /** La sortie de l'essai, dont la cible est lue dans la projection. */
  readonly retombeSur: (offre: string) => string;
  readonly sansObjet: string;
}

const FR: ModalitesCopy = {
  // LE TITRE ANNONÇAIT « CHAQUE OFFRE » ET LE TABLEAU EN COUVRE UNE SUR QUATRE.
  //
  // Mesuré sur l'export : ses colonnes sont Découverte, Essai Pro et Pro. Essentiel (89 €) et
  // Agence (690 €) n'y figurent pas — deux offres VENDUES, dont l'écart de 601 € par mois tient
  // à des quantités que ce tableau ne montre pas.
  //
  // ET L'ESSAI N'EST PAS UNE OFFRE. Le présenter en colonne, entre une offre gratuite et une
  // offre payante, lui donne le même rang qu'elles alors qu'il dure quatorze jours et retombe.
  // Le titre le nomme donc « essai », et les lignes « Durée », « Carte bancaire demandée » et
  // « À la fin » montrent bien que ce tableau compare un PARCOURS, pas un catalogue.
  //
  // Ce que ce lot ne fait PAS : inventer les colonnes manquantes. Les quantités d'Essentiel et
  // d'Agence existent dans `OFFRES`, mais cinq des huit lignes de ce tableau — clés API,
  // invocations, durée, carte, sortie — n'ont aucune source côté site pour ces deux offres. Les
  // écrire serait les inventer. Le comparatif complet des quatre offres vendues est un lot à
  // part, qui attend sa source.
  titre: "Découverte, essai et Pro : ce que comprend chacun",
  chapeau:
    "Les quantités ci-dessous sont celles du catalogue du produit. Leur périodicité est indiquée à côté de chaque nombre. Les quatre offres vendues sont comparées dans l'annexe « Offres et tarifs ».",
  enTeteLigne: "Compteur",
  colonnes: {
    discovery: "Découverte",
    trial: "Essai Pro",
    paid: "Pro",
  },
  // Repris de `legal/offres-et-tarifs.md`, qui les définit et qui engage.
  compteurs: {
    workspaces: "Espaces de mesure",
    tracking_units: "Unités de suivi",
    delivered_contents: "Contenus livrés",
    api_invocations: "Invocations de l'API et du serveur MCP",
    api_keys: "Clés API actives",
  },
  regimes: {
    monthly: "par mois",
    // Le mot de l'annexe, et sa raison : « elles ne se consomment pas ».
    allowance: "en simultané",
    once: "une seule fois, sans renouvellement",
    once_for_trial: "pour toute la durée de l'essai",
  },
  ligneDuree: "Durée",
  ligneCarte: "Carte bancaire demandée",
  ligneSortie: "À la fin",
  oui: "Oui",
  non: "Non",
  nonEtabli: "Non établi à ce jour",
  jours: "jours",
  retombeSur: (offre) => `Retour à l'offre ${offre}`,
  sansObjet: "—",
};

const EN: ModalitesCopy = {
  // « Découverte » GARDE SON NOM FRANÇAIS, ici comme dans le tableau : c'est le nom que
  // l'annexe contractuelle lui donne, et le lot du 22/12 a retiré « Discovery » pour cette
  // raison. Un titre qui le retraduirait rouvrirait le défaut que ce même titre corrige.
  titre: "Découverte, trial and Pro: what each one includes",
  chapeau:
    "The quantities below come from the product catalogue. Each number is shown with the period it applies to. The four sold plans are compared in the “Offres et tarifs” annexe (in French).",
  enTeteLigne: "Counter",
  colonnes: {
    // « DÉCOUVERTE » ET NON « DISCOVERY », et ce n'est pas un oubli de traduction.
    //
    // Le jeu français porte, plus haut, le commentaire qui décide : « Repris de
    // `legal/offres-et-tarifs.md`, qui les définit et QUI ENGAGE. » Un nom d'offre est un objet
    // contractuel, pas de la copy.
    //
    // Mesuré sur l'annexe servie : Découverte 4 fois, Essentiel 2, Agence 4. « Discovery » n'y
    // figure PAS, ni dans les CGV. Et la page anglaise nomme elle-même l'offre « Découverte »
    // dans son tableau des offres, deux tableaux plus haut, sur la même page.
    //
    // Un lecteur anglophone voyait donc le même plan sous deux noms, dont l'un n'a aucune
    // existence contractuelle. Ce n'est pas une incohérence de surface : c'est une page
    // commerciale qui désigne un objet du contrat par un nom que le contrat ne connaît pas.
    //
    // Les autres offres n'avaient pas ce défaut — Essentiel, Pro, Agence et Pack Conquête
    // restent français sur la page anglaise, par la même règle.
    discovery: "Découverte",
    // « Pro trial » RESTE traduit : l'essai est un ÉTAT de l'abonnement, pas une offre vendue.
    // Il ne figure dans aucun des deux documents contractuels, donc rien ne l'y attache.
    trial: "Pro trial",
    paid: "Pro",
  },
  compteurs: {
    workspaces: "Measurement workspaces",
    tracking_units: "Tracking units",
    delivered_contents: "Delivered contents",
    api_invocations: "API and MCP server calls",
    api_keys: "Active API keys",
  },
  regimes: {
    monthly: "per month",
    allowance: "at a time",
    once: "once, not renewed",
    once_for_trial: "for the whole trial",
  },
  ligneDuree: "Duration",
  ligneCarte: "Card required",
  ligneSortie: "At the end",
  oui: "Yes",
  non: "No",
  nonEtabli: "Not established yet",
  jours: "days",
  retombeSur: (offre) => `Back to the ${offre} plan`,
  sansObjet: "—",
};

export const MODALITES_COPY: Readonly<Record<ContentLocale, ModalitesCopy>> = { fr: FR, en: EN };
