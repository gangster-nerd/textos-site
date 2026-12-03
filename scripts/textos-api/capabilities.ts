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

/** Version du client opérateur, reportée dans chaque reçu. */
export const CLIENT_VERSION = "lot-a-reception/1.0.0";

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
 * Clés sous lesquelles les écarts mesurés d'un run PEUVENT se trouver.
 *
 * Aucune réponse 200 n'a été observée : cette liste est une hypothèse, pas un contrat.
 * Si aucune ne porte de tableau, le décompte est `null` — inconnu — et c'est signalé.
 * On ne rend jamais 0 faute d'avoir trouvé la clé.
 */
const RUN_GAP_KEYS: readonly string[] = Object.freeze([
  "opportunities",
  "gaps",
  "items",
  "results",
  "measuredGaps",
]);

function countRunGaps(run: unknown): { count: number | null; key: string | null } {
  if (!isPlainObject(run)) return { count: null, key: null };
  for (const key of RUN_GAP_KEYS) {
    const v = run[key];
    if (Array.isArray(v)) return { count: v.length, key };
  }
  return { count: null, key: null };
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
}

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

const HEX64 = /^[0-9a-f]{64}$/;

/**
 * Vocabulaire connu de `runOpportunities.status`. Une étiquette de cette liste peut
 * être reportée dans une note ; toute autre valeur est signalée sans être recopiée.
 *
 * La liste est forcément incomplète — nous n'avons pas observé de réponse 200. C'est
 * précisément pourquoi le défaut est de NE PAS recopier.
 */
const KNOWN_RUN_STATUSES: readonly string[] = Object.freeze([
  "no_panel_selected",
  "panel_selected",
  "ready",
  "pending",
  "running",
  "failed",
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
    const gaps = countRunGaps(result.runOpportunities);
    const sections: readonly SectionCount[] = Object.freeze([
      { section: "sujets d'origine", count: subjects },
      { section: "briefs conservés", count: briefs },
      { section: "écarts mesurés du run", count: gaps.count },
    ]);

    // Une section absente est INCONNUE, pas vide — et c'est dit, pas effacé.
    for (const { section, count } of sections) {
      notes.push(
        count === null
          ? `${section} : section ABSENTE de la réponse — INCONNUE, ce n'est pas « aucun »`
          : `${section} : ${count}`,
      );
    }
    if (gaps.count === null && isPlainObject(result.runOpportunities)) {
      notes.push(
        "aucun tableau d'écarts trouvé sous runOpportunities parmi les clés supposées — décompte inconnu, pas zéro",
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
    const itemCount = (subjects ?? 0) + (briefs ?? 0) + (gaps.count ?? 0);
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
