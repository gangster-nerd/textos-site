// Entrée self-serve — le CTA qui mène du site public au produit (ENTRY-1, `entry-handoff@1`).
//
// AUTH-CONVERGENCE-0 §10 (textos-v0) : « Public site owns CTA + handoff URL only. Product
// `/auth/start` owns authentication. » Le site ne connaît donc qu'une URL de passage et une intention
// fermée (`measure`) ; il ne sait rien de l'identité, des organisations ni des routes internes.
//
// Pourquoi HORS du registre CTA : le registre gouverne des destinations INTERNES (une page du site,
// livrée, avec ses mentions) et refuse explicitement toute destination externe. Une entrée produit
// est externe par nature ; elle a donc sa propre porte, aussi stricte, et aucune exemption n'est
// ajoutée au registre.
//
// TROIS conditions, toutes requises, sinon rien n'est rendu (jamais de bouton grisé ni de « bientôt ») :
//   1. ÉLIGIBILITÉ PRODUIT — `selfServeCtaGate` sur le manifeste épinglé : `self-serve-onboarding`,
//      `authenticated-product-entry` et `ui-measurement-launch` sont `public_marketable` avec une
//      surface commerciale. C'est la décision de publication de Marc, côté produit ; le site ne
//      peut pas la prendre à sa place.
//   2. URL DE PASSAGE CONFIGURÉE — `PRODUCT_ENTRY_URL`, absolue, https, chemin EXACT `/auth/start`
//      (le contrat) ; sans requête ni fragment. C'est la bascule opérationnelle, par environnement.
//   3. CONVERSION NON COUPÉE — `CONVERSION_MODE=off` reste le coupe-circuit global de toute
//      proposition commerciale.
//
// L'attribution ajoutée est EXACTEMENT celle de `buildCtaAttributionHref` : le produit la valide
// tout ou rien et la journalise sans donnée personnelle.

import { buildCtaAttributionHref, type CtaAttributionPosition } from "@/lib/content-surface-engine/conversion/build-cta-attribution";
import type { SelfServeGateOutput } from "@/lib/commit-to-content/publishability";

import type { ContentLocale } from "@/lib/i18n/locales";

import type { ConversionMode } from "./conversion-config";

export const PRODUCT_ENTRY_VARIANT = "product_entry";
export const PRODUCT_ENTRY_COPY_VERSION = 1;
export const PRODUCT_ENTRY_PATH = "/auth/start";

export interface ProductEntryCopy {
  readonly title: string;
  readonly body: string;
  readonly primaryLabel: string;
  readonly disclaimer: string;
}

/**
 * COPY PUBLIQUE DE L'ENTRÉE PRODUIT, PAR LANGUE — ajouté le 20/12/2026, décision de Marc (`CTA`) :
 * « réconcilier langue, destination et promesse des appels à l'action ».
 *
 * CINQ PROFILS SUR SIX ONT RELEVÉ L'ANGLAIS DES CTA, indépendamment. La cause n'était pas un oubli
 * d'appel : c'était un objet UNIQUE, anglais, sans dimension de locale — la page française ne
 * pouvait donc pas servir autre chose. Le défaut était structurel, pas rédactionnel.
 *
 * AUCUNE PROMESSE DE PLUS QUE L'ANGLAIS. La version française ne traduit pas « first » : voir la
 * note ci-dessous. Tout le reste est la même phrase, dans l'autre langue — aucune affirmation
 * neuve n'entre par la traduction, ce qui serait une décision commerciale et non un portage.
 *
 * UNE ASYMÉTRIE ASSUMÉE : l'anglais dit « your first measurement », le français ne dit pas
 * « première ». Elle n'est pas une négligence, elle est le résultat d'une mesure.
 *
 * « Lancez votre première mesure » déclenche `superlative-first` de `lib/i18n/copy-guards.ts` —
 * son matcher normalise les accents, donc « première » y est lu « premier ». J'ai alors passé
 * l'anglais DÉJÀ LIVRÉ à la même garde : « Run your first measurement » la déclenche AUSSI.
 *
 * Deux lectures, et aucune n'est à moi :
 *   — soit la garde sur-détecte, et son exclusion (`first sentence|lines|step`) doit accueillir
 *     « first measurement », qui est l'ordinal de l'UTILISATEUR et non une antériorité de marché ;
 *   — soit la copie doit éviter ce mot, et l'anglais aussi.
 *
 * La copie anglaise reste donc INCHANGÉE — la modifier pour satisfaire une garde serait trancher
 * cette question à la place de Marc — et le français, qui s'écrit aujourd'hui, prend la
 * formulation qui ne la pose pas. Le constat est reporté, pas corrigé.
 *
 * (Et la garde n'est appliquée à AUCUNE de ces deux chaînes par un test : `copy-guards.ts` n'est
 * importé que par `tests/copy-guards.test.ts`, qui l'éprouve sur des chaînes littérales.
 * `tests/accueil-fr.test.ts:40` recopie à la main une partie des mêmes motifs pour l'accueil
 * français seul. Deux déclarations d'une même règle, et elles ne sont pas d'accord sur une
 * chaîne livrée. C'est un dossier à part, remonté à Marc.)
 */
export const PRODUCT_ENTRY_COPY: Readonly<Record<ContentLocale, ProductEntryCopy>> = {
  en: {
    // INCHANGÉE, mot pour mot, depuis la version livrée. Ce lot porte une dimension de locale, pas
    // une réécriture de la copie anglaise : la modifier serait une décision commerciale qui
    // appartient à Marc, et elle n'a pas été demandée.
    title: "Run your first measurement in TextOS",
    body:
      "Sign in with your email, describe your brand and approve the questions to observe. TextOS then measures how answer engines cite you on that panel.",
    primaryLabel: "Go to TextOS",
    disclaimer:
      "Nothing is measured before you approve the question panel. Results are observations on that panel, not a ranking.",
  },
  fr: {
    title: "Lancez une mesure dans TextOS",
    body:
      "Connectez-vous avec votre adresse, décrivez votre marque et approuvez les questions à observer. TextOS mesure ensuite comment les IA citent votre marque sur ce panel.",
    primaryLabel: "Aller à TextOS",
    disclaimer:
      "Rien n'est mesuré avant que vous approuviez le panel de questions. Les résultats sont des observations sur ce panel, pas un classement.",
  },
};

export type ProductEntryRefusal =
  | "conversion_off"
  /** Accès sur demande : la connexion existe, la création non. */
  | "entry_on_request"
  | "self_serve_not_published"
  | "entry_url_missing"
  | "entry_url_invalid";

export type ProductEntryDecision =
  | {
      readonly kind: "render";
      readonly href: string;
      /**
       * L'OFFRE EST-ELLE RÉELLEMENT TRANSPORTÉE JUSQU'AU PRODUIT ?
       *
       * `false` tant que le contrat ne la porte pas. Une surface qui veut écrire « Choisir cette
       * offre » DOIT lire ce drapeau : un bouton qui nomme une offre et l'abandonne en chemin est
       * la simulation qu'`ACQ10-05` interdit. Ce champ existe pour qu'on ne puisse pas l'écrire
       * par distraction.
       */
      readonly planCarried: boolean;
    }
  | { readonly kind: "none"; readonly reason: ProductEntryRefusal };

/** URL de passage valide : https absolue, chemin exact du contrat, sans requête ni fragment ni identifiants. */
export function parseProductEntryUrl(raw: string | undefined | null): URL | null {
  if (!raw || raw.trim() === "") return null;
  let url: URL;
  try {
    url = new URL(raw.trim());
  } catch {
    return null;
  }
  if (url.protocol !== "https:") return null;
  if (url.username || url.password) return null;
  if (url.pathname !== PRODUCT_ENTRY_PATH) return null;
  if (url.search || url.hash) return null;
  return url;
}

/**
 * Intention fermée du contrat `entry-handoff@1` : `measure` → nouvel espace, `sign_in` → espaces
 * existants, `choose_offer` → la page des offres, avec l'offre retenue.
 */
export type ProductEntryIntent = "measure" | "sign_in" | "choose_offer";

/**
 * ⚠ REMPLACÉ LE 27/12/2026 — le produit LIT désormais l'offre. Relu dans `textos-v0`, tronc `3ff4673de`,
 * `app/auth/start/_lib/handoff.ts` : intention `choose_offer`, paramètre **`offre`** (et non `plan`),
 * liste fermée des FAMILLES à prix (`essentiel`, `pro`, `agence`), conservée jusqu'à `/settings/plans`
 * après connexion. Ce qui suit est conservé comme histoire du 21/12.
 *
 * ─── LA CONSERVATION DE L'OFFRE CHOISIE — ce que le contrat porte, et ce qu'il ne porte pas ────
 *
 * `ACQ10-02` demande qu'un prospect qui choisit une offre sur la vitrine la retrouve à la
 * connexion. MESURÉ le 21/12/2026 sur la branche d'intégration du produit, lue par l'API GitHub et
 * NON dans le clone local, qui est superficiel :
 *
 *   app/auth/start/_lib/handoff.ts  —  params.get("intent")  ·  params.get("capability")
 *   occurrences de `plan`, `offer`, `tier`, `subscription` : 0
 *
 * **Le produit ne lit aujourd'hui AUCUN paramètre d'offre.** Émettre `&plan=pro` ne conserverait
 * donc rien : le produit l'ignorerait en silence, et le visiteur qui a cliqué « Choisir Pro »
 * arriverait sans Pro. Ce serait pire que de ne rien émettre — une page affirmerait porter un choix
 * qu'elle perd en chemin, ce qu'`ACQ10-05` interdit explicitement.
 *
 * CE QUE CE MODULE FAIT DONC. Il accepte un `planId`, le VALIDE contre le catalogue produit
 * épinglé — on ne peut pas proposer une offre qui n'existe pas — et ne l'émet QUE si le contrat
 * déclare le porter. Aujourd'hui `ENTRY_HANDOFF_CARRIES_PLAN` vaut `false`, l'URL émise est
 * exactement celle d'avant, et `planCarried` vaut `false` pour que la surface le sache.
 *
 * LE NOM EST FIGÉ, LE DRAPEAU RESTE FAUX — et la raison du produit est plus forte que la mienne.
 *
 * La lane A1 a publié son relevé le 21/12/2026 : la chaîne d'entrée lit NEUF paramètres — `intent`,
 * `capability`, `source`, `contentId`, `clusterId`, `ctaVariant`, `ctaVersion`, `position`,
 * `contentRevision` — et AUCUN d'offre, avec témoin positif (la même requête trouve 41 `plan` dans
 * `billing/catalog.ts`, donc elle sait chercher). Le nom à employer le jour venu est `plan`, dérivé
 * de `BILLING_PLANS` ; `offer`, `tier` et `subscription` n'existent nulle part.
 *
 * Et elle N'AJOUTE PAS la lecture, pour une raison que je n'avais pas :
 *
 *   « La porte d'organisation est fermée. Un prospect qui clique « Choisir Pro » n'ira ni aux
 *     offres ni au paiement — il lira que l'accès est sur invitation. Tant qu'elle est fermée,
 *     AUCUN comportement de réception ne tient sa promesse. »
 *
 * Je disais que le produit l'ignorerait en silence ; elle dit que même LU, il ne pourrait rien en
 * faire d'honnête. Le drapeau reste donc `false`, et ce n'est plus seulement « le produit ne lit
 * pas » : c'est « il n'y a rien d'honnête à faire de cette information aujourd'hui ».
 *
 * CE QUE LE PARAMÈTRE DÉCLENCHERA — pré-sélectionner, porter jusqu'au paiement, ou ignorer — est
 * une décision produit qui appartient à Marc. Personne ne la prend ici.
 */
export const ENTRY_HANDOFF_CARRIES_PLAN = true;

/** Le nom du paramètre, tel que le produit le lit (`CHOSEN_OFFER_PARAM`). Émis avec `choose_offer` seulement. */
export const ENTRY_HANDOFF_PLAN_PARAM = "offre";

/** Le nom du paramètre de langue, tel que le produit le lit (`CARRIED_LOCALE_PARAM`) ; valeurs `fr` ou `en`. */
export const ENTRY_HANDOFF_LOCALE_PARAM = "lang";

/** Les familles d'offres que le produit sait retenir : celles qui ont un prix, jamais l'offre gratuite. */
export const CHOOSEABLE_OFFER_IDS = ["essentiel", "pro", "agence"] as const;

/**
 * ─── LA CONDITION D'ACCÈS, ANNONCÉE AVANT LE CLIC ──────────────────────────────────────────────
 *
 * CE QUI N'ALLAIT PAS, mesuré le 23/12/2026 par deux lanes indépendantes. La vitrine portait trois
 * appels à l'action inconditionnels — « Lancer une mesure », « Aller à TextOS », « Se connecter » —
 * et aucune occurrence de « invitation », « liste d'attente » ou « sur demande ». Au clic suivant,
 * le produit répondait : « La création libre d'organisation n'est pas ouverte : un accès à TextOS
 * vous sera ouvert sur invitation. »
 *
 * **Un prospect lisait une promesse de mesure et apprenait à l'écran d'après qu'il ne pouvait pas
 * entrer.** Ce dépôt le SAVAIT depuis le 21/12 — c'est écrit plus haut, dans la raison pour
 * laquelle `ENTRY_HANDOFF_CARRIES_PLAN` reste `false` : « il lira que l'accès est sur invitation ».
 * Le fait était documenté et jamais servi.
 *
 * DÉCISION DE MARC, 23/12 : « Annonce explicitement la condition d'accès sur invitation, en
 * français et en anglais, AVANT LE CLIC. Cette restriction est TRANSITOIRE et ne doit pas empêcher
 * les rapporteurs autorisés de tester le parcours commercial de bout en bout. »
 *
 * ─── POURQUOI UN DRAPEAU ÉPINGLÉ, ET NON UNE LECTURE ───────────────────────────────────────────
 *
 * La porte est `TEXTOS_PUBLIC_ORGANIZATION_CREATION`, un réglage du PRODUIT. Ce dépôt ne le lit
 * pas et ne peut pas le lire : il construit un export statique, et la valeur vit dans un autre
 * dépôt et un autre déploiement. Inventer une lecture serait pire que de déclarer — on croirait la
 * phrase asservie au réel alors qu'elle ne le serait pas.
 *
 * Elle est donc DÉCLARÉE, et `tests/condition-acces-invitation.test.ts` force le passage ici le
 * jour où la porte s'ouvre : la phrase disparaît en basculant ce booléen, pas en retrouvant les
 * trois endroits où elle est rendue.
 *
 * ─── CE QUE LA PHRASE DOIT DIRE, ET CE QU'ELLE NE DOIT PAS ─────────────────────────────────────
 *
 * « TRANSITOIRE » EST À ÉCRIRE COMME TEL. Une phrase qui laisserait croire que TextOS est fermé
 * par nature serait aussi fausse, dans l'autre sens, que la promesse d'aujourd'hui. D'où
 * « aujourd'hui » et « for now » : l'état présent, sans promettre une date que personne n'a.
 *
 * Et elle emprunte le verbe du produit — « s'ouvre sur invitation », « un accès vous sera OUVERT
 * sur invitation » — plutôt que « réservé », qui dirait une exclusivité que personne n'a décidée.
 */
// BASCULÉ LE 27/12/2026 — Marc a demandé de PRÉPARER l'inscription gratuite ouverte au public. Ce commit ne s'intègre
// et ne se publie qu'avec l'ouverture réelle côté produit (création libre + admission de tous), sur son second accord :
// publié avant, il tairait une condition encore vraie.
export const ACCES_PRODUIT_SUR_INVITATION: boolean = false;

/**
 * LA PHRASE, ÉCRITE PAR MARC — et la mienne disait plus large que le réel.
 *
 * J'avais proposé « Aujourd'hui, l'accès à TextOS s'ouvre sur invitation. » Marc l'a réécrite, et
 * un rapporteur avait trouvé pourquoi en testant le parcours : un lien de connexion part et EST
 * LIVRÉ à une adresse quelconque. Ce n'est pas l'accès qui est fermé.
 *
 * VÉRIFIÉ À LA SOURCE DU PRODUIT, dans l'en-tête de `src/server/legal/signup-allowlist.ts`, et non
 * repris d'un relais :
 *
 *   « `TEXTOS_PUBLIC_ORGANIZATION_CREATION` (voie F, 14/11/2026) : la PORTE globale, fermée par
 *     défaut, qui ferme LA CRÉATION LIBRE pour TOUT LE MONDE avec son propre message (« un accès
 *     vous sera ouvert sur invitation »). »
 *
 * **Ce qui est fermé, c'est la création d'un espace. Pas l'accès, pas la connexion.** Ma phrase
 * annonçait une restriction plus large que celle qui s'applique — un acheteur qui teste avec sa
 * propre adresse entre, et la rareté annoncée se retourne alors contre le vendeur.
 *
 * C'est la même forme que mes autres fautes du jour, à l'envers : un énoncé dont la PORTÉE dépasse
 * ce qu'il mesure. Ici ce n'était pas une requête trop étroite, c'était une phrase trop large.
 *
 * (Couverture non exhaustive, et je le dis : la garde existe et elle est consommée par l'écran
 * d'onboarding et le provisionnement. Que TOUS les chemins de création en dépendent n'est pas
 * tracé. La formulation est soutenue par la mesure, pas démontrée par elle.)
 *
 * LES APOSTROPHES SONT TYPOGRAPHIQUES, et c'est un défaut que j'avais introduit. Mesuré sur mon
 * propre export : `out/index.html` portait 38 apostrophes `’` et exactement 3 `'`, les trois dans
 * ma phrase. Marc en écrit une — « d'un nouvel espace » — ; il a écrit un texte, pas un encodage.
 */
export const PRODUCT_ACCESS_CONDITION: Readonly<Record<ContentLocale, string>> = {
  fr: "La création d’un nouvel espace TextOS se fait actuellement sur invitation.",
  en: "Creating a new TextOS workspace currently requires an invitation.",
};

/**
 * La condition à servir, ou `null` quand la porte est ouverte.
 *
 * UN SEUL POINT DE DÉCISION pour les deux placements d'entrée. Les recopier séparément serait la
 * faute que ce dépôt corrige partout ailleurs : deux déclarations qu'aucun test ne compare.
 */
export function conditionAccesProduit(locale: ContentLocale): string | null {
  return ACCES_PRODUIT_SUR_INVITATION ? PRODUCT_ACCESS_CONDITION[locale] : null;
}

/**
 * ELLE N'EST PAS RENDUE SOUS « Se connecter », ET C'EST UN CHOIX, PAS UN OUBLI.
 *
 * `productSignInForHeader` porte l'intention `sign_in` — « vers les espaces EXISTANTS ». Quelqu'un
 * qui se connecte a déjà son accès ; lui annoncer que l'accès est sur invitation serait faux pour
 * lui. L'écart que Marc ferme est celui entre une PROMESSE DE MESURE et le mur qui suit, et un
 * lien de connexion ne promet pas de mesure.
 *
 * Les trois placements visent pourtant la même URL. Si Marc veut la phrase aussi sous l'en-tête,
 * c'est une ligne — mais c'est sa décision, et elle est posée ici pour qu'elle soit visible.
 */
export const CONDITION_ABSENTE_DE_LA_CONNEXION = "sign_in : l'accès existe déjà pour qui s'y connecte";

/** Libellés des placements secondaires (haut de page, en-tête) — même porte, aucune promesse de plus. */
export const PRODUCT_ENTRY_HERO_LABEL: Readonly<Record<ContentLocale, string>> = {
  en: "Run a measurement",
  fr: "Lancer une mesure",
};
export const PRODUCT_SIGN_IN_LABEL: Readonly<Record<ContentLocale, string>> = {
  en: "Sign in",
  fr: "Se connecter",
};

export function decideProductEntry(input: {
  readonly mode: ConversionMode;
  readonly intent?: ProductEntryIntent;
  readonly gate: Pick<SelfServeGateOutput, "eligible">;
  readonly entryUrl: string | undefined | null;
  readonly contentId: string;
  readonly position: CtaAttributionPosition;
  /**
   * L'offre choisie sur la vitrine. Elle doit exister au catalogue produit épinglé : un
   * identifiant inconnu est IGNORÉ plutôt que transmis, parce qu'une offre inventée serait une
   * promesse de plus, pas une donnée de moins.
   */
  readonly planId?: string;
  /** `ACQ10-12` : la langue de la page, lue par le produit jusqu'à l'écran de connexion. */
  readonly locale: ContentLocale;
  /** Les identifiants d'offres que le catalogue épinglé porte. Injectés pour rester éprouvable. */
  readonly knownPlanIds?: readonly string[];
}): ProductEntryDecision {
  if (input.mode === "off") return { kind: "none", reason: "conversion_off" };
  // ACCÈS SUR DEMANDE : une porte qui ne s'ouvre pas ne se montre pas. Seules restent les intentions
  // utiles à un compte déjà admis.
  if (input.mode === "sign_in" && (input.intent ?? "measure") === "measure")
    return { kind: "none", reason: "entry_on_request" };
  if (!input.gate.eligible) return { kind: "none", reason: "self_serve_not_published" };
  if (!input.entryUrl || input.entryUrl.trim() === "") return { kind: "none", reason: "entry_url_missing" };
  const url = parseProductEntryUrl(input.entryUrl);
  if (url === null) return { kind: "none", reason: "entry_url_invalid" };
  // L'offre n'est retenue que si elle EXISTE au catalogue. Un identifiant inconnu ne voyage pas :
  // il serait soit ignoré par le produit, soit — pire — accepté comme une offre qui n'existe pas.
  const planConnu =
    input.planId !== undefined &&
    input.planId.trim() !== "" &&
    (input.knownPlanIds ?? []).includes(input.planId);
  const planCarried = ENTRY_HANDOFF_CARRIES_PLAN && input.intent === "choose_offer" && planConnu;
  const suffixePlan = planCarried
    ? `&${ENTRY_HANDOFF_PLAN_PARAM}=${encodeURIComponent(input.planId!)}`
    : "";

  return {
    kind: "render",
    planCarried,
    href: buildCtaAttributionHref({
      destination: `${url.origin}${PRODUCT_ENTRY_PATH}?intent=${input.intent ?? "measure"}${suffixePlan}&${ENTRY_HANDOFF_LOCALE_PARAM}=${input.locale}`,
      contentId: input.contentId,
      ctaVariant: PRODUCT_ENTRY_VARIANT,
      ctaVersion: PRODUCT_ENTRY_COPY_VERSION,
      position: input.position,
      contentRevision: 0,
    }),
  };
}
