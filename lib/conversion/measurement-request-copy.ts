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

/** Toute évolution de la copy publique change cette version (traçabilité de l'attribution). */
export const MEASUREMENT_REQUEST_COPY_VERSION = "measurement-request-copy@4";

const NonEmpty = z.string().trim().min(1);

export const MeasurementRequestCopySchema = z
  .object({
    version: z.literal(MEASUREMENT_REQUEST_COPY_VERSION),
    form: z
      .object({
        title: NonEmpty,
        intro: NonEmpty,
        fieldLabel: NonEmpty,
        fieldHelp: NonEmpty,
        emailLabel: NonEmpty,
        emailHelp: NonEmpty,
        brandLabel: NonEmpty,
        brandHelp: NonEmpty,
        warning: NonEmpty,
        submitLabel: NonEmpty,
        errorMessage: NonEmpty,
        unavailableMessage: NonEmpty,
        addQuestionLabel: NonEmpty,
        removeQuestionLabel: NonEmpty,
        emptyQuestionError: NonEmpty,
      })
      .strict(),
    confirmation: z.object({ title: NonEmpty, body: NonEmpty }).strict(),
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
    title: "Request a measurement",
    intro:
      "Provide the context needed to review a potential Authority Presence measurement. Scope and delivery are handled manually while TextOS is in active development.",
    // Champ central : la question acheteur. C'est la matière d'un panel de requêtes. Jusqu'à dix
    // questions, transmises comme autant de valeurs `buyer_questions` — jamais concatenées, pour
    // que le sous-traitant reçoive le panel tel qu'il a été saisi, pas une seule chaîne à ré-analyser.
    fieldLabel: "What questions do your buyers ask? (up to 10)",
    fieldHelp:
      "Share the questions buyers use when comparing brands, products or providers in your market.",
    addQuestionLabel: "Add another question",
    removeQuestionLabel: "Remove this question",
    emptyQuestionError: "This question can't be empty.",
    emailLabel: "Work email",
    emailHelp: "Used only to contact you about this request.",
    brandLabel: "Brand or domain",
    brandHelp: "The brand whose authority presence would be measured.",
    // Avertissement OBLIGATOIRE sur le champ libre : l'origine est publiquement accessible et le
    // formulaire transite par un sous-traitant.
    warning: "Do not include confidential, personal or sensitive information.",
    submitLabel: "Submit measurement request",
    errorMessage: "Your request could not be submitted. Please try again later.",
    // Affiché tant que l'endpoint n'est pas configuré : on ne rend jamais un formulaire qui
    // n'aboutit nulle part.
    unavailableMessage:
      "This form is not accepting submissions yet. No request can be recorded at this time.",
  },
  confirmation: {
    // @4 — CORRIGÉ le 04/12/2026. La version @3 AFFIRMAIT un événement : « Request received. » et
    // « Your request has been recorded for review […] we will contact you using the work email
    // provided ». Mesuré sur le site public : la page répond 200 à n'importe qui, sans aucun
    // envoi, et le disait à tout visiteur. Pire, le mode servi est `off` — la page du formulaire
    // affiche au même moment « No request can be recorded at this time ». Les deux pages
    // publiques se contredisaient, et la confirmation affirmait un fait IMPOSSIBLE.
    //
    // La liste des formulations interdites ne l'a pas attrapé parce qu'elle garde contre la
    // SUR-PROMESSE — acceptation, délai, automatisme. Affirmer un événement qui n'a pas eu lieu
    // est une autre classe de faux, et elle n'était gardée nulle part.
    //
    // Ce qui N'A PAS été fait, et pourquoi : rendre le texte conditionnel au mode. Un test
    // l'interdit (« la confirmation principale est identique en démo et en production »), et il a
    // raison — un corps qui varie laisserait une démo masquer sa mention de simulation. La
    // correction est donc un texte UNIQUE et vrai dans les trois modes : il décrit ce qu'il
    // advient d'une demande envoyée, sans affirmer qu'il y en a eu une, et dit explicitement
    // qu'ouvrir la page n'enregistre rien.
    title: "Measurement request — what happens next.",
    body:
      "A submitted request is recorded for review. TextOS assesses whether it can be scoped using the current methodology. This is not an acceptance, a commitment to respond, or delivery of a measurement. If a request can be considered further, TextOS writes to the work email given with it. Opening this page records nothing and sends nothing.",
  },
} satisfies Record<string, unknown>;

/** Copy validée. Une malformation échoue ICI, au chargement — donc au build. */
export const MEASUREMENT_REQUEST_COPY: MeasurementRequestCopy =
  MeasurementRequestCopySchema.parse(RAW);

/**
 * Formulations INTERDITES dans la copy publique de conversion. Une confirmation ne doit jamais
 * promettre ce que le produit refuse : ni acceptation, ni délai, ni automatisme, ni garantie.
 * Vérifié par test — la liste est le contrat, pas une bonne intention.
 */
export const FORBIDDEN_CONVERSION_PHRASES = [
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
] as const;

/**
 * Formulations qui AFFIRMENT UN ÉVÉNEMENT au lecteur, interdites dans une copy servie
 * statiquement à qui ouvre l'URL.
 *
 * Distincte de `FORBIDDEN_CONVERSION_PHRASES`, et la distinction est le fond : celle-là garde
 * contre ce que le produit PROMET, celle-ci contre ce qu'il AFFIRME être arrivé. La version @3
 * passait la première sans faute et violait la seconde, qui n'existait pas.
 *
 * Un export statique ne peut pas savoir si le lecteur a envoyé quoi que ce soit. Une page qui ne
 * peut pas savoir n'affirme pas.
 */
export const FORBIDDEN_EVENT_ASSERTIONS = [
  "your request has been",
  "has been recorded",
  "we will contact you",
  "request received",
] as const;

// L'endpoint du sous-traitant n'est lu QUE par `conversion-config.ts` (`formEndpoint`, `live`
// seulement). Une seconde lecture ici, sans la porte de mode, a été retirée : elle n'avait aucun
// appelant et aurait permis de poster hors `live`.
