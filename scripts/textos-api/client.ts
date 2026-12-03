/**
 * Lot A — Client opérateur minimal pour les cinq lectures de `/invoke`.
 *
 * LE JETON : ce module n'écrit, ne lit ni ne journalise AUCUN en-tête `Authorization`.
 * Il n'envoie que `content-type` et `accept`. Aucun en-tête de réponse n'est conservé.
 *
 * CE QU'IL NE SAIT PAS, ET N'AFFIRME DONC PAS : si une identification est ajoutée en
 * transit. Un secret réseau enregistré sur l'environnement pour un hôte est injecté par
 * le proxy et reste invisible à ce code. Son existence est une propriété de
 * l'ENVIRONNEMENT, pas de ce client, et elle se vérifie là-bas — mesuré le 2026-12-03 à
 * 09:26Z : aucun secret réseau n'existait pour aucun hôte TextOS, donc rien n'était
 * injecté et les 401 observés portaient une requête SANS AUCUNE IDENTIFICATION.
 *
 * Le mandat d'origine affirmait l'injection comme un mécanisme en place. C'était une
 * intention, pas un état du système, et elle a été citée ici comme un fait pendant une
 * journée avant d'être vérifiée.
 *
 * TRANSPORT : `redirect: "manual"`. Aucune redirection n'est suivie — un autre alias
 * sert le même déploiement mais n'est PAS le même nom d'hôte, et le secret réseau est
 * enregistré par hôte.
 */

import {
  CAPABILITIES,
  type CapabilityDescriptor,
  type DocumentSignals,
  QUALIFICATION_CAPABILITY_ID,
  SHAPE_NOT_OBSERVED,
  type SectionCount,
  type ShapeCheck,
  type ShapeReport,
  buildShapeReport,
  extractDocumentSignals,
  projectDocumentDetail,
  resolveCapability,
} from "./capabilities";

/** Verdict de réception d'un appel unitaire. */
export type Verdict = "received" | "refused" | "not_received";

/**
 * Codes de diagnostic. Chacun est adossé à une ligne du tableau de diagnostics
 * permis : voir `PERMITTED_DIAGNOSIS` / `NEVER_WRITE`.
 */
export type DiagnosticCode =
  | "ok"
  | "refused_401_no_authentication_received"
  | "refused_403"
  | "refused_404_not_found"
  | "refused_503_api_temporarily_disabled"
  | "refused_503_api_control_plane_not_ready"
  | "refused_other_problem"
  | "redirect_not_followed"
  | "http_ok_html"
  | "http_ok_non_json"
  | "http_ok_wrong_kind"
  | "http_202_job_not_inline"
  | "http_ok_capability_mismatch"
  | "http_ok_shape_unexpected"
  | "http_ok_missing_trace_id"
  | "non_json_body"
  | "network_error"
  | "timeout";

/** Diagnostic PERMIS pour chaque observation. */
export const PERMITTED_DIAGNOSIS: Readonly<Record<DiagnosticCode, string>> = Object.freeze({
  ok: "réussite conforme au contrat inline",
  // Nommé d'après ce que l'observation permet, et non d'après le code du serveur.
  // Un 401 ne distingue PAS un jeton invalide d'un jeton absent, ni d'un jeton valide
  // refusé pour autre chose. L'ancien nom, `refused_401_invalid_bearer_token`, reprenait
  // le code serveur et affirmait donc que le jeton était mauvais — une affirmation de
  // trop, qui circule plus loin que sa table (reçu, message, capture) et sans elle. Le
  // code serveur exact reste conservé et imprimé à part, sous `problemCodes`.
  refused_401_no_authentication_received:
    "authentification non reçue dans cet exécutant",
  refused_403:
    "refus applicatif — lire le code précis (capability_not_enabled, operation_disabled, refus de contrat)",
  refused_404_not_found:
    "404 not_found ne distingue PAS à lui seul QUATRE cas : une capacité non exposée, une VERSION non exposée d'une capacité qui existe, un espace non autorisé masqué, ou une ressource absente — vérifier le cas exact (traceId, capacité, hôte, espace conservés)",
  refused_503_api_temporarily_disabled: "interrupteur runtime/capacité à faire vérifier",
  refused_503_api_control_plane_not_ready: "control plane à vérifier",
  refused_other_problem: "refus JSON au niveau supérieur — conserver code, status, traceId",
  redirect_not_followed: "transport ou contrat inattendu — redirection non suivie",
  http_ok_html: "transport ou contrat inattendu — HTML en 200, pas une réponse métier",
  http_ok_non_json: "transport ou contrat inattendu — corps non JSON",
  http_ok_wrong_kind: "contrat inattendu — `kind` n'est pas \"result\"",
  http_202_job_not_inline: "HTTP 202 kind:job ne correspond pas au contrat inline de ces cinq lectures",
  http_ok_capability_mismatch: "contrat inattendu — capabilityId renvoyé différent du capabilityId demandé",
  http_ok_shape_unexpected: "contrat inattendu — forme de `result` non conforme ; non reçu",
  http_ok_missing_trace_id: "contrat inattendu — traceId absent ou vide ; non reçu",
  non_json_body: "transport ou contrat inattendu — corps non JSON",
  network_error: "appel non reçu — détail technique borné",
  timeout: "appel non reçu — délai dépassé, détail technique borné",
});

/** Formulations INTERDITES, par observation. Reportées dans le reçu comme garde-fou. */
export const NEVER_WRITE: Readonly<Record<DiagnosticCode, readonly string[]>> = Object.freeze({
  ok: [],
  refused_401_no_authentication_received: ["API indisponible", "accès métier validé"],
  refused_403: ["scope absent (sur le seul statut)"],
  refused_404_not_found: ["capacité non exposée (comme conclusion)"],
  refused_503_api_temporarily_disabled: ["jeton faux"],
  refused_503_api_control_plane_not_ready: ["liste vide"],
  refused_other_problem: [],
  redirect_not_followed: ["réponse métier"],
  http_ok_html: ["réponse métier"],
  http_ok_non_json: ["réponse métier"],
  http_ok_wrong_kind: ["réponse métier"],
  http_202_job_not_inline: ["réponse métier"],
  http_ok_capability_mismatch: ["réponse métier"],
  http_ok_shape_unexpected: ["réponse métier"],
  http_ok_missing_trace_id: ["réponse métier"],
  non_json_body: ["réponse métier"],
  network_error: ["absence de sources"],
  timeout: ["absence de sources"],
});

/**
 * Notes attachées à un diagnostic. Elles portent ce qu'on peut inférer de
 * l'observation — et la DIRECTION de l'inférence.
 *
 * Vérifié sur l'hôte de la recette le 2026-12-03 à 05:48 UTC, et corroboré par un
 * témoin de F1 : `textos.get_opportunities@1` rend 401, tandis que
 * `textos.does_not_exist@1` et `textos.get_opportunities@99` rendent 404 `not_found`.
 * La route vérifie donc l'exposition AVANT l'authentification.
 *
 * Le cas `@99` — une VERSION inexistante d'une capacité qui existe — n'était pas dans
 * le témoin de F1. Il porte le nombre de cas qu'un 404 recouvre de trois à quatre.
 */
export const DIAGNOSTIC_NOTES: Readonly<Partial<Record<DiagnosticCode, readonly string[]>>> =
  Object.freeze({
    refused_401_no_authentication_received: Object.freeze([
      "un 401 atteste que la capacité EST exposée sur cet hôte : la route vérifie l'exposition avant l'authentification (vérifié le 2026-12-03T05:48Z sur cet hôte, témoin F1)",
      "cette inférence ne va QUE dans ce sens — voir le diagnostic 404",
    ]),
    refused_404_not_found: Object.freeze([
      "l'inférence inverse est INVALIDE : un 404 n'établit PAS qu'une capacité n'est pas exposée",
      "il recouvre quatre cas indiscernables sur ce seul statut : capacité absente, VERSION absente d'une capacité qui existe, espace non autorisé masqué, ressource absente",
      "la version absente est mesurée : textos.get_opportunities@99 rend 404 alors que @1 rend 401 (vérifié le 2026-12-03T05:48Z sur cet hôte)",
    ]),
  });

/** État de complétude d'une lecture. */
export type Completeness =
  /** Curseur épuisé jusqu'à `null`. */
  | "complete"
  /** Interrompue : curseur répété, page invalide, erreur intermédiaire, ou borne atteinte. */
  | "partial"
  /** Pas de pagination au contrat. */
  | "single_page"
  /** Fenêtre bornée côté serveur (50 jobs les plus récents, sans curseur). */
  | "recent_window";

/** Problème JSON de `/invoke` : `code`, `status`, `traceId` AU NIVEAU SUPÉRIEUR. */
export interface ProblemSummary {
  /** URN structurée du problème. */
  readonly type: string | null;
  /** Statut porté par le corps du problème (niveau supérieur), distinct du statut HTTP. */
  readonly bodyStatus: number | null;
  readonly code: string | null;
  readonly traceId: string | null;
  // `title` et `detail` sont ABSENTS À DESSEIN. Ce sont des messages d'erreur libres,
  // que le reçu exclut ; les retenir ici ne servait rien et laissait du texte arbitraire
  // dans la mémoire du client, prêt à ressortir si quelqu'un sérialisait un ReadOutcome.
  // On ne conserve pas ce qu'on s'est engagé à ne pas rapporter.
}

/** Trace d'une page reçue. Ne porte AUCUN corps métier. */
export interface PageRecord {
  readonly pageIndex: number;
  readonly httpStatus: number | null;
  /** `kind` de l'enveloppe tel qu'observé — le critère de réception, pas une déduction. */
  readonly envelopeKind: string | null;
  readonly verdict: Verdict;
  readonly diagnostic: DiagnosticCode;
  readonly traceId: string | null;
  readonly itemCount: number;
  /** Présence/forme du curseur renvoyé, jamais sa valeur. */
  readonly cursorState: "absent" | "null" | "present_valid" | "present_invalid" | "repeated";
  readonly notes: readonly string[];
  readonly problem: ProblemSummary | null;
  readonly durationMs: number;
}

/** Résultat d'une lecture complète (une capacité, une ou plusieurs pages). */
export interface ReadOutcome {
  readonly capabilityId: string;
  readonly scope: CapabilityDescriptor["scope"];
  readonly resultShape: string;
  readonly limits: string;
  readonly verdict: Verdict;
  readonly diagnostic: DiagnosticCode;
  readonly permittedDiagnosis: string;
  readonly neverWrite: readonly string[];
  readonly completeness: Completeness;
  /** Motif de l'interruption, quand `completeness === "partial"`. */
  readonly partialReason: string | null;
  /** Pages RÉELLEMENT reçues (pas demandées). */
  readonly pagesReceived: number;
  readonly itemCount: number;
  /**
   * Réussite métier vide : `result` bien formé, toutes les sections pertinentes
   * CONNUES, et toutes vides. Jamais une panne — et jamais déduite d'une section
   * absente.
   */
  readonly businessEmpty: boolean;
  /**
   * Au moins une section n'est pas décomptée, donc « vide » ne peut pas être ÉTABLI.
   *
   * Nommé d'après ce qu'on ne peut pas conclure, et non d'après une ignorance : une
   * section `not_measured` n'est PAS inconnue — le contrat détermine son absence et la
   * raison est connue. Appeler cela « inconnu » laisserait croire à un défaut du client
   * là où le produit dit simplement que la mesure n'a pas eu lieu.
   */
  readonly emptinessNotEstablished: boolean;
  /** Décomptes par section, pour les capacités qui en distinguent plusieurs. */
  readonly sections: readonly SectionCount[];
  /**
   * Relevé de forme du premier 200 reçu : quelles clés sont arrivées, lesquelles
   * manquaient, et si cela correspond au contrat de RÉFÉRENCE — lu sur le code du
   * produit, pas observé. `non_observe` tant qu'aucun 200 n'est arrivé.
   */
  readonly shapeReport: ShapeReport;
  readonly traceIds: readonly string[];
  readonly notes: readonly string[];
  readonly pages: readonly PageRecord[];
  /**
   * Détail des jobs d'import, projeté sur les cinq champs autorisés. Rempli
   * UNIQUEMENT pour `textos.list_documents@1` et UNIQUEMENT si
   * `collectDocumentsDetail` est demandé. N'entre JAMAIS dans le reçu.
   */
  readonly documentsDetail?: readonly Record<string, unknown>[];
  /**
   * Trois signaux structurels d'une lecture de document, pour
   * `textos.read_document@1` uniquement. Aucun contenu, aucun titre. `null` sur un
   * champ absent — jamais 0 par défaut.
   */
  readonly documentSignals?: DocumentSignals;
}

export interface ClientOptions {
  /** Hôte, en un seul morceau, sans schéma. */
  readonly host: string;
  readonly workspaceId: string;
  /** Borne de sécurité sur le nombre de pages d'une lecture paginée. */
  readonly maxPages?: number;
  readonly timeoutMs?: number;
  /** Injection pour les contrôles locaux. Par défaut : `globalThis.fetch`. */
  readonly fetchImpl?: typeof fetch;
  /**
   * Collecte le détail des jobs d'import de `textos.list_documents@1`, projeté sur
   * les cinq champs autorisés. Contenu métier privé : jamais dans le reçu, et
   * seulement sur demande explicite de l'opérateur.
   */
  readonly collectDocumentsDetail?: boolean;
  /**
   * Ajoute les TITRES de documents au détail collecté. Contenu métier privé :
   * second accord explicite, distinct de `collectDocumentsDetail`, et destiné à un
   * fichier local — jamais à une transmission.
   */
  readonly includeDocumentTitles?: boolean;
}

const DEFAULT_MAX_PAGES = 50;
const DEFAULT_TIMEOUT_MS = 30_000;

export function invokeUrl(host: string, workspaceId: string): string {
  return `https://${host}/api/v1/workspaces/${workspaceId}/invoke`;
}

function readProblem(body: unknown, httpStatus: number): ProblemSummary {
  const o = (typeof body === "object" && body !== null ? body : {}) as Record<string, unknown>;
  // Les erreurs de /invoke portent code/status/traceId AU NIVEAU SUPÉRIEUR.
  // Un lecteur qui n'inspecterait que `error.code` perdrait le diagnostic :
  // on lit le niveau supérieur, et on ne retombe sur `error.code` qu'en dernier ressort.
  const nested = (typeof o.error === "object" && o.error !== null ? o.error : {}) as Record<string, unknown>;
  const code =
    typeof o.code === "string" ? o.code : typeof nested.code === "string" ? nested.code : null;
  return {
    type: typeof o.type === "string" ? o.type : null,
    bodyStatus: typeof o.status === "number" ? o.status : httpStatus,
    code,
    traceId: typeof o.traceId === "string" && o.traceId.length > 0 ? o.traceId : null,
  };
}

function classifyProblem(httpStatus: number, problem: ProblemSummary): DiagnosticCode {
  // Apparié sur le code serveur littéral `invalid_bearer_token`, que le reçu conserve
  // sous `problemCodes` ; le diagnostic, lui, ne nomme que l'authentification non reçue.
  if (httpStatus === 401 && problem.code === "invalid_bearer_token") {
    return "refused_401_no_authentication_received";
  }
  if (httpStatus === 403) return "refused_403";
  if (httpStatus === 404 && problem.code === "not_found") return "refused_404_not_found";
  if (httpStatus === 503 && problem.code === "api_temporarily_disabled") {
    return "refused_503_api_temporarily_disabled";
  }
  if (httpStatus === 503 && problem.code === "api_control_plane_not_ready") {
    return "refused_503_api_control_plane_not_ready";
  }
  return "refused_other_problem";
}

function looksLikeHtml(text: string): boolean {
  const head = text.slice(0, 512).trimStart().toLowerCase();
  return head.startsWith("<!doctype html") || head.startsWith("<html") || head.startsWith("<!--");
}

interface RawPage {
  readonly httpStatus: number | null;
  /**
   * Le discriminant `kind` de l'enveloppe, tel qu'OBSERVÉ. C'est le seul critère de
   * réception : une enveloppe dont `kind` n'est pas "result" n'est pas un résultat,
   * quel que soit son code HTTP. `null` quand aucune enveloppe n'a été lue.
   */
  readonly envelopeKind?: string | null;
  readonly verdict: Verdict;
  readonly diagnostic: DiagnosticCode;
  readonly traceId: string | null;
  readonly problem: ProblemSummary | null;
  /** `result` brut, utilisé en mémoire seulement. Jamais écrit dans un reçu. */
  readonly result: unknown;
  readonly shape: ShapeCheck | null;
  readonly durationMs: number;
}

/** Un appel unitaire. Ne suit aucune redirection. */
async function callOnce(
  capability: CapabilityDescriptor,
  payload: Record<string, unknown>,
  opts: ClientOptions,
): Promise<RawPage> {
  const fetchImpl = opts.fetchImpl ?? globalThis.fetch;
  const url = invokeUrl(opts.host, opts.workspaceId);
  const started = Date.now();
  const body = JSON.stringify({ capabilityId: capability.capabilityId, payload });

  let response: Response;
  try {
    response = await fetchImpl(url, {
      method: "POST",
      // Aucun en-tête `Authorization` écrit ici, jamais. Si l'environnement porte un
      // secret réseau pour cet hôte, le proxy l'ajoute en transit, hors de la vue de ce
      // code ; sinon la requête part sans identification. Ce code ne sait pas lequel.
      headers: { "content-type": "application/json", accept: "application/json" },
      body,
      redirect: "manual",
      signal: AbortSignal.timeout(opts.timeoutMs ?? DEFAULT_TIMEOUT_MS),
    });
  } catch (err) {
    const durationMs = Date.now() - started;
    const isTimeout =
      err instanceof Error && (err.name === "TimeoutError" || err.name === "AbortError");
    return {
      httpStatus: null,
      verdict: "not_received",
      diagnostic: isTimeout ? "timeout" : "network_error",
      traceId: null,
      problem: null,
      result: undefined,
      shape: null,
      durationMs,
    };
  }

  const httpStatus = response.status;
  const durationMs = Date.now() - started;

  // Redirection : jamais suivie. `redirect: "manual"` peut aussi rendre status 0 (opaqueredirect).
  if ((httpStatus >= 300 && httpStatus < 400) || response.type === "opaqueredirect" || httpStatus === 0) {
    return {
      httpStatus,
      verdict: "not_received",
      diagnostic: "redirect_not_followed",
      traceId: null,
      problem: null,
      result: undefined,
      shape: null,
      durationMs,
    };
  }

  let text: string;
  try {
    text = await response.text();
  } catch {
    return {
      httpStatus,
      verdict: "not_received",
      diagnostic: "network_error",
      traceId: null,
      problem: null,
      result: undefined,
      shape: null,
      durationMs,
    };
  }

  let parsed: unknown;
  let jsonOk = true;
  try {
    parsed = JSON.parse(text);
  } catch {
    jsonOk = false;
  }

  if (!jsonOk) {
    const isHtml = looksLikeHtml(text);
    return {
      httpStatus,
      verdict: "not_received",
      diagnostic: httpStatus === 200 ? (isHtml ? "http_ok_html" : "http_ok_non_json") : "non_json_body",
      traceId: null,
      problem: null,
      result: undefined,
      shape: null,
      durationMs,
    };
  }

  // HTTP non-2xx avec JSON : refus applicatif, lu au niveau supérieur.
  if (httpStatus >= 400) {
    const problem = readProblem(parsed, httpStatus);
    return {
      httpStatus,
      verdict: "refused",
      diagnostic: classifyProblem(httpStatus, problem),
      traceId: problem.traceId,
      problem,
      result: undefined,
      shape: null,
      durationMs,
    };
  }

  const envelope = (typeof parsed === "object" && parsed !== null ? parsed : {}) as Record<string, unknown>;
  const traceId =
    typeof envelope.traceId === "string" && envelope.traceId.length > 0 ? envelope.traceId : null;

  // HTTP 202 kind:job — ne correspond pas au contrat inline de ces cinq lectures.
  if (httpStatus === 202 || envelope.kind === "job") {
    return {
      httpStatus,
      verdict: "not_received",
      diagnostic: "http_202_job_not_inline",
      traceId,
      problem: null,
      result: undefined,
      shape: null,
      durationMs,
    };
  }

  if (envelope.kind !== "result") {
    return {
      httpStatus,
      envelopeKind: typeof envelope.kind === "string" ? envelope.kind : null,
      verdict: "not_received",
      diagnostic: "http_ok_wrong_kind",
      traceId,
      problem: null,
      result: undefined,
      shape: null,
      durationMs,
    };
  }

  if (envelope.capabilityId !== capability.capabilityId) {
    return {
      httpStatus,
      verdict: "not_received",
      diagnostic: "http_ok_capability_mismatch",
      traceId,
      problem: null,
      result: undefined,
      shape: null,
      durationMs,
    };
  }

  if (traceId === null) {
    return {
      httpStatus,
      verdict: "not_received",
      diagnostic: "http_ok_missing_trace_id",
      traceId: null,
      problem: null,
      result: undefined,
      shape: null,
      durationMs,
    };
  }

  const shape = capability.checkShape(envelope.result);
  if (!shape.ok) {
    return {
      httpStatus,
      envelopeKind: "result",
      verdict: "not_received",
      diagnostic: "http_ok_shape_unexpected",
      traceId,
      problem: null,
      result: undefined,
      shape,
      durationMs,
    };
  }

  return {
    httpStatus,
    envelopeKind: "result",
    verdict: "received",
    diagnostic: "ok",
    traceId,
    problem: null,
    result: envelope.result,
    shape,
    durationMs,
  };
}

/**
 * Exécute UNE des cinq lectures, pagination incluse.
 *
 * Une interruption ne devient JAMAIS une liste complète : curseur répété, page
 * invalide, erreur intermédiaire ou borne de sécurité atteinte ⇒ `completeness: "partial"`,
 * avec le nombre de pages RÉELLEMENT reçues.
 *
 * La pagination ne garantit pas une photographie transactionnelle si les données
 * changent pendant le parcours : c'est reporté dans les notes des lectures paginées.
 */
export async function readCapability(
  capabilityId: string,
  opts: ClientOptions,
  /** Remplace le payload du premier appel. Sert à passer un `jobId` à la qualification. */
  payloadOverride?: Readonly<Record<string, unknown>>,
): Promise<ReadOutcome> {
  const capability = resolveCapability(capabilityId);
  const maxPages = opts.maxPages ?? DEFAULT_MAX_PAGES;
  const paginated = capability.pagination === "cursor_next" || capability.pagination === "cursor_next_cursor";

  const pages: PageRecord[] = [];
  const notes: string[] = [];
  const traceIds: string[] = [];
  const documentsDetail: Record<string, unknown>[] = [];
  let sections: readonly SectionCount[] = [];
  let shapeReport: ShapeReport = SHAPE_NOT_OBSERVED;
  let documentSignals: DocumentSignals | undefined;
  const isQualification = capability.capabilityId === QUALIFICATION_CAPABILITY_ID;
  const wantsDetail =
    opts.collectDocumentsDetail === true && capability.capabilityId === "textos.list_documents@1";
  const seenCursors = new Set<string>();

  const basePayload: Record<string, unknown> = { ...capability.initialPayload, ...payloadOverride };
  let payload: Record<string, unknown> = { ...basePayload };
  let itemCount = 0;
  let completeness: Completeness =
    capability.pagination === "single_page"
      ? "single_page"
      : capability.pagination === "recent_window"
        ? "recent_window"
        : "complete";
  let partialReason: string | null = null;
  let verdict: Verdict = "received";
  let diagnostic: DiagnosticCode = "ok";

  if (paginated) {
    notes.push(
      "pagination : pas de photographie transactionnelle garantie si les données changent pendant le parcours",
    );
  }

  for (let pageIndex = 0; ; pageIndex += 1) {
    const raw = await callOnce(capability, payload, opts);
    if (raw.traceId) traceIds.push(raw.traceId);

    let cursorState: PageRecord["cursorState"] = "absent";
    let nextCursorValue: unknown;
    const pageNotes: string[] = [];

    if (raw.verdict === "received" && raw.shape?.ok) {
      itemCount += raw.shape.itemCount;
      // FRONTIÈRE DE PROVENANCE — ces notes ne sont PAS construites ici.
      // Elles viennent de `checkShape` dans capabilities.ts, et de nulle part ailleurs.
      // Quiconque trace ce qui peut entrer dans `notes` — donc dans le reçu, puisque
      // `notes` est une clé autorisée du garde-fou — doit ouvrir `checkShape` et pas
      // s'arrêter ici : c'est la source la plus riche des quatre, et la seule qui voit
      // le corps de la réponse. Une revue l'a lue et traitée comme opaque, concluant
      // à tort qu'aucune valeur de réponse n'entrait dans les notes ; deux y entraient.
      // La règle applicable là-bas : une valeur de réponse n'est jamais recopiée dans
      // une note. Le contrôle à sentinelles de tests/textos-api-reception.test.ts la
      // tient, et c'est lui qu'il faut croire plutôt qu'une relecture.
      pageNotes.push(...raw.shape.notes);
      if (raw.shape.sections) sections = raw.shape.sections;
      // Relevé sur la PREMIÈRE page reçue seulement : c'est la forme qu'on relève, et
      // les pages suivantes ne peuvent pas changer le contrat.
      if (pageIndex === 0 && capability.expectedKeys) {
        shapeReport = buildShapeReport(
          raw.result,
          capability.expectedKeys,
          capability.describeShape,
        );
      }
      if (isQualification) documentSignals = extractDocumentSignals(raw.result);
      if (wantsDetail && Array.isArray(raw.result)) {
        for (const doc of raw.result) {
          const projected = projectDocumentDetail(doc, opts.includeDocumentTitles === true);
          if (projected) documentsDetail.push(projected);
        }
      }
      if (capability.nextCursor) {
        nextCursorValue = capability.nextCursor(raw.result);
        if (nextCursorValue === null) cursorState = "null";
        else if (nextCursorValue === undefined) cursorState = "absent";
        else {
          const check = capability.validateCursor?.(nextCursorValue) ?? { ok: true as const };
          cursorState = check.ok ? "present_valid" : "present_invalid";
          if (!check.ok) pageNotes.push(`curseur invalide : ${check.reason}`);
        }
      }
    }

    // Curseur répété : la lecture s'arrête, PARTIELLE.
    if (cursorState === "present_valid" && typeof nextCursorValue === "string") {
      if (seenCursors.has(nextCursorValue)) {
        cursorState = "repeated";
        pageNotes.push("curseur répété — lecture terminée comme PARTIELLE");
      } else {
        seenCursors.add(nextCursorValue);
      }
    }

    pages.push({
      pageIndex,
      httpStatus: raw.httpStatus,
      envelopeKind: raw.envelopeKind ?? null,
      verdict: raw.verdict,
      diagnostic: raw.diagnostic,
      traceId: raw.traceId,
      itemCount: raw.shape?.ok ? raw.shape.itemCount : 0,
      cursorState,
      notes: pageNotes,
      problem: raw.problem,
      durationMs: raw.durationMs,
    });

    // Échec sur la PREMIÈRE page : la lecture entière porte ce verdict.
    if (raw.verdict !== "received" && pageIndex === 0) {
      verdict = raw.verdict;
      diagnostic = raw.diagnostic;
      if (paginated) {
        completeness = "partial";
        partialReason = "aucune page reçue";
      }
      break;
    }

    // Échec sur une page SUIVANTE : la lecture reste reçue mais PARTIELLE.
    if (raw.verdict !== "received") {
      completeness = "partial";
      partialReason = `erreur intermédiaire en page ${pageIndex} (${raw.diagnostic})`;
      notes.push(`interruption en page ${pageIndex} — ${partialReason}`);
      break;
    }

    if (!paginated) break;

    if (cursorState === "null") break; // curseur épuisé : complet
    if (cursorState === "absent") {
      completeness = "partial";
      partialReason = `curseur absent de la réponse en page ${pageIndex}`;
      break;
    }
    if (cursorState === "present_invalid") {
      completeness = "partial";
      partialReason = `curseur invalide en page ${pageIndex}`;
      break;
    }
    if (cursorState === "repeated") {
      completeness = "partial";
      partialReason = `curseur répété en page ${pageIndex}`;
      break;
    }

    // Borne de sécurité : atteinte ⇒ PARTIELLE, jamais « complet ».
    if (pages.length >= maxPages) {
      completeness = "partial";
      partialReason = `borne de sécurité atteinte (${maxPages} pages)`;
      break;
    }

    // Le curseur est reporté SANS TRANSFORMATION dans `payload.after`.
    payload = { ...basePayload, after: nextCursorValue };
  }

  const pagesReceived = pages.filter((p) => p.verdict === "received").length;
  for (const page of pages) notes.push(...page.notes);
  notes.push(...(DIAGNOSTIC_NOTES[diagnostic] ?? []));

  if (verdict === "received" && completeness === "partial") {
    notes.push("INTERRUPTION — cette lecture n'est PAS une liste complète");
  }
  // « VIDE » EXIGE DES SECTIONS CONNUES. Une section absente est inconnue, pas vide :
  // en conclure « réussite métier vide » ferait annoncer une absence de valeur dans un
  // espace dont on n'a simplement pas lu une section. C'est la même distinction que
  // `null` n'est pas `0`, et que `needs_representation` n'est pas une contradiction.
  const notCounted = sections.filter((s) => s.state !== "counted");
  const emptinessNotEstablished = verdict === "received" && notCounted.length > 0;
  const businessEmpty = verdict === "received" && itemCount === 0 && !emptinessNotEstablished;
  if (businessEmpty) {
    notes.push("réussite métier vide (toutes les sections décomptées, toutes à zéro) — ce n'est pas une panne");
  }
  if (emptinessNotEstablished) {
    const notMeasured = notCounted.filter((s) => s.state === "not_measured");
    const abnormal = notCounted.filter((s) => s.state === "absent_unexpected");
    // Un statut que ce client ne connaît pas n'est PAS une anomalie du produit : c'est
    // une limite de ce client. Le confondre avec un défaut ferait signaler une évolution.
    const unknown = notCounted.filter((s) => s.state === "unknown_to_this_client");
    notes.push(
      "« VIDE » NON ÉTABLI — le total ne compte que les sections décomptées, et ce reçu ne dit PAS que cet espace est vide" +
        (notMeasured.length > 0
          ? ` ; non mesuré : ${notMeasured.map((s) => s.section).join(", ")}`
          : "") +
        (abnormal.length > 0
          ? ` ; ABSENCE ANORMALE à signaler : ${abnormal.map((s) => s.section).join(", ")}`
          : "") +
        (unknown.length > 0
          ? ` ; INCONNU DE CE CLIENT, pas un défaut du produit : ${unknown.map((s) => s.section).join(", ")}`
          : ""),
    );
  }

  return {
    capabilityId: capability.capabilityId,
    scope: capability.scope,
    resultShape: capability.resultShape,
    limits: capability.limits,
    verdict,
    diagnostic,
    permittedDiagnosis: PERMITTED_DIAGNOSIS[diagnostic],
    neverWrite: NEVER_WRITE[diagnostic],
    completeness,
    partialReason,
    pagesReceived,
    itemCount,
    businessEmpty,
    emptinessNotEstablished,
    sections,
    shapeReport,
    traceIds,
    notes,
    pages,
    ...(wantsDetail ? { documentsDetail } : {}),
    ...(documentSignals ? { documentSignals } : {}),
  };
}

/** Exécute les cinq lectures, dans l'ordre figé. */
export async function readAll(opts: ClientOptions): Promise<ReadOutcome[]> {
  const out: ReadOutcome[] = [];
  for (const capability of CAPABILITIES) {
    out.push(await readCapability(capability.capabilityId, opts));
  }
  return out;
}
