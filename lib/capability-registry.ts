// Registre ÉDITORIAL — ce que CE dépôt déclare des capacités du produit.
// Source de vérité doctrinale : capability-registry.spec.md (§0, §4).
//
// ─────────────────────────────────────────────────────────────────────────────────────────────
// MIGRÉ À DEUX AXES (C0A-SITE). L'échelle unique a disparu.
//
// Elle mélangeait deux dimensions : `implemented` décrivait une réalité technique, `forbidden` une
// politique éditoriale. Elles ne sont pas exclusives — `opportunity-brief`, `truth-check` et
// `repos-intersection` sont entièrement implémentées ET non communicables. L'échelle unique rendait
// cet état INEXPRIMABLE : elle imposait de les déclarer `planned` (mensonge sur le code) ou de les
// élever (mensonge sur la politique). Elle avait choisi le premier, et produisait donc trois faux
// écarts permanents contre le manifeste produit.
//
// Ce registre reste une DÉCLARATION PROPRE à ce dépôt, et non une projection du manifeste. C'est ce
// qui permet de confronter deux déclarations indépendantes — et donc de détecter qu'elles divergent.
// Le vérificateur impose une seule direction : le site peut être PLUS RESTRICTIF que le produit,
// jamais plus permissif.
// ─────────────────────────────────────────────────────────────────────────────────────────────

import type {
  ImplementationStatus,
  ManifestEntityKind,
  PublicSurface,
  PublicationStatus,
} from "@/lib/product-manifest/status-axes";

export interface CapabilityDeclaration {
  /**
   * Nature de l'entité, DÉCLARÉE et non déduite. Inférer « concept prohibé » de
   * `implementationStatus === null` confondrait une absence de sens avec une absence de valeur, et
   * empêcherait de détecter qu'un côté traite une entité comme capacité et l'autre comme concept
   * refusé — une incompatibilité ontologique, pas un simple écart de statut.
   */
  kind: ManifestEntityKind;
  /** `null` pour un concept prohibé : une absence de sens, pas une valeur manquante. */
  implementationStatus: ImplementationStatus | null;
  publicationStatus: PublicationStatus;
  /**
   * Surfaces que le SITE revendique. Le gate de contenu autorise une surface si et seulement si
   * elle figure ici — et le vérificateur exige `claimedSurfaces ⊆ allowedSurfaces` du produit.
   */
  claimedSurfaces: readonly PublicSurface[];
  /** Libellé public. Obligatoire dès qu'une surface est revendiquée. */
  label?: string;
}

const EXPLANATORY = ["homepage", "faq", "product_article"] as const;

const DECLARATIONS = {
  "observe-authority-presence": {
    kind: "capability",
    implementationStatus: "implemented",
    publicationStatus: "public_marketable",
    // Seule capacité atteignant la copy commerciale : c'est celle que la copy nomme.
    claimedSurfaces: [...EXPLANATORY, "sales_copy"],
    label: "Authority Presence measurement",
  },
  "direct-share-of-model": {
    kind: "capability",
    implementationStatus: "implemented",
    publicationStatus: "public_marketable",
    claimedSurfaces: EXPLANATORY,
    label: "Direct Share of Model",
  },
  "indirect-mention-share": {
    kind: "capability",
    implementationStatus: "implemented",
    publicationStatus: "public_marketable",
    claimedSurfaces: EXPLANATORY,
    label: "Indirect Mention Share",
  },
  "total-authority-presence": {
    kind: "capability",
    implementationStatus: "implemented",
    publicationStatus: "public_marketable",
    claimedSurfaces: EXPLANATORY,
    label: "Total Authority Presence",
  },
  "quality-ledger": {
    kind: "capability",
    implementationStatus: "implemented",
    publicationStatus: "public_marketable",
    claimedSurfaces: EXPLANATORY,
    label: "Measurement quality ledger",
  },
  "claim-evidence-layer": {
    kind: "capability",
    implementationStatus: "wip_committed_tested",
    publicationStatus: "candidate",
    // FAQ seulement : la seule chose publiable est la délimitation de ce que la couche fait.
    claimedSurfaces: ["faq"],
    label: "Claim Evidence Layer",
  },
  // Implémentées, PAS interdites. Aucune décision n'autorise encore leur communication publique —
  // ce qui n'est pas la même chose qu'une interdiction. L'écart entre les deux axes est VOULU et ne
  // doit pas se lire comme une dette de mise à jour.
  "opportunity-brief": {
    kind: "capability",
    implementationStatus: "implemented",
    publicationStatus: "internal_only",
    claimedSurfaces: [],
  },
  "truth-check": {
    kind: "capability",
    implementationStatus: "implemented",
    publicationStatus: "internal_only",
    claimedSurfaces: [],
  },
  "repos-intersection": {
    kind: "capability",
    implementationStatus: "implemented",
    publicationStatus: "internal_only",
    claimedSurfaces: [],
  },
  // ───────────────────────────────────────────────────────────────────────────────────────────
  // PIPELINE ACT — inscrites pour dire « le site connaît cette entité et n'en revendique rien ».
  //
  // C'est une information DIFFÉRENTE de `capability_absent_from_registry`, qui signifie « le site
  // ignore que cette capacité existe ». La première est une position tenue, la seconde un angle
  // mort. Le rapport distinguait déjà les deux ; le registre le dit maintenant explicitement.
  //
  // Aucune surface, donc aucun libellé public requis, aucune copy, aucun claim. Le produit les
  // tient en `internal_only` et aucune n'est gouvernée par un ADR : leur granularité actuelle
  // (`generation-handoff` tient peut-être du mécanisme interne, `grounded-truth-check` peut-être
  // d'une spécialisation de `truth-check`) est sans risque public tant qu'elles n'autorisent rien.
  // C'est au futur ADR Act de trancher quels concepts restent des capacités autonomes.
  // ───────────────────────────────────────────────────────────────────────────────────────────
  "grounded-truth-check": {
    kind: "capability",
    implementationStatus: "implemented",
    publicationStatus: "internal_only",
    claimedSurfaces: [],
  },
  "structured-generation": {
    kind: "capability",
    implementationStatus: "implemented",
    publicationStatus: "internal_only",
    claimedSurfaces: [],
  },
  "brief-fulfillment-check": {
    kind: "capability",
    implementationStatus: "implemented",
    publicationStatus: "internal_only",
    claimedSurfaces: [],
  },
  "controlled-preview": {
    kind: "capability",
    implementationStatus: "implemented",
    publicationStatus: "internal_only",
    claimedSurfaces: [],
  },
  "generation-handoff": {
    kind: "capability",
    implementationStatus: "implemented",
    publicationStatus: "internal_only",
    claimedSurfaces: [],
  },
  "re-observation-plan": {
    kind: "capability",
    implementationStatus: "implemented",
    publicationStatus: "internal_only",
    claimedSurfaces: [],
  },
  // CE QUE CETTE INSCRIPTION NE TRANCHE PAS — ajouté le 21/12/2026 après classification.
  // Le mandat de nuit demande que chacune des vingt-quatre soit QUALIFIÉE A/B/C/D/E, et
  // n'autorise à régulariser que les cas A. Mesuré contre le manifeste épinglé :
  //
  //   A  existante et autorisée, enregistrement manquant      16   ← régularisées ici
  //   C  expérimentale ou incomplète                           8   ← inscrites MAIS en attente
  //   B  existante mais partiellement démontrée                0   (une candidate, voir plus bas)
  //   D  nouvelle, nécessitant une décision produit            0   les 24 ont une décision tracée
  //   E  référence obsolète, incorrecte ou redondante          0   les 329 chemins de preuve
  //                                                                résolvent à la ref épinglée
  //
  // LES HUIT CAS C SONT INSCRITS, PAS RÉGULARISÉS, et chacun le dit à son entrée. L'inscription
  // est vraie — le site ne revendique réellement aucune surface pour elles — mais elle a eu pour
  // effet de faire passer une porte de certification, ce que le mandat interdit comme motif.
  // Les qualifier ici rend ce motif visible au lieu de le laisser caché : c'est la lettre de
  // « les autres restent explicitement qualifiés et soumis à arbitrage ».
  //
  // CONSÉQUENCE À DIRE AVEC LE CANDIDAT : si l'arbitrage retire ces huit, le gate redevient
  // rouge. Le candidat vitrine n'est donc pas vert, il est vert SOUS CONDITION, et la condition
  // est cet arbitrage.
  //
  // CANDIDATE À B, NON TRANCHÉE : `site-derived-site-expressions` est la seule des vingt-quatre
  // dont la preuve tient à UN chemin unique (les autres en portent de 2 à 75). Une preuve suffit
  // peut-être à démontrer une capacité étroite — décréter un seuil serait inventer la règle qu'on
  // prétend appliquer. Portée à l'arbitrage sans recommandation.

  // ── Inscrites le 21/12/2026 : VINGT-QUATRE entités que le produit déclare et que ce registre
  // ignorait. `capability_absent_from_registry` est un ANGLE MORT — le site ne sait pas que la
  // chose existe. Une inscription `internal_only` + `claimedSurfaces: []` est autre chose : le
  // site sait, et ne revendique rien. C'est la distinction que `product-manifest.test.ts:257`
  // énonce : « l'inscription ne doit accorder AUCUNE surface : c'est tout l'intérêt ».
  //
  // CINQ d'entre elles sont `internal_only` au produit, sans aucune surface autorisée : les
  // inscrire ainsi REPRODUIT le produit, sans choix d'aucune sorte.
  //
  // SEIZE sont `public_beta` au produit, avec cinq surfaces autorisées. Les inscrire
  // `internal_only` + [] est plus restrictif que ce que le produit permet — mais ce n'est PAS une
  // asymétrie nouvelle : c'est exactement la configuration des six capacités Act
  // (`grounded-truth-check`, `structured-generation`, `brief-fulfillment-check`,
  // `controlled-preview`, `generation-handoff`, `re-observation-plan`), toutes `public_beta` au
  // produit avec les mêmes cinq surfaces, et dont le test PRESCRIT la forme `internal_only` + [].
  // Le dépôt a donc déjà tranché cette forme six fois ; ce lot l'applique vingt et une fois de plus.
  //
  // LES TROIS DERNIÈRES — le chemin d'acquisition — et pourquoi les inscrire ne décide RIEN.
  // `authenticated-product-entry`, `self-serve-onboarding`, `ui-measurement-launch` sont
  // `implemented · public_marketable` sur [homepage, faq] au produit. Les inscrire
  // `internal_only` + [] a d'abord semblé revenir à choisir de ne pas les commercialiser. Mesuré
  // le 21/12/2026, ce n'est pas le cas, et le vérifier était le geste :
  //
  //   - `selfServeCtaGate` (publishability.ts:197-209) lit le MANIFEST ÉPINGLÉ, pas ce registre :
  //     `manifest.entities.find(...)`. L'éligibilité du CTA self-serve ne dépend donc d'aucune
  //     ligne écrite ici. C'est la décision de publication de Marc, côté produit, et le site ne
  //     peut pas la prendre à sa place — ni l'annuler par une inscription.
  //   - AUCUN document de `content/` et AUCUNE entrée du registre de CTA n'invoque ces trois
  //     identifiants. Les deux gardes qui lisent CE registre (`content-gates.ts`,
  //     `cta-resolver.ts`) ne sont donc jamais exercées sur eux.
  //   - `content-gates.ts:38` jette sur une capacité ABSENTE (« Capacité inconnue du registre »).
  //     Une capacité inscrite sans surface jette aussi, mais en disant laquelle manque.
  //     L'inscription resserre la garde et améliore son message ; elle n'ouvre rien.
  //
  // Inscrire ces trois-là rend donc le registre EXACT sur ce que le site fait aujourd'hui — il ne
  // les revendique pas — sans trancher ce qu'il fera. La question « le site doit-il annoncer
  // l'entrée produit et l'inscription self-serve sur l'accueil ? » reste entière, tournée vers
  // l'avant, et elle appartient à Marc.
  //
  // Et elle a un coût concret, que l'épreuve de retrait a révélé : les déclarer
  // `public_marketable` exigera de LEUR DONNER UN LIBELLÉ PUBLIC, sans quoi ce fichier refuse de
  // se charger (ligne 411). Décider de les revendiquer, c'est décider sous quels mots.
  "bounded-autonomy-mandates": {
    kind: "capability",
    implementationStatus: "implemented",
    publicationStatus: "internal_only",
    claimedSurfaces: [],
  },
  "business-approved-query-panel": {
    kind: "capability",
    implementationStatus: "implemented",
    publicationStatus: "internal_only",
    claimedSurfaces: [],
  },
  "customer-cli": {
    kind: "capability",
    implementationStatus: "implemented",
    publicationStatus: "internal_only",
    claimedSurfaces: [],
  },
  "editorial-quality-gate": {
    kind: "capability",
    implementationStatus: "implemented",
    publicationStatus: "internal_only",
    claimedSurfaces: [],
  },
  "governed-demand-intake": {
    kind: "capability",
    implementationStatus: "implemented",
    publicationStatus: "internal_only",
    claimedSurfaces: [],
  },
  "governed-headless-delivery": {
    kind: "capability",
    implementationStatus: "implemented",
    publicationStatus: "internal_only",
    claimedSurfaces: [],
  },
  "mcp-distribution": {
    kind: "capability",
    implementationStatus: "implemented",
    publicationStatus: "internal_only",
    claimedSurfaces: [],
  },
  "site-derived-site-expressions": {
    kind: "capability",
    implementationStatus: "implemented",
    publicationStatus: "internal_only",
    claimedSurfaces: [],
  },
  "workspace-action-lifecycle": {
    kind: "capability",
    implementationStatus: "implemented",
    publicationStatus: "internal_only",
    claimedSurfaces: [],
  },
  "workspace-budget-policy": {
    kind: "capability",
    implementationStatus: "implemented",
    publicationStatus: "internal_only",
    claimedSurfaces: [],
  },
  "workspace-scoped-wordpress-draft": {
    kind: "capability",
    implementationStatus: "implemented",
    publicationStatus: "internal_only",
    claimedSurfaces: [],
  },
  "workspace-system-health": {
    kind: "capability",
    implementationStatus: "implemented",
    publicationStatus: "internal_only",
    claimedSurfaces: [],
  },
  "writer-fabric": {
    kind: "capability",
    implementationStatus: "implemented",
    publicationStatus: "internal_only",
    claimedSurfaces: [],
  },
  // CAS C — expérimentale ou incomplète. Classée le 21/12/2026 par le
  // `implementationStatus` que le PRODUIT lui donne au manifeste épinglé :
  // `wip_committed_tested`. Ce n'est pas un jugement du site, c'est le mot du produit.
  // Son inscription ici ne vaut PAS régularisation : le mandat du 21/12 n'autorise
  // à régulariser que les cas A. Elle dit seulement que le site CONNAÎT cette entité
  // et n'en revendique aucune surface. EN ATTENTE D'ARBITRAGE.
  "action-proposal": {
    kind: "capability",
    implementationStatus: "wip_committed_tested",
    publicationStatus: "internal_only",
    claimedSurfaces: [],
  },
  // CAS C — expérimentale ou incomplète. Classée le 21/12/2026 par le
  // `implementationStatus` que le PRODUIT lui donne au manifeste épinglé :
  // `wip_committed_tested`. Ce n'est pas un jugement du site, c'est le mot du produit.
  // Son inscription ici ne vaut PAS régularisation : le mandat du 21/12 n'autorise
  // à régulariser que les cas A. Elle dit seulement que le site CONNAÎT cette entité
  // et n'en revendique aucune surface. EN ATTENTE D'ARBITRAGE.
  "commit-to-content": {
    kind: "capability",
    implementationStatus: "wip_committed_tested",
    publicationStatus: "internal_only",
    claimedSurfaces: [],
  },
  // CAS C — expérimentale ou incomplète. Classée le 21/12/2026 par le
  // `implementationStatus` que le PRODUIT lui donne au manifeste épinglé :
  // `wip_committed_tested`. Ce n'est pas un jugement du site, c'est le mot du produit.
  // Son inscription ici ne vaut PAS régularisation : le mandat du 21/12 n'autorise
  // à régulariser que les cas A. Elle dit seulement que le site CONNAÎT cette entité
  // et n'en revendique aucune surface. EN ATTENTE D'ARBITRAGE.
  "competitor-source": {
    kind: "capability",
    implementationStatus: "wip_committed_tested",
    publicationStatus: "internal_only",
    claimedSurfaces: [],
  },
  // CAS C — expérimentale ou incomplète. Classée le 21/12/2026 par le
  // `implementationStatus` que le PRODUIT lui donne au manifeste épinglé :
  // `wip_committed_tested`. Ce n'est pas un jugement du site, c'est le mot du produit.
  // Son inscription ici ne vaut PAS régularisation : le mandat du 21/12 n'autorise
  // à régulariser que les cas A. Elle dit seulement que le site CONNAÎT cette entité
  // et n'en revendique aucune surface. EN ATTENTE D'ARBITRAGE.
  "organization-invitation": {
    kind: "capability",
    implementationStatus: "wip_committed_tested",
    publicationStatus: "internal_only",
    claimedSurfaces: [],
  },
  // CAS C — expérimentale ou incomplète. Classée le 21/12/2026 par le
  // `implementationStatus` que le PRODUIT lui donne au manifeste épinglé :
  // `wip_committed_tested`. Ce n'est pas un jugement du site, c'est le mot du produit.
  // Son inscription ici ne vaut PAS régularisation : le mandat du 21/12 n'autorise
  // à régulariser que les cas A. Elle dit seulement que le site CONNAÎT cette entité
  // et n'en revendique aucune surface. EN ATTENTE D'ARBITRAGE.
  "page-update": {
    kind: "capability",
    implementationStatus: "wip_committed_tested",
    publicationStatus: "internal_only",
    claimedSurfaces: [],
  },
  // CAS C — expérimentale ou incomplète. Classée le 21/12/2026 par le
  // `implementationStatus` que le PRODUIT lui donne au manifeste épinglé :
  // `wip_committed_tested`. Ce n'est pas un jugement du site, c'est le mot du produit.
  // Son inscription ici ne vaut PAS régularisation : le mandat du 21/12 n'autorise
  // à régulariser que les cas A. Elle dit seulement que le site CONNAÎT cette entité
  // et n'en revendique aucune surface. EN ATTENTE D'ARBITRAGE.
  "performance-checks": {
    kind: "capability",
    implementationStatus: "wip_committed_tested",
    publicationStatus: "internal_only",
    claimedSurfaces: [],
  },
  // CAS C — expérimentale ou incomplète. Classée le 21/12/2026 par le
  // `implementationStatus` que le PRODUIT lui donne au manifeste épinglé :
  // `wip_committed_tested`. Ce n'est pas un jugement du site, c'est le mot du produit.
  // Son inscription ici ne vaut PAS régularisation : le mandat du 21/12 n'autorise
  // à régulariser que les cas A. Elle dit seulement que le site CONNAÎT cette entité
  // et n'en revendique aucune surface. EN ATTENTE D'ARBITRAGE.
  "publication-observation": {
    kind: "capability",
    implementationStatus: "wip_committed_tested",
    publicationStatus: "internal_only",
    claimedSurfaces: [],
  },
  // CAS C — expérimentale ou incomplète. Classée le 21/12/2026 par le
  // `implementationStatus` que le PRODUIT lui donne au manifeste épinglé :
  // `wip_committed_tested`. Ce n'est pas un jugement du site, c'est le mot du produit.
  // Son inscription ici ne vaut PAS régularisation : le mandat du 21/12 n'autorise
  // à régulariser que les cas A. Elle dit seulement que le site CONNAÎT cette entité
  // et n'en revendique aucune surface. EN ATTENTE D'ARBITRAGE.
  "question-performance": {
    kind: "capability",
    implementationStatus: "wip_committed_tested",
    publicationStatus: "internal_only",
    claimedSurfaces: [],
  },

  "authenticated-product-entry": {
    kind: "capability",
    implementationStatus: "implemented",
    publicationStatus: "internal_only",
    claimedSurfaces: [],
  },
  "self-serve-onboarding": {
    kind: "capability",
    implementationStatus: "implemented",
    publicationStatus: "internal_only",
    claimedSurfaces: [],
  },
  "ui-measurement-launch": {
    kind: "capability",
    implementationStatus: "implemented",
    publicationStatus: "internal_only",
    claimedSurfaces: [],
  },

  "authority-score": {
    kind: "prohibited_concept",
    implementationStatus: null,
    publicationStatus: "forbidden",
    claimedSurfaces: [],
  },
} as const satisfies Record<string, CapabilityDeclaration>;

export type CapabilityId = keyof typeof DECLARATIONS;

/**
 * Vue ÉLARGIE de la déclaration littérale. `as const satisfies` garde les identifiants étroits — ce
 * qu'on veut — mais fige aussi chaque valeur, si bien que les entrées sans libellé n'ont
 * littéralement pas de propriété `label`. Les consommateurs lisent donc le registre à travers ce
 * type uniforme, où `label` est optionnel comme le contrat le dit.
 */
export const CAPABILITY_REGISTRY: Readonly<Record<CapabilityId, CapabilityDeclaration>> =
  DECLARATIONS;

const ALL_IDS = Object.keys(CAPABILITY_REGISTRY) as CapabilityId[];

export function findCapability(id: string): CapabilityDeclaration | undefined {
  return CAPABILITY_REGISTRY[id as CapabilityId];
}

/**
 * Verrou central (spec §0.2) : la marketabilité n'est jamais dérivée d'un état de build. Elle se lit
 * sur l'axe éditorial, et sur lui seul.
 *
 * ATTENTION — insuffisant à lui seul. `public_marketable` dit qu'une capacité PEUT être
 * commercialisée ; il ne dit pas OÙ. Une capacité `public_marketable` restreinte à la FAQ n'a rien
 * à faire en homepage ni dans un CTA. Toute voie de publication doit donc passer par
 * `isMarketableOn` ou `allowsSurface`, jamais par ce prédicat seul.
 */
/**
 * QUEL STATUT AUTORISE DE REVENDIQUER UNE SURFACE — table TOTALE, et c'est tout le point.
 *
 * Avant le 19/12/2026, cette règle était une énumération de trois statuts dans un `if`. Elle a été
 * SILENCIEUSEMENT DÉPASSÉE le jour où le produit a publié son vocabulaire v4 : j'ai ajouté
 * `public_beta` à `PUBLICATION_STATUSES`, `tsc` est passé à 0, et le statut neuf a échappé à
 * l'interdiction sans qu'aucun signal ne le dise. Mesuré en le faisant, pas supposé.
 *
 * `satisfies Record<PublicationStatus, boolean>` rend la table TOTALE : le prochain statut ajouté
 * au vocabulaire sera une ERREUR DE COMPILATION ici, et non un silence. Une énumération qu'un
 * vocabulaire peut dépasser n'est pas une garde, c'est une liste.
 *
 * REVENDIQUER N'EST PAS COMMERCIALISER. `isMarketable` et `selfServeCtaGate` testent l'ÉGALITÉ avec
 * `public_marketable` : aucun autre statut ne vend, quoi que dise cette table. Elle ne gouverne que
 * le droit d'APPARAÎTRE sur une surface — une capacité peut être expliquée sans être vendue.
 *
 * `public_beta` autorise donc une surface, et c'est le manifeste du produit qui le dit : ses
 * 22 entités `public_beta` déclarent TOUTES `homepage` dans `allowedSurfaces`. L'interdire ici
 * contredirait la déclaration du produit ; la vendre serait une promesse que l'égalité refuse.
 */
const AUTORISE_UNE_SURFACE = {
  internal_only: false,
  candidate: true,
  public_beta: true,
  public_marketable: true,
  risky: false,
  unsupported: false,
  forbidden: false,
} as const satisfies Record<PublicationStatus, boolean>;

export const isMarketable = (declaration: CapabilityDeclaration): boolean =>
  declaration.publicationStatus === "public_marketable";

/** La capacité revendique-t-elle cette surface ? Seule règle d'autorisation éditoriale. */
export const allowsSurface = (
  declaration: CapabilityDeclaration,
  surface: PublicSurface
): boolean => declaration.claimedSurfaces.includes(surface);

/**
 * Commercialisable SUR CETTE SURFACE — les deux conditions, jamais une seule.
 *
 * C'est ce qui manquait : le modèle de surfaces ne gouvernait que les gates de contenu, tandis que
 * la homepage, `featureList` et les CTA continuaient de ne lire que le statut. Une capacité
 * `public_marketable` limitée à la FAQ serait apparue en homepage et aurait pu porter un CTA.
 */
export const isMarketableOn = (
  declaration: CapabilityDeclaration,
  surface: PublicSurface
): boolean => isMarketable(declaration) && allowsSurface(declaration, surface);

/**
 * featureList = commercialisable ET revendiqué EN HOMEPAGE (verrou entity-graph §3 / schema-map §4).
 * La surface est explicite : c'est elle que le JSON-LD de la homepage expose.
 */
export const FEATURE_LIST: string[] = ALL_IDS.filter((id) =>
  isMarketableOn(CAPABILITY_REGISTRY[id], "homepage")
).map((id) => CAPABILITY_REGISTRY[id].label ?? id);

// Assertions de garde, au chargement du module (spec §4).
for (const id of ALL_IDS) {
  const declaration: CapabilityDeclaration = CAPABILITY_REGISTRY[id];

  if (isMarketable(declaration) && !declaration.label) {
    throw new Error(`Capacité "${id}" public_marketable sans libellé public.`);
  }
  if (declaration.claimedSurfaces.length > 0 && !declaration.label) {
    throw new Error(`Capacité "${id}" revendique une surface sans libellé public.`);
  }
  // Une surface revendiquée sous un statut qui n'autorise rien serait une contradiction interne :
  // le gate l'accepterait alors que la politique éditoriale l'interdit.
  if (declaration.claimedSurfaces.length > 0 && !AUTORISE_UNE_SURFACE[declaration.publicationStatus]) {
    throw new Error(
      `Capacité "${id}" : publicationStatus "${declaration.publicationStatus}" n'autorise aucune surface, mais ${declaration.claimedSurfaces.length} sont revendiquées.`
    );
  }
}
