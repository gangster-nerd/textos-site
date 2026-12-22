// Registre CTA — DONNÉES, validées par Zod au chargement.
//
// Le registre est un CONTRAT EXÉCUTABLE, pas une simple annotation de types : un type TypeScript
// ne prouve rien au runtime (un asset mal formé passerait le typecheck et casserait en prod).
// `CtaRegistrySchema.parse` échoue donc au chargement du module — donc au build.
//
// La résolution (statut, destination, contentType, capacités) vit dans `cta-resolver.ts` : ce
// fichier ne porte que la donnée et sa forme. Aucun consommateur ne réimplémente ces règles.

import { z } from "zod";

import { SURFACES } from "@/lib/claims-registry";
import { CONTENT_LOCALES, type ContentLocale } from "@/lib/i18n/locales";

export const CTA_VARIANT_IDS = [
  "measurement_request",
  "claim_lookup",
  "trial",
  "none",
] as const;

export type CtaVariantId = (typeof CTA_VARIANT_IDS)[number];
export type CtaStatus = "approved" | "disabled" | "retired";

/**
 * UN TEXTE SERVI AU VISITEUR PORTE TOUTES LES LANGUES DU SITE, OU LE BUILD ÉCHOUE.
 *
 * La forme est construite À PARTIR de `CONTENT_LOCALES`, jamais recopiée : le jour où une
 * troisième langue entre dans la table, chaque variante du registre devient invalide tant que sa
 * traduction manque. C'est la doctrine « fail closed » de `lib/i18n/locales.ts` appliquée ici —
 * « une clé manquante doit échouer, jamais retomber silencieusement sur une autre langue ».
 *
 * `.strict()` ferme l'autre côté : une clé qui n'est pas une locale de la table est refusée, de
 * sorte qu'une faute de frappe ne puisse pas se faire passer pour une traduction.
 */
const LocalisedTextSchema = z
  .object(
    Object.fromEntries(CONTENT_LOCALES.map((l) => [l, z.string()])) as Record<
      ContentLocale,
      z.ZodString
    >,
  )
  .strict();

export type LocalisedText = Readonly<Record<ContentLocale, string>>;

export const CtaVariantSchema = z
  .object({
    id: z.enum(CTA_VARIANT_IDS),
    status: z.enum(["approved", "disabled", "retired"]),
    requiredCapabilities: z.array(z.string().min(1)),
    // SURFACES, et non contentTypes. Un CTA gouverne où une PROPOSITION COMMERCIALE peut
    // apparaître ; « où » est une surface, pas un type de document. Le registre de claims, le
    // registre de capacités et le manifeste produit parlent déjà ce vocabulaire — le CTA était le
    // seul à en employer un autre, et cette exception rendait la homepage inexprimable : elle n'est
    // pas un type de contenu, alors qu'elle est bien une surface.
    allowedSurfaces: z.array(z.enum(SURFACES)).min(1),
    destination: z.string().min(1).nullable(),
    title: LocalisedTextSchema,
    body: LocalisedTextSchema,
    primaryLabel: LocalisedTextSchema,
    disclaimer: LocalisedTextSchema.optional(),
    claimIds: z.array(z.string().min(1)),
    version: z.number().int().positive(),
  })
  .strict()
  .superRefine((v, ctx) => {
    // Une variante approved doit être RENDABLE : destination réelle + copy non vide. Un CTA
    // approuvé sans destination serait un lien mort ; sans copy, un bouton muet.
    if (v.status !== "approved") return;
    if (v.destination === null) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["destination"],
        message: `CTA "${v.id}" est approved sans destination — aucune URL réelle n'existe.`,
      });
    }
    // UNE VARIANTE APPROUVÉE EST NON VIDE DANS CHAQUE LANGUE, pas seulement dans l'une d'elles.
    // Un titre anglais renseigné et son pendant français laissé vide passerait le schéma de forme
    // — les deux clés existent — et servirait un bloc muet au visiteur français. La vérification
    // porte donc sur la VALEUR par locale, parce que c'est elle qu'il lit.
    for (const field of ["title", "body", "primaryLabel"] as const) {
      for (const locale of CONTENT_LOCALES) {
        if (!v[field][locale].trim()) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: [field, locale],
            message: `CTA "${v.id}" est approved sans ${field} en « ${locale} ».`,
          });
        }
      }
    }
  });

export type CtaVariant = z.infer<typeof CtaVariantSchema>;

export const CtaRegistrySchema = z.record(z.enum(CTA_VARIANT_IDS), CtaVariantSchema);

// `measurement_request` est approuvée (S2A) ; `claim_lookup` et `trial` restent `disabled` — aucune
// destination, aucune copy commerciale ratifiée.
//
// `none` est le sentinel « pas de CTA ». Il est `disabled` comme les autres, et non `approved`
// avec une exemption : un statut `approved` sans destination serait une incohérence que le gate
// devrait apprendre à ignorer, et cette exception finirait par en couvrir d'autres. `none` résout
// toujours vers null, par identité (voir `cta-resolver.ts`) — jamais par accident de statut.
const RAW_CTA_VARIANTS = {
  measurement_request: {
    id: "measurement_request",
    // APPROUVÉ éditorialement : la définition, la copy, les claims et la destination interne sont
    // ratifiés. Ce statut ne dit RIEN du fournisseur — la livraison est gouvernée par
    // `conversion-config.ts`. En mode `demo`, le parcours est complet et la soumission simulée.
    status: "approved",
    requiredCapabilities: ["observe-authority-presence"],
    // `homepage` ajoutée : la page d'accueil porte désormais la même proposition, sous les mêmes
    // règles — capacité commercialisable sur la surface commerciale, claims autorisés, destination
    // réelle, livraison vérifiée. Aucune exemption, aucun chemin allégé.
    allowedSurfaces: ["homepage", "faq", "product_article"],
    // Destination INTERNE et gouvernée : la page de formulaire vit dans ce repo, pas chez le
    // sous-traitant.
    destination: "/request-measurement",
    // L'ANGLAIS EST REPRIS MOT POUR MOT de la version livrée. Ce lot ajoute une dimension de
    // langue, il ne réécrit aucune copie anglaise : la modifier serait une décision commerciale
    // qui appartient à Marc, et elle n'a pas été demandée. Même règle que `PRODUCT_ENTRY_COPY`.
    //
    // Le français emploie la terminologie DÉJÀ ÉTABLIE sur la vitrine — « présence d'autorité »
    // vient de `lib/i18n/fr-homepage.ts`, « panel de questions versionné » de l'accueil français.
    // Aucun terme n'est forgé ici : en inventer un ferait diverger deux vocabulaires français.
    title: {
      en: "See your brand measured",
      fr: "Voyez votre marque mesurée",
    },
    body: {
      en: "Request an authority-presence measurement on a versioned query panel for your brand.",
      fr: "Demandez une mesure de la présence d'autorité de votre marque, sur un panel de questions versionné.",
    },
    primaryLabel: {
      en: "Request a measurement",
      fr: "Demander une mesure",
    },
    // HD-3 (SITE-R1-HUMAN-DECISIONS-AND-PREVIEW-1) : la micro-promesse qui répond, au moment même
    // du clic, aux deux questions qu'un visiteur se pose avant de s'engager — que dois-je fournir,
    // qu'advient-il ensuite. Aucune automatisme, aucun délai, aucune exécution immédiate : "review"
    // et "prepare" restent des verbes humains, jamais un provider appelé pour de vrai.
    disclaimer: {
      en: "Share your domain and the buyer questions that matter. We'll review them and prepare the measurement request.",
      fr: "Indiquez votre domaine et les questions d'acheteurs qui comptent. Nous les examinons, puis nous préparons la demande de mesure.",
    },
    claimIds: [
      "sales-authority-presence-measurement",
      "sales-versioned-authority-measurement",
      "sales-authority-presence-boundaries",
    ],
    version: 2,
  },
  claim_lookup: {
    id: "claim_lookup",
    status: "disabled",
    requiredCapabilities: ["claim-evidence-layer"],
    allowedSurfaces: ["faq", "developer_note"],
    destination: null,
    // DÉSACTIVÉE, donc jamais rendue — et traduite quand même. Le jour où quelqu'un la passe en
    // `approved`, la langue ne doit pas être la chose qui manque : c'est exactement ainsi qu'une
    // page bilingue sert un bloc anglais sans que rien n'échoue.
    //
    // « Answer Evidence » garde son nom anglais entre parenthèses, comme `fr-homepage.ts` le fait
    // déjà pour « Direct Share of Model » : c'est un nom de concept produit, pas une description.
    title: {
      en: "Inspect Answer Evidence",
      fr: "Inspecter les preuves de réponse (Answer Evidence)",
    },
    body: {
      en: "Look up captured Answer Evidence and the claims extracted from it.",
      fr: "Consultez les preuves de réponse capturées et les affirmations qui en sont extraites.",
    },
    primaryLabel: {
      en: "Open claim lookup",
      fr: "Ouvrir la consultation des affirmations",
    },
    claimIds: ["s8-answer-evidence-capture"],
    version: 1,
  },
  trial: {
    id: "trial",
    status: "disabled",
    requiredCapabilities: [],
    allowedSurfaces: ["faq", "product_article"],
    destination: null,
    title: {
      en: "Start with TextOS",
      fr: "Commencer avec TextOS",
    },
    body: {
      en: "Begin measuring authority presence for your brand.",
      fr: "Commencez à mesurer la présence d'autorité de votre marque.",
    },
    primaryLabel: {
      en: "Start",
      fr: "Commencer",
    },
    claimIds: [],
    version: 1,
  },
  none: {
    id: "none",
    status: "disabled",
    requiredCapabilities: [],
    allowedSurfaces: [...SURFACES],
    destination: null,
    // Le sentinel porte les deux langues VIDES. Il n'est jamais rendu — `resolveCtaForSurface`
    // le refuse par identité — mais sa forme doit rester celle des autres : une variante qui
    // échapperait au schéma ferait de l'exception un chemin, et le gate devrait l'apprendre.
    title: { en: "", fr: "" },
    body: { en: "", fr: "" },
    primaryLabel: { en: "", fr: "" },
    claimIds: [],
    version: 1,
  },
} satisfies Record<CtaVariantId, unknown>;

/** Registre validé. Une malformation échoue ICI, au chargement — donc au build. */
export const CTA_VARIANTS = CtaRegistrySchema.parse(RAW_CTA_VARIANTS) as Record<
  CtaVariantId,
  CtaVariant
>;

export function getCtaVariant(id: string): CtaVariant | undefined {
  return CTA_VARIANTS[id as CtaVariantId];
}
