/**
 * Lot A — Les cinq lectures TextOS, figées.
 *
 * Ce module fixe EN DUR les cinq `capabilityId` que l'outil opérateur sait appeler.
 * Il n'en appelle aucune autre. Aucune des cinq n'écrit : ce contrat n'autorise
 * aucune écriture, y compris pour les deux lectures qui exigent le scope
 * `content:write` (le vocabulaire de scopes machine V1.1 n'a pas de `content:read`).
 *
 * Aucun `Idempotency-Key`, aucun `trustGrantId`, aucun appel à `/decisions` :
 * ces cinq opérations sont `inline`.
 */

/**
 * Version du client opérateur, reportée dans chaque reçu.
 *
 * RÈGLE : elle change dès que la FORME ou la SÉMANTIQUE d'un reçu change, pas seulement
 * quand le code change. Un reçu est lu plus tard, souvent sans son code : si deux
 * comportements différents se déclarent sous la même version, on ne peut plus savoir ce
 * qu'un vieux reçu affirmait.
 *
 * Elle était restée à 1.0.0 pendant que le reçu gagnait l'âge de la référence runtime,
 * la qualification, les décomptes par section et le modèle à trois états — de sorte que
 * le reçu de référence du matin et celui de l'après-midi se déclaraient identiques en
 * affirmant des choses différentes. C'est le défaut que cette règle ferme.
 *
 * 1.0.0  cinq lectures, reçu, garde-fou de rédaction
 * 1.1.0  référence runtime datée, fenêtre de fraîcheur
 * 1.2.0  qualification des documents, hors des cinq
 * 1.3.0  décomptes par section, trois états, « vide » exige des sections décomptées
 */
export const CLIENT_VERSION = "lot-a-reception/1.6.0";

/** Mode de complétude attendu d'une lecture, selon son contrat réel. */
export type PaginationMode =
  /** Une seule réponse, pas de curseur au contrat. */
  | "single_page"
  /** Curseur `result.next` → `payload.after`, poursuivre jusqu'à `null`. */
  | "cursor_next"
  /** Curseur `result.nextCursor` → `payload.after`, poursuivre jusqu'à `null`. */
  | "cursor_next_cursor"
  /** Fenêtre bornée côté serveur, sans curseur : les N plus récents. */
  | "recent_window";

/**
 * Décompte d'une section d'un `result`.
 *
 * `count: null` signifie que la section est ABSENTE, donc INCONNUE — jamais zéro.
 * Confondre les deux ferait annoncer « vide » un espace dont on n'a pas lu la section,
 * et c'est exactement la faute que ce client refuse ailleurs (`null` n'est pas `0`,
 * une représentation non lue n'est pas une contradiction).
 *
 * Le nom de la section est une VALEUR, pas une clé : les clés de corps métier
 * (`originSubjects`, `persistedBriefs`…) sont interdites dans le reçu, et les utiliser
 * comme clés ici ferait rougir le garde-fou à juste titre.
 */
export interface SectionCount {
  readonly section: string;
  readonly count: number | null;
  /**
   * Pourquoi `count` vaut ce qu'il vaut. La distinction importe : une section NON
   * MESURÉE n'est pas une section inconnue. « Pas mesuré : aucun panel sélectionné »
   * se lit tout seul et dit quoi faire ; « clé non trouvée » laisse croire à un défaut
   * du client.
   *
   * - `counted`            : décompte réel, zéro compris. Un zéro connu est un zéro.
   * - `not_measured`       : le contrat détermine son absence, et la raison est connue.
   * - `absent_unexpected`  : absente là où la surface la garantit — défaut produit à
   *                          signaler, ou réponse ne venant pas de cette capacité.
   */
  /**
   * `unknown_to_this_client` sépare une ÉVOLUTION DU PRODUIT d'un DÉFAUT DE CONTRAT.
   * Les deux partageaient `absent_unexpected`, et la prose seule les distinguait : un
   * consommateur qui filtre sur `state` lisait donc un statut nouveau comme une
   * anomalie à signaler. La valeur inconnue n'est toujours PAS reportée — elle pourrait
   * porter du métier — mais elle n'est plus présentée comme un défaut.
   */
  readonly state:
    | "counted"
    | "not_measured"
    | "absent_unexpected"
    | "unknown_to_this_client";
  /** Raison lisible, sans recopier aucune valeur de réponse. */
  readonly why?: string;
}

/** Issue d'une validation de forme : conforme, ou non reçue avec le motif. */
export type ShapeCheck =
  | {
      ok: true;
      itemCount: number;
      notes: string[];
      /** Décomptes par section, quand la capacité en distingue plusieurs. */
      sections?: readonly SectionCount[];
    }
  | { ok: false; reason: string };

/** Longueur d'un tableau, ou `null` s'il est absent ou n'est pas un tableau. */
function countArray(v: unknown): number | null {
  return Array.isArray(v) ? v.length : null;
}

/**
 * Les écarts mesurés d'un run sont sous `gaps`, et sous rien d'autre.
 *
 * `items` existe dans le produit, mais c'est le nom de la PROJECTION MCP de la même
 * chose. Cette capacité est appelée par `/invoke`, qui rend le view-model brut, pas la
 * projection. Accepter `items` reviendrait donc à accepter un jour, sans s'en
 * apercevoir, une réponse qui ne vient pas de cette surface — exactement ce que la
 * garde de forme existe pour refuser. `opportunities`, `results` et `measuredGaps`
 * n'existent sous aucune forme comme clé de réponse.
 */
const RUN_GAPS_KEY = "gaps";

/**
 * Les CINQ états d'un run, union FERMÉE du produit.
 *
 * `gaps` n'existe que dans `ready`. Son absence dans les quatre autres n'est donc pas
 * inconnue : elle est DÉTERMINÉE par le statut, et la raison est connue. Et dans
 * `ready`, `gaps` est toujours présent — donc `gaps: []` y est un zéro CONNU.
 *
 * Cette liste vient du type, pas d'un relevé : aucune recherche textuelle ne l'aurait
 * trouvée, et la liste que ce client portait avant était fausse dans les deux sens
 * (`panel_selected`, `pending`, `running`, `failed` n'existent pas ; trois états réels
 * manquaient). C'est le refus de recopier une étiquette inconnue qui avait protégé le
 * reçu en attendant.
 */
const RUN_STATES: Readonly<Record<string, string>> = Object.freeze({
  ready: "run restituable : les écarts sont mesurés",
  no_panel_selected: "pas mesuré : aucun panel sélectionné",
  no_restituable_run: "pas mesuré : aucun run restituable",
  no_official_baseline: "pas mesuré : aucune référence officielle",
  analysis_context_missing: "pas mesuré : contexte d'analyse manquant",
});

/**
 * Décompte des écarts, et la RAISON de ce décompte, tirée du statut du run.
 */
function countRunGaps(run: unknown): SectionCount {
  const section = "écarts mesurés du run";
  if (!isPlainObject(run)) {
    return {
      section,
      count: null,
      state: "absent_unexpected",
      why: "runOpportunities n'est pas un objet — forme inattendue sur cette surface",
    };
  }
  const status = typeof run.status === "string" ? run.status : null;
  if (status === null || !(status in RUN_STATES)) {
    return {
      section,
      count: null,
      state: "unknown_to_this_client",
      why: "statut de run hors de l'union fermée connue — valeur NON reportée ; décompte indéterminable",
    };
  }
  if (status !== "ready") {
    return { section, count: null, state: "not_measured", why: RUN_STATES[status] };
  }
  const count = countArray(run[RUN_GAPS_KEY]);
  if (count === null) {
    return {
      section,
      count: null,
      state: "absent_unexpected",
      why: "run `ready` sans tableau `gaps`, que le contrat garantit — défaut à signaler",
    };
  }
  // Dans `ready`, `gaps` est toujours présent : un zéro y est un zéro CONNU.
  return { section, count, state: "counted", why: RUN_STATES.ready };
}

/**
 * Relevé de forme d'une réponse réellement reçue.
 *
 * POURQUOI CE N'EST PAS UNE VALIDATION. Le contrat de référence a été lu sur le CODE du
 * produit, pas observé sur une réponse : c'est plus solide qu'une supposition et moins
 * solide qu'une observation. Un écart ne prouve donc pas que le produit a tort — il peut
 * aussi vouloir dire que la lecture de code était incomplète, ou que la réponse ne vient
 * pas de cette capacité. Ce relevé DÉCRIT et n'arbitre pas.
 *
 * Il ne porte que des NOMS DE CLÉS et des étiquettes de vocabulaire connu : jamais une
 * valeur de réponse.
 */
export interface ShapeReport {
  /** `non_observe` tant qu'aucune réponse 200 n'a été reçue — l'état par défaut. */
  readonly match: "non_observe" | "conforme" | "ecart_observe";
  readonly expectedPresent: readonly string[];
  readonly expectedMissing: readonly string[];
  readonly unexpected: readonly string[];
  /** Observations descriptives, sans valeur de réponse et sans verdict. */
  readonly observations: readonly string[];
}

/** Relevé « rien d'observé », à porter tant qu'aucun 200 n'est arrivé. */
export const SHAPE_NOT_OBSERVED: ShapeReport = Object.freeze({
  match: "non_observe" as const,
  expectedPresent: Object.freeze([]),
  expectedMissing: Object.freeze([]),
  unexpected: Object.freeze([]),
  observations: Object.freeze([
    "aucune réponse 200 reçue : la forme réelle n'a pas été observée, et le contrat de référence reste une lecture de code",
  ]),
});

/**
 * Construit le relevé de forme en comparant les clés reçues au contrat de référence.
 *
 * Pour un `result` tabulaire, le relevé décrit la forme du PREMIER élément et le dit —
 * un tableau n'a pas de clés propres.
 */
export function buildShapeReport(
  result: unknown,
  expectedKeys: readonly string[],
  describe?: (result: unknown) => string[],
): ShapeReport {
  const observations: string[] = [];
  let subject: unknown = result;
  if (Array.isArray(result)) {
    if (result.length === 0) {
      observations.push(
        "result est un tableau VIDE : la forme de ses éléments n'a pas pu être observée",
      );
      return {
        match: "non_observe",
        expectedPresent: [],
        expectedMissing: [],
        unexpected: [],
        observations: [...observations, ...(describe?.(result) ?? [])],
      };
    }
    observations.push(
      `result est un tableau de ${result.length} élément(s) ; le relevé décrit le PREMIER`,
    );
    subject = result[0];
  }
  if (!isPlainObject(subject)) {
    return {
      match: "ecart_observe",
      expectedPresent: [],
      expectedMissing: [...expectedKeys],
      unexpected: [],
      observations: [
        ...observations,
        "la valeur examinée n'est pas un objet : aucune clé à relever",
        ...(describe?.(result) ?? []),
      ],
    };
  }
  const present = Object.keys(subject);
  const expectedPresent = expectedKeys.filter((k) => present.includes(k));
  const expectedMissing = expectedKeys.filter((k) => !present.includes(k));
  const unexpected = present.filter((k) => !expectedKeys.includes(k));
  if (expectedMissing.length > 0) {
    observations.push(
      `clé(s) attendue(s) absente(s) : ${expectedMissing.join(", ")} — soit le produit rend autre chose que ce que la lecture de code décrivait, soit cette réponse ne vient pas de cette capacité ; non tranché ici`,
    );
  }
  if (unexpected.length > 0) {
    observations.push(
      `clé(s) présente(s) et non décrite(s) par le contrat de référence : ${unexpected.join(", ")} — la lecture de code était peut-être incomplète ; ce n'est pas en soi un écart du produit`,
    );
  }
  if (expectedMissing.length === 0 && unexpected.length === 0) {
    observations.push("les clés reçues correspondent exactement au contrat de référence");
  }
  return {
    match: expectedMissing.length === 0 ? "conforme" : "ecart_observe",
    expectedPresent,
    expectedMissing,
    unexpected,
    observations: [...observations, ...(describe?.(result) ?? [])],
  };
}

export interface CapabilityDescriptor {
  readonly capabilityId: string;
  /** Payload du premier appel, littéral. */
  readonly initialPayload: Readonly<Record<string, unknown>>;
  /** Scope machine V1.1 exigé par la capacité. */
  readonly scope: "authority:read" | "content:write";
  readonly pagination: PaginationMode;
  /** Description humaine de la forme de `result`, pour le reçu et la doc. */
  readonly resultShape: string;
  /**
   * Valide la forme de `result` et compte les items.
   * Ne renvoie JAMAIS de contenu métier — seulement un compte et des notes
   * structurelles (ex. « originSubjects absent »).
   */
  readonly checkShape: (result: unknown) => ShapeCheck;
  /** Extrait le curseur de page suivante. `undefined` si la capacité n'en a pas. */
  readonly nextCursor?: (result: unknown) => unknown;
  /** Valide la forme d'un curseur non nul. */
  readonly validateCursor?: (cursor: unknown) => { ok: true } | { ok: false; reason: string };
  /** Limites documentées, reportées dans le reçu. */
  readonly limits: string;
  /**
   * Clés que le contrat de RÉFÉRENCE décrit — lu sur le code du produit, pas observé
   * sur une réponse. Sert au relevé de forme du premier 200, pas à valider.
   */
  readonly expectedKeys?: readonly string[];
  /** Observations de forme propres à la capacité, descriptives et sans valeur. */
  readonly describeShape?: (result: unknown) => string[];
}

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

const HEX64 = /^[0-9a-f]{64}$/;

/**
 * Les cinq statuts de l'union FERMÉE de `runOpportunities`. Une étiquette de cette
 * liste peut être reportée dans une note ; toute autre valeur est signalée sans être
 * recopiée — et signale alors une forme inattendue, pas une variante tolérable.
 *
 * La liste précédente était fausse dans les DEUX sens : elle portait quatre étiquettes
 * inexistantes et il lui manquait trois états réels. Elle vient maintenant du type.
 */
const KNOWN_RUN_STATUSES: readonly string[] = Object.freeze([
  "ready",
  "no_panel_selected",
  "no_restituable_run",
  "no_official_baseline",
  "analysis_context_missing",
]);

/**
 * `textos.get_opportunities@1` — objet avec `scope`, `persistedBriefs`,
 * `runOpportunities`, `originSubjects`.
 *
 * `originSubjects` est renseigné AVANT les branches liées à la disponibilité des
 * mesures : `runOpportunities.status === "no_panel_selected"` ne signifie donc PAS
 * « aucune source ». Si `originSubjects` manque, on le SIGNALE au lieu de l'effacer.
 */
const getOpportunities: CapabilityDescriptor = {
  capabilityId: "textos.get_opportunities@1",
  initialPayload: {},
  scope: "authority:read",
  pagination: "single_page",
  resultShape: "objet { scope, persistedBriefs, runOpportunities, originSubjects }",
  limits: "pas de pagination au contrat",
  // Lues sur le code du produit par F1 : le lecteur rend un retour unique à six champs.
  expectedKeys: Object.freeze([
    "scope",
    "persistedBriefs",
    "runOpportunities",
    "originSubjects",
    "productChangeOutcome",
    "valueLoop",
  ]),
  describeShape(result) {
    const out: string[] = [];
    if (!isPlainObject(result)) return out;
    const run = result.runOpportunities;
    if (!isPlainObject(run)) {
      out.push("runOpportunities n'est pas un objet — contraire au contrat de référence");
      return out;
    }
    const status = typeof run.status === "string" ? run.status : null;
    if (status === null) {
      out.push("runOpportunities.status absent ou non textuel — contraire au contrat de référence");
    } else if (status in RUN_STATES) {
      out.push(
        `runOpportunities.status appartient à l'union fermée de cinq états décrite par le contrat de référence`,
      );
      if (status === "ready") {
        out.push(
          Array.isArray(run[RUN_GAPS_KEY])
            ? "état `ready` et tableau `gaps` présent, comme le contrat le décrit"
            : "état `ready` SANS tableau `gaps`, que le contrat de référence décrit comme toujours présent — à vérifier côté produit, non tranché ici",
        );
      }
    } else {
      out.push(
        "runOpportunities.status HORS de l'union fermée décrite par le contrat de référence — valeur NON reportée ; sixième état possible, ou lecture de code incomplète",
      );
    }
    return out;
  },
  checkShape(result) {
    if (!isPlainObject(result)) return { ok: false, reason: "result n'est pas un objet" };
    const notes: string[] = [];
    for (const key of ["scope", "persistedBriefs", "runOpportunities"]) {
      if (!(key in result)) return { ok: false, reason: `champ attendu absent : ${key}` };
    }

    // TROIS SECTIONS DISTINCTES. « 3 sujets, 0 brief, 2 écarts » et « 0 sujet,
    // 3 briefs, 0 écart » ne décrivent pas le même espace et ne doivent pas rendre le
    // même nombre. Un total unique les écrasait, et un total tiré du SEUL
    // `originSubjects` effaçait les deux autres — au point d'annoncer « réussite
    // métier vide » un espace portant des briefs et des écarts mesurés.
    const subjects = countArray(result.originSubjects);
    const briefs = countArray(result.persistedBriefs);
    const sections: readonly SectionCount[] = Object.freeze([
      // `originSubjects` est TOUJOURS renseigné sur cette surface : l'affectation dans
      // le lecteur est inconditionnelle, et l'optionnel du type couvre les fixtures et
      // les sous-vues, pas `/invoke`. Son absence n'est donc pas une variante normale à
      // tolérer — c'est un défaut à signaler, ou une réponse d'une autre surface.
      subjects === null
        ? {
            section: "sujets d'origine",
            count: null,
            state: "absent_unexpected" as const,
            why: "le contrat de référence, lu sur le code du produit, le décrit comme toujours renseigné sur cette surface — soit le produit rend autre chose, soit cette réponse ne vient pas de cette capacité, soit la lecture de code était incomplète ; non tranché ici",
          }
        : { section: "sujets d'origine", count: subjects, state: "counted" as const },
      briefs === null
        ? {
            section: "briefs conservés",
            count: null,
            state: "absent_unexpected" as const,
            why: "champ attendu non tabulaire — forme inattendue",
          }
        : { section: "briefs conservés", count: briefs, state: "counted" as const },
      countRunGaps(result.runOpportunities),
    ]);

    // Chaque section dit son décompte OU la raison de son absence. Une section non
    // mesurée n'est pas une section inconnue, et aucune n'est effacée.
    for (const { section, count, state, why } of sections) {
      notes.push(
        state === "counted"
          ? `${section} : ${count}`
          : `${section} : ${state === "not_measured" ? "NON MESURÉ" : "ABSENTE (anormal)"} — ${why ?? "sans raison connue"} ; ce n'est pas « aucun »`,
      );
    }

    const run = result.runOpportunities;
    if (isPlainObject(run) && typeof run.status === "string") {
      // On ne recopie JAMAIS une valeur de réponse telle quelle dans une note : les
      // notes entrent dans le reçu, et une valeur libre y ferait entrer du corps
      // métier sans faire rougir le garde-fou. Seules les étiquettes du vocabulaire
      // connu sont reportées ; toute autre est signalée SANS être recopiée.
      if (KNOWN_RUN_STATUSES.includes(run.status)) {
        notes.push(`runOpportunities.status = ${JSON.stringify(run.status)}`);
        if (run.status === "no_panel_selected") {
          notes.push(
            "no_panel_selected porte sur la disponibilité des mesures — n'implique PAS « aucune source »",
          );
        }
      } else {
        notes.push(
          "runOpportunities.status hors du vocabulaire connu — signalé, valeur NON reportée",
        );
      }
    }

    // Le total ne somme que les sections CONNUES. Les inconnues ne valent pas 0, et
    // c'est `client.ts` qui refuse d'en conclure « vide ».
    const itemCount = sections.reduce((sum, s) => sum + (s.count ?? 0), 0);
    return { ok: true, itemCount, notes, sections };
  },
};

/**
 * `textos.list_competitor_candidates@1` — `{ items, next }`.
 *
 * La liste ne contient que les candidats AYANT UNE ANCRE, et chaque item porte
 * l'ancre LA PLUS RÉCENTE, pas son histoire.
 */
const listCompetitorCandidates: CapabilityDescriptor = {
  capabilityId: "textos.list_competitor_candidates@1",
  initialPayload: { limit: 100 },
  scope: "authority:read",
  pagination: "cursor_next",
  resultShape: "{ items: [...], next: string|null }",
  expectedKeys: Object.freeze(["items", "next"]),
  limits:
    "limite 1–100 (défaut 40) ; curseur `next` = 64 caractères hexadécimaux ; " +
    "seuls les candidats ayant une ancre, chacun avec son ancre la plus récente (pas l'historique)",
  checkShape(result) {
    if (!isPlainObject(result)) return { ok: false, reason: "result n'est pas un objet" };
    if (!Array.isArray(result.items)) return { ok: false, reason: "result.items n'est pas un tableau" };
    if (!("next" in result)) return { ok: false, reason: "champ `next` absent" };
    const next = result.next;
    if (next !== null && typeof next !== "string") {
      return { ok: false, reason: "`next` n'est ni une chaîne ni null" };
    }
    return { ok: true, itemCount: result.items.length, notes: [] };
  },
  nextCursor: (result) => (isPlainObject(result) ? result.next : undefined),
  validateCursor(cursor) {
    if (typeof cursor !== "string") return { ok: false, reason: "curseur non textuel" };
    if (!HEX64.test(cursor)) {
      return { ok: false, reason: "curseur hors contrat (64 hexadécimaux attendus)" };
    }
    return { ok: true };
  },
};

/**
 * `textos.list_accepted_briefs@1` — `{ briefs }`, scope `content:write`, sans pagination.
 *
 * Les identifiants liés aux mesures peuvent être nuls selon l'origine.
 * La présence d'un brouillon n'établit NI sa qualité NI sa publication.
 */
const listAcceptedBriefs: CapabilityDescriptor = {
  capabilityId: "textos.list_accepted_briefs@1",
  initialPayload: {},
  scope: "content:write",
  pagination: "single_page",
  resultShape: "{ briefs: [...] }",
  expectedKeys: Object.freeze(["briefs"]),
  limits:
    "pas de pagination ; identifiants de mesure possiblement nuls selon l'origine ; " +
    "la présence d'un brouillon n'établit ni sa qualité ni sa publication",
  checkShape(result) {
    if (!isPlainObject(result)) return { ok: false, reason: "result n'est pas un objet" };
    if (!Array.isArray(result.briefs)) return { ok: false, reason: "result.briefs n'est pas un tableau" };
    return { ok: true, itemCount: result.briefs.length, notes: [] };
  },
};

/**
 * `textos.list_documents@1` — UN TABLEAU DIRECTEMENT, pas `{ documents: [...] }`.
 * Scope `content:write`.
 *
 * Au maximum les 50 jobs d'import les plus récents, SANS curseur. Un résultat de 50
 * ne dit RIEN du nombre de documents plus anciens. Un document listé en échec ne
 * contient pas forcément de texte exploitable.
 */
const DOCUMENTS_WINDOW = 50;

const listDocuments: CapabilityDescriptor = {
  capabilityId: "textos.list_documents@1",
  initialPayload: {},
  scope: "content:write",
  pagination: "recent_window",
  resultShape: "tableau directement (PAS { documents: [...] })",
  // Le relevé décrira la forme du premier job d'import reçu.
  expectedKeys: Object.freeze(["jobId", "originalName", "status", "createdAt", "failureCode"]),
  limits:
    `au maximum les ${DOCUMENTS_WINDOW} jobs d'import les plus récents, sans curseur ; ` +
    "un résultat plein ne dit rien des documents plus anciens — aucun inventaire historique exhaustif ; " +
    "un document en échec ne contient pas forcément de texte exploitable",
  checkShape(result) {
    if (!Array.isArray(result)) {
      // Piège de contrat : refuser explicitement l'enveloppe { documents: [...] }.
      if (isPlainObject(result) && Array.isArray(result.documents)) {
        return {
          ok: false,
          reason: "result est { documents: [...] } alors que le contrat attend un tableau direct",
        };
      }
      return { ok: false, reason: "result n'est pas un tableau" };
    }
    const notes: string[] = [];
    if (result.length >= DOCUMENTS_WINDOW) {
      notes.push(
        `fenêtre atteinte (${result.length} ≥ ${DOCUMENTS_WINDOW}) — ne dit rien des documents plus anciens`,
      );
    }
    let failed = 0;
    let withProvenance = 0;
    for (const doc of result) {
      if (!isPlainObject(doc)) continue;
      if (doc.status === "failed" || typeof doc.failureCode === "string") failed += 1;
      if (doc.provenance !== undefined && doc.provenance !== null) withProvenance += 1;
    }
    notes.push(`jobs en échec : ${failed} (un échec ne garantit aucun texte exploitable)`);
    notes.push(`jobs portant une provenance (texte transmis par un assistant) : ${withProvenance}`);
    return { ok: true, itemCount: result.length, notes };
  },
};

/**
 * `textos.list_github_connections@1` — `{ connections, nextCursor, providerVerification }`.
 *
 * `providerVerification: "not_checked"` INTERDIT de conclure que l'accès au
 * fournisseur GitHub a été testé : cette lecture n'appelle pas GitHub.
 */
const listGithubConnections: CapabilityDescriptor = {
  capabilityId: "textos.list_github_connections@1",
  initialPayload: { limit: 100 },
  scope: "authority:read",
  pagination: "cursor_next_cursor",
  resultShape: '{ connections: [...], nextCursor: string|null, providerVerification: "not_checked" }',
  expectedKeys: Object.freeze(["connections", "nextCursor", "providerVerification"]),
  limits:
    "limite 1–100 (défaut 25) ; curseur `nextCursor` opaque, 128 caractères au plus ; " +
    'providerVerification "not_checked" — cette lecture n\'appelle pas GitHub, ' +
    "aucune conclusion sur l'accès au fournisseur",
  checkShape(result) {
    if (!isPlainObject(result)) return { ok: false, reason: "result n'est pas un objet" };
    if (!Array.isArray(result.connections)) {
      return { ok: false, reason: "result.connections n'est pas un tableau" };
    }
    if (!("nextCursor" in result)) return { ok: false, reason: "champ `nextCursor` absent" };
    const cursor = result.nextCursor;
    if (cursor !== null && typeof cursor !== "string") {
      return { ok: false, reason: "`nextCursor` n'est ni une chaîne ni null" };
    }
    const notes: string[] = [];
    if (result.providerVerification === "not_checked") {
      notes.push(
        'providerVerification = "not_checked" — accès au fournisseur GitHub NON testé par cette lecture',
      );
    } else {
      // Même règle : la valeur inattendue est signalée, pas recopiée.
      notes.push(
        "providerVerification porte une valeur inattendue — signalée, valeur NON reportée ; " +
          "aucune conclusion sur l'accès au fournisseur GitHub",
      );
    }
    return { ok: true, itemCount: result.connections.length, notes };
  },
  nextCursor: (result) => (isPlainObject(result) ? result.nextCursor : undefined),
  validateCursor(cursor) {
    if (typeof cursor !== "string") return { ok: false, reason: "curseur non textuel" };
    if (cursor.length === 0) return { ok: false, reason: "curseur vide" };
    if (cursor.length > 128) return { ok: false, reason: "curseur hors contrat (> 128 caractères)" };
    return { ok: true };
  },
};

/**
 * Champs STRUCTURELS d'un job d'import : les seuls que l'export porte par défaut.
 * Aucun n'est un contenu rédactionnel, donc cet ensemble est transmissible.
 *
 * Suffisent à qualifier un import en échec par ÉLIMINATION : en qualifiant tous les
 * jobs de la fenêtre, un job unique en échec s'identifie sans aucun titre. C'est
 * l'arbitrage retenu avec F1 — il évite la décision sur les titres au lieu de la
 * prendre à la place de l'humain.
 */
export const DOCUMENT_DETAIL_FIELDS: readonly string[] = Object.freeze([
  "jobId",
  "status",
  "createdAt",
  "failureCode",
]);

/**
 * Champs de TITRE : contenu métier privé. Jamais dans le reçu, jamais dans l'export
 * par défaut, et jamais transmis dans une conversation. Ils n'entrent dans l'export
 * local que sur un second accord explicite, distinct de celui de l'export.
 */
export const DOCUMENT_TITLE_FIELDS: readonly string[] = Object.freeze(["originalName"]);

/**
 * Projette un job d'import sur les champs autorisés.
 *
 * Par défaut : les quatre champs structurels seulement. `includeTitles` ajoute les
 * titres — contenu privé, réservé à un fichier local, sur demande explicite.
 * Cette projection n'alimente JAMAIS le reçu.
 */
export function projectDocumentDetail(
  doc: unknown,
  includeTitles = false,
): Record<string, unknown> | null {
  if (!isPlainObject(doc)) return null;
  const fields = includeTitles
    ? [...DOCUMENT_DETAIL_FIELDS, ...DOCUMENT_TITLE_FIELDS]
    : DOCUMENT_DETAIL_FIELDS;
  const out: Record<string, unknown> = {};
  for (const field of fields) {
    if (field in doc) out[field] = doc[field];
  }
  return out;
}

/* ------------------------------------------------------------------------- */
/* Lecture de QUALIFICATION — hors des cinq, et explicitement à part          */
/* ------------------------------------------------------------------------- */

/**
 * `textos.read_document@1` — N'EST PAS une des cinq lectures de la réception P01.
 *
 * Elle a été ajoutée au mandat APRÈS coup, sur correction de F1 relayant une remarque
 * de Marc : les quatre champs structurels d'un job ne suffisent pas à qualifier une
 * lecture. Un PDF image-seule rend `status: succeeded`, `failureCode: null` et ZÉRO
 * bloc — avec les seuls champs du job, ce cas se lit comme une réussite alors que le
 * texte n'est pas exploitable.
 *
 * Exposition VÉRIFIÉE par moi le 2026-12-03 à 06:03 UTC sur l'hôte de la recette, au
 * moyen du discriminant 401/404 : `textos.read_document@1` rend 401, tandis que
 * `textos.read_document@2`, `textos.read_documents@1` et `textos.get_document@1`
 * rendent 404 `not_found`. Elle est donc bien exposée sous ce nom exact.
 *
 * En revanche la FORME de son `result` n'est PAS vérifiée : elle est décrite par F1 et
 * aucune réponse 200 n'a pu être observée faute de jeton. La validation est donc
 * TOLÉRANTE et SIGNALE ce qui manque, au lieu de rejeter une forme réelle qu'on ne
 * connaît pas encore — ou, pire, de conclure en l'absence de champs.
 *
 * Elle reste exclue de `CAPABILITIES` : la réception P01 porte sur CINQ lectures, et
 * ajouter une sixième au compte masquerait le changement de périmètre.
 */
export const QUALIFICATION_CAPABILITY_ID = "textos.read_document@1";

const readDocument: CapabilityDescriptor = {
  capabilityId: QUALIFICATION_CAPABILITY_ID,
  // Le `jobId` vient de `textos.list_documents@1` ; il est fourni par appel.
  initialPayload: {},
  scope: "content:write",
  pagination: "single_page",
  resultShape: "FORME NON VÉRIFIÉE — décrite par F1 : quality, warnings, blocs",
  limits:
    "hors des cinq lectures de la réception P01 ; forme de `result` non vérifiée (aucun 200 observé) ; " +
    "l'absence de quality, warnings ou nombre de blocs ne vaut PAS « aucun problème » — elle rend la qualification inconsistante",
  checkShape(result) {
    if (!isPlainObject(result)) {
      return { ok: false, reason: "result n'est pas un objet" };
    }
    const notes: string[] = [];
    const extracted = extractDocumentSignals(result);
    for (const [field, value] of [
      ["quality", extracted.quality],
      ["warnings", extracted.warningCount],
      ["blockCount", extracted.blockCount],
    ] as const) {
      if (value === null || value === undefined) {
        notes.push(`${field} ABSENT de la réponse — signalé, ne vaut PAS « aucun problème »`);
      }
    }
    return { ok: true, itemCount: 1, notes };
  },
};

/** Signaux extraits d'une lecture de document. `null` = absent, jamais 0 par défaut. */
export interface DocumentSignals {
  readonly quality: unknown;
  readonly warningCount: number | null;
  readonly blockCount: number | null;
}

/**
 * Extrait les trois signaux d'une lecture de document, de façon défensive.
 *
 * Un champ absent rend `null`, JAMAIS `0` : confondre « aucun bloc » et « nombre de
 * blocs inconnu » est exactement l'erreur qui ferait passer un document non
 * exploitable pour une réussite.
 */
export function extractDocumentSignals(result: unknown): DocumentSignals {
  if (!isPlainObject(result)) return { quality: null, warningCount: null, blockCount: null };
  const warnings = result.warnings;
  const warningCount = Array.isArray(warnings)
    ? warnings.length
    : typeof result.warningCount === "number"
      ? result.warningCount
      : null;
  let blockCount: number | null = null;
  if (typeof result.blockCount === "number") blockCount = result.blockCount;
  else if (Array.isArray(result.blocks)) blockCount = result.blocks.length;
  else if (Array.isArray(result.content)) blockCount = result.content.length;
  return {
    quality: result.quality === undefined ? null : result.quality,
    warningCount,
    blockCount,
  };
}

/** Les cinq lectures, figées, dans l'ordre d'exécution du reçu. */
export const CAPABILITIES: readonly CapabilityDescriptor[] = Object.freeze([
  getOpportunities,
  listCompetitorCandidates,
  listAcceptedBriefs,
  listDocuments,
  listGithubConnections,
]);

export const CAPABILITY_IDS: readonly string[] = Object.freeze(CAPABILITIES.map((c) => c.capabilityId));

/**
 * Toutes les capacités que cet outil sait appeler : les cinq de la réception, PLUS la
 * lecture de qualification. Toute autre valeur est refusée ici, pas sur le réseau.
 */
const KNOWN: readonly CapabilityDescriptor[] = Object.freeze([...CAPABILITIES, readDocument]);

/** Résout un `capabilityId` connu. Toute autre valeur est refusée ici, pas sur le réseau. */
export function resolveCapability(capabilityId: string): CapabilityDescriptor {
  const found = KNOWN.find((c) => c.capabilityId === capabilityId);
  if (!found) {
    throw new Error(
      `capabilityId hors périmètre Lot A : ${JSON.stringify(capabilityId)}. ` +
        `Les cinq lectures figées sont : ${CAPABILITY_IDS.join(", ")}` +
        `, plus la lecture de qualification ${QUALIFICATION_CAPABILITY_ID}`,
    );
  }
  return found;
}
