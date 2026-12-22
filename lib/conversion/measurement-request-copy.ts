// Copy du parcours de conversion — SOURCE FERMÉE, versionnée, validée par Zod au chargement.
//
// Raison d'être : la gouvernance ne peut pas s'arrêter à la copy du CTA. Si le texte du formulaire,
// l'avertissement du champ libre et surtout la page de confirmation vivaient chez le fournisseur,
// ils seraient hors de tout gate — et une confirmation trop enthousiaste y promettrait exactement
// ce que le CTA refuse. Le sous-traitant ne reçoit que la soumission ; il ne possède pas le
// parcours éditorial.
//
// Le contenu Markdown ne peut rien modifier ici : aucun champ de frontmatter ne s'y injecte.

import { z } from "zod";

import { CONTENT_LOCALES, type ContentLocale } from "@/lib/i18n/locales";

/** Toute évolution de la copy publique change cette version (traçabilité de l'attribution). */
export const MEASUREMENT_REQUEST_COPY_VERSION = "measurement-request-copy@3";

const NonEmpty = z.string().trim().min(1);

/**
 * UN TEXTE DU PARCOURS PORTE TOUTES LES LANGUES DU SITE — même forme que `cta-registry.ts`, et
 * pour la même raison : un visiteur français qui clique un CTA français ne doit pas trouver un
 * formulaire anglais. La forme suit `CONTENT_LOCALES` au lieu de la recopier, donc une troisième
 * langue invalidera chaque champ tant qu'il n'est pas traduit.
 *
 * `NonEmpty` s'applique PAR LANGUE : une clé présente mais vide est refusée au chargement, parce
 * qu'un label vide est un champ de formulaire sans nom, pas une traduction en attente.
 */
const Localised = z
  .object(
    Object.fromEntries(CONTENT_LOCALES.map((l) => [l, NonEmpty])) as Record<
      ContentLocale,
      typeof NonEmpty
    >,
  )
  .strict();

export const MeasurementRequestCopySchema = z
  .object({
    version: z.literal(MEASUREMENT_REQUEST_COPY_VERSION),
    form: z
      .object({
        title: Localised,
        intro: Localised,
        fieldLabel: Localised,
        fieldHelp: Localised,
        emailLabel: Localised,
        emailHelp: Localised,
        brandLabel: Localised,
        brandHelp: Localised,
        warning: Localised,
        submitLabel: Localised,
        errorMessage: Localised,
        unavailableMessage: Localised,
        unavailableNextTitle: Localised,
        addQuestionLabel: Localised,
        removeQuestionLabel: Localised,
        emptyQuestionError: Localised,
      })
      .strict(),
    confirmation: z.object({ title: Localised, body: Localised }).strict(),
  })
  .strict();

export type MeasurementRequestCopy = z.infer<typeof MeasurementRequestCopySchema>;

const RAW = {
  version: MEASUREMENT_REQUEST_COPY_VERSION,
  form: {
    // HD-1 (SITE-R1-HUMAN-DECISIONS-AND-PREVIEW-1) : titre aligné sur le libellé du CTA
    // ("Request a measurement", cta-registry.ts) — la formulation longue "Request an Authority
    // Presence measurement" restait au singulier ce qu'on peut nommer en prose explicative, jamais
    // ce que le bouton promet. Un visiteur qui clique le CTA doit retrouver EXACTEMENT sa promesse
    // sur la page qui s'ouvre, pas une reformulation plus verbeuse.
    // L'ANGLAIS EST REPRIS MOT POUR MOT. Le français emploie les mêmes termes que le registre
    // CTA — « Demander une mesure » y est déjà le libellé du bouton — parce qu'un visiteur doit
    // retrouver EXACTEMENT sa promesse sur la page qui s'ouvre, dans sa langue comme dans l'autre.
    title: { en: "Request a measurement", fr: "Demander une mesure" },
    intro: {
      en: "Provide the context needed to review a potential Authority Presence measurement. Scope and delivery are handled manually while TextOS is in active development.",
      fr: "Donnez le contexte nécessaire à l'examen d'une mesure de présence d'autorité. Le périmètre et la livraison sont traités manuellement tant que TextOS est en développement actif.",
    },
    // Champ central : la question acheteur. C'est la matière d'un panel de requêtes. Jusqu'à dix
    // questions, transmises comme autant de valeurs `buyer_questions` — jamais concatenées, pour
    // que le sous-traitant reçoive le panel tel qu'il a été saisi, pas une seule chaîne à ré-analyser.
    fieldLabel: {
      en: "What questions do your buyers ask? (up to 10)",
      fr: "Quelles questions vos acheteurs posent-ils ? (jusqu'à 10)",
    },
    fieldHelp: {
      en: "Share the questions buyers use when comparing brands, products or providers in your market.",
      fr: "Indiquez les questions que les acheteurs emploient pour comparer les marques, produits ou prestataires de votre marché.",
    },
    addQuestionLabel: { en: "Add another question", fr: "Ajouter une question" },
    removeQuestionLabel: { en: "Remove this question", fr: "Retirer cette question" },
    emptyQuestionError: { en: "This question can't be empty.", fr: "Cette question ne peut pas être vide." },
    emailLabel: { en: "Work email", fr: "Adresse professionnelle" },
    emailHelp: {
      en: "Used only to contact you about this request.",
      fr: "Utilisée uniquement pour vous contacter au sujet de cette demande.",
    },
    brandLabel: { en: "Brand or domain", fr: "Marque ou domaine" },
    brandHelp: {
      en: "The brand whose authority presence would be measured.",
      fr: "La marque dont la présence d'autorité serait mesurée.",
    },
    // Avertissement OBLIGATOIRE sur le champ libre : l'origine est publiquement accessible et le
    // formulaire transite par un sous-traitant.
    warning: {
      en: "Do not include confidential, personal or sensitive information.",
      fr: "N'indiquez aucune information confidentielle, personnelle ou sensible.",
    },
    submitLabel: { en: "Submit measurement request", fr: "Envoyer la demande de mesure" },
    errorMessage: {
      en: "Your request could not be submitted. Please try again later.",
      fr: "Votre demande n'a pas pu être envoyée. Réessayez plus tard.",
    },
    // Affiché tant que l'endpoint n'est pas configuré : on ne rend jamais un formulaire qui
    // n'aboutit nulle part.
    unavailableMessage: {
      en: "This form is not accepting submissions yet. No request can be recorded at this time.",
      fr: "Ce formulaire n'accepte pas encore d'envoi. Aucune demande ne peut être enregistrée pour le moment.",
    },
    // `ACQ10-05` : « le seul chemin qui ne demande pas de compte ne mène nulle part ». Le corps de
    // la page s'arrêtait sur la phrase ci-dessus ; ses seuls liens venaient de l'en-tête et du
    // pied. UNE phrase est ajoutée, et une seule — purement navigationnelle. Elle ne promet ni
    // réception, ni délai, ni réponse, ni mesure : elle dit ce qui est lisible aujourd'hui, et les
    // destinations sont celles que l'en-tête porte déjà.
    //
    // Elle est vérifiée comme le reste : `FORBIDDEN_CONVERSION_PHRASES` s'applique à TOUTE la copy
    // publique de conversion. Une phrase navigationnelle qui se mettrait à promettre une réponse
    // tomberait sur la même liste que la confirmation.
    unavailableNextTitle: {
      en: "What you can read in the meantime, without an account:",
      fr: "Ce que vous pouvez lire en attendant, sans compte :",
    },
  },
  confirmation: {
    title: { en: "Request received.", fr: "Demande enregistrée." },
    // Ne promet NI acceptation, NI délai, NI réponse systématique, NI mesure automatique, NI
    // livraison. « will assess whether it can be scoped » et « if the request can be considered
    // further » sont conditionnels à dessein.
    // LE FRANÇAIS SUIT LA MÊME DISCIPLINE QUE L'ANGLAIS, phrase par phrase : « évaluera si »
    // traduit « will assess whether », « peut être examinée plus avant » traduit « can be
    // considered further ». Les trois négations — ni acceptation, ni engagement à répondre, ni
    // livraison — sont reprises telles quelles. Une traduction plus fluide qui dirait « nous
    // reviendrons vers vous » promettrait une réponse que l'anglais refuse explicitement, et le
    // visiteur français recevrait un engagement que le visiteur anglais ne reçoit pas.
    body: {
      en: "Your request has been recorded for review. TextOS will assess whether it can be scoped using the current methodology. This is not an acceptance, a commitment to respond, or delivery of a measurement. If the request can be considered further, we will contact you using the work email provided.",
      fr: "Votre demande a été enregistrée pour examen. TextOS évaluera si elle peut être cadrée avec la méthodologie actuelle. Ce n'est ni une acceptation, ni un engagement à répondre, ni la livraison d'une mesure. Si la demande peut être examinée plus avant, nous vous contacterons à l'adresse professionnelle indiquée.",
    },
  },
} satisfies Record<string, unknown>;

/** Copy validée. Une malformation échoue ICI, au chargement — donc au build. */
export const MEASUREMENT_REQUEST_COPY: MeasurementRequestCopy =
  MeasurementRequestCopySchema.parse(RAW);

/**
 * LA COPY PROJETÉE DANS UNE LANGUE — la seule porte par laquelle une page lit ce module.
 *
 * Les consommateurs (pages, formulaire) n'ont pas à indexer champ par champ : ils reçoivent la
 * même forme plate qu'avant, dans la langue qu'ils demandent. C'est ce que fait déjà
 * `PRODUCT_ENTRY_COPY[locale]`, généralisé à un objet.
 *
 * POURQUOI UNE PROJECTION PLUTÔT QU'UN INDEX À CHAQUE USAGE : il y a dix-huit champs et plus de
 * vingt points de lecture. Indexer à chaque usage multiplierait les endroits où quelqu'un peut
 * écrire `.en` en dur — et un seul suffirait à servir une ligne anglaise au milieu d'une page
 * française, ce qui est précisément le défaut que ce lot ferme. Ici, la langue est choisie UNE
 * fois, à l'entrée de la page.
 */
export interface LocalisedMeasurementRequestCopy {
  readonly version: typeof MEASUREMENT_REQUEST_COPY_VERSION;
  readonly form: Readonly<Record<keyof MeasurementRequestCopy["form"], string>>;
  readonly confirmation: { readonly title: string; readonly body: string };
}

export function measurementRequestCopyFor(
  locale: ContentLocale,
): LocalisedMeasurementRequestCopy {
  const { form, confirmation } = MEASUREMENT_REQUEST_COPY;
  return {
    version: MEASUREMENT_REQUEST_COPY.version,
    form: Object.fromEntries(
      Object.entries(form).map(([cle, valeur]) => [cle, valeur[locale]]),
    ) as Readonly<Record<keyof MeasurementRequestCopy["form"], string>>,
    confirmation: { title: confirmation.title[locale], body: confirmation.body[locale] },
  };
}

/**
 * Tous les textes servis, toutes langues confondues, à plat.
 *
 * Existe pour les CONTRÔLES, et la raison est une faute évitée de justesse : le banc des
 * formulations interdites faisait `Object.values(COPY.form).join(" ")`. Sur une copy localisée,
 * `Object.values` rend des OBJETS, et `join` les transforme en « [object Object] » — le contrôle
 * serait resté VERT en ne lisant plus aucun texte. Un banc qui ne lit rien ne prouve rien, et
 * rien n'aurait signalé qu'il était devenu aveugle.
 */
export function tousLesTextesServis(): string[] {
  const { form, confirmation } = MEASUREMENT_REQUEST_COPY;
  const sortie: string[] = [];
  for (const champ of [...Object.values(form), confirmation.title, confirmation.body]) {
    for (const locale of CONTENT_LOCALES) sortie.push(champ[locale]);
  }
  return sortie;
}

/**
 * Formulations INTERDITES dans la copy publique de conversion. Une confirmation ne doit jamais
 * promettre ce que le produit refuse : ni acceptation, ni délai, ni automatisme, ni garantie.
 * Vérifié par test — la liste est le contrat, pas une bonne intention.
 */
export const FORBIDDEN_CONVERSION_PHRASES = [
  // ── anglais ────────────────────────────────────────────────────────────────────────────────
  "automatically",
  "guaranteed",
  "guarantee",
  "we will deliver",
  "within 24",
  "within 48",
  "business days",
  "as soon as possible",
  "we will reply",
  "you will receive",
  "free trial",
  "instant",
  // ── français ───────────────────────────────────────────────────────────────────────────────
  //
  // SANS CES LIGNES, LA LISTE DEVENAIT AVEUGLE À LA MOITIÉ DE LA COPY. Les douze formulations
  // ci-dessus sont anglaises ; une confirmation française promettant « nous vous répondrons sous
  // 48 heures » ne contient aucune d'elles et passait donc le contrôle sans rien déclencher.
  //
  // Ce ne sont PAS des traductions des douze : ce sont les formulations que le FRANÇAIS emploie
  // pour promettre la même chose. « dans les meilleurs délais » n'a pas d'équivalent direct dans
  // la liste anglaise, et c'est pourtant la promesse de délai la plus courante en français.
  "automatiquement",
  "garanti",
  "garantie",
  "nous livrerons",
  "sous 24",
  "sous 48",
  "jours ouvrés",
  "jours ouvrables",
  "dans les meilleurs délais",
  "nous répondrons",
  "nous reviendrons vers vous",
  "vous recevrez",
  "essai gratuit",
  "immédiat",
] as const;

// L'endpoint du sous-traitant n'est lu QUE par `conversion-config.ts` (`formEndpoint`, `live`
// seulement). Une seconde lecture ici, sans la porte de mode, a été retirée : elle n'avait aucun
// appelant et aurait permis de poster hors `live`.
