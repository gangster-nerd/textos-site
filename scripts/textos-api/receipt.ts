/**
 * Lot A — Le reçu exploitable par le webmaster.
 *
 * CONTIENT : date UTC de l'appel, hôte, espace, identité DÉCLARÉE de l'environnement
 * et de l'exécutant avec sa provenance, référence runtime de F1 et sa provenance,
 * version du client, capacité, statut HTTP, code de problème, traceId, nombre de pages
 * et d'items, état de complétude, limites, refus attribués.
 *
 * NE CONTIENT PAS, par défaut : corps métier privés, extraits de concurrents, noms de
 * dépôts, titres de documents, en-têtes, messages d'erreur arbitraires, ni aucune
 * valeur de jeton. Les valeurs de curseur ne sont pas reportées non plus — seul leur
 * état l'est.
 */

import { CLIENT_VERSION } from "./capabilities";
import type { Completeness, DiagnosticCode, ReadOutcome, Verdict } from "./client";

/**
 * Au-delà de cet âge, la référence runtime est déclarée PÉRIMÉE dans le reçu.
 *
 * Choisi sur un fait et non sur une intuition : l'alias suit la branche et se déplace à
 * CHAQUE fusion dans le tronc, et pendant une intégration active ces fusions tombent à
 * moins d'une heure d'intervalle — c'est arrivé deux fois le 2026-12-03 avant 06:10.
 * Une référence de plus d'une heure ne peut donc pas être supposée décrire le
 * déploiement servi. Et comme la valeur par défaut est codée en dur, elle vieillit
 * toute seule : il faut que ce vieillissement soit BRUYANT, pas seulement lisible.
 */
export const RUNTIME_REFERENCE_STALE_AFTER_MINUTES = 60;

/** Une identité déclarée : l'étiquette, et d'où elle vient. Jamais présentée comme vérifiée. */
export interface DeclaredIdentity {
  readonly value: string;
  readonly provenance: string;
  /** Toujours `false` ici : ce client ne vérifie automatiquement aucune étiquette fournie. */
  readonly automaticallyVerified: false;
}

export interface RuntimeReference {
  readonly deploymentId: string;
  readonly sha: string;
  /** Branche que l'alias suit, si elle est connue. */
  readonly ref: string | null;
  readonly provenance: string;
  /** Heure du relevé par le FOURNISSEUR de la référence, pas par ce client. */
  readonly observedAtUtc: string | null;
  /** Toujours `false` : référence ATTENDUE, pas un SHA observé par ce script. */
  readonly observedByThisClient: false;
  readonly caveat: string;
}

export interface ReceiptEntry {
  readonly capabilityId: string;
  readonly scope: string;
  readonly expectedResultShape: string;
  readonly verdict: Verdict;
  readonly diagnostic: DiagnosticCode;
  readonly permittedDiagnosis: string;
  readonly neverWrite: readonly string[];
  readonly httpStatuses: readonly (number | null)[];
  readonly problemCodes: readonly string[];
  readonly problemTypes: readonly string[];
  readonly traceIds: readonly string[];
  readonly pagesReceived: number;
  readonly itemCount: number;
  readonly completeness: Completeness;
  readonly partialReason: string | null;
  readonly businessEmpty: boolean;
  readonly limits: string;
  readonly notes: readonly string[];
  readonly cursorStates: readonly string[];
}

export interface Receipt {
  readonly receiptKind: "textos-lot-a-reception";
  readonly clientVersion: string;
  readonly calledAtUtc: string;
  readonly host: string;
  readonly workspaceId: string;
  readonly route: string;
  readonly environment: DeclaredIdentity;
  readonly executor: DeclaredIdentity;
  readonly runtimeReference: RuntimeReference;
  /** Âge de la référence runtime au moment de l'appel, en minutes. */
  readonly runtimeReferenceAgeMinutes: number | null;
  /**
   * `true` si la référence dépasse le seuil de péremption, OU si son âge est inconnu.
   * Un âge inconnu compte comme périmé : on ne suppose pas la fraîcheur.
   */
  readonly runtimeReferenceStale: boolean;
  readonly maxPagesBound: number;
  readonly timeoutMs: number;
  readonly entries: readonly ReceiptEntry[];
  readonly summary: {
    readonly received: number;
    readonly refused: number;
    readonly notReceived: number;
    readonly partial: number;
    /** `true` seulement si les cinq lectures sont reçues ET non partielles. */
    readonly allFiveReceived: boolean;
  };
  readonly standingCaveats: readonly string[];
}

/** Mises en garde portées par CHAQUE reçu, indépendamment du résultat. */
export const STANDING_CAVEATS: readonly string[] = Object.freeze([
  "L'identité de l'environnement et celle de l'exécutant sont DÉCLARÉES, pas vérifiées automatiquement par ce client.",
  "La référence runtime (déploiement, SHA) est fournie par F1 : valeur ATTENDUE, pas une mesure de ce script. L'alias suit la branche et peut avoir changé depuis le relevé.",
  "Ce reçu n'atteste PAS le SHA servi au moment de l'appel : toute fusion dans le tronc déplace l'alias, l'hôte restant le même. Cas réel observé le 2026-12-03 — un redéploiement à 05:32Z a changé le SHA servi sans changer l'hôte.",
  "Aucune valeur de jeton n'entre dans ce reçu. L'en-tête Authorization est injecté par le proxy réseau pour cet hôte ; ce client ne l'écrit ni ne le lit.",
  "Aucune redirection n'est suivie : un autre alias sert le même déploiement mais n'est pas le même nom d'hôte.",
  "Un `result` bien formé mais vide est une réussite métier vide, jamais une panne.",
  "textos.list_documents@1 ne couvre au mieux que les 50 jobs d'import les plus récents, sans curseur : aucun inventaire historique exhaustif n'est établi par ce reçu.",
  'textos.list_github_connections@1 renvoie providerVerification "not_checked" : cette lecture n\'appelle pas GitHub, aucun accès au fournisseur n\'est testé.',
  "Une lecture PARTIELLE n'est pas une liste complète, quel que soit le nombre d'items comptés.",
  "Les données synthétiques des contrôles locaux ne sont jamais présentées comme des résultats dogfood.",
]);

export interface BuildReceiptInput {
  readonly host: string;
  readonly workspaceId: string;
  readonly environment: DeclaredIdentity;
  readonly executor: DeclaredIdentity;
  readonly runtimeReference: RuntimeReference;
  readonly outcomes: readonly ReadOutcome[];
  readonly maxPagesBound: number;
  readonly timeoutMs: number;
  readonly calledAtUtc?: string;
}

export function buildReceipt(input: BuildReceiptInput): Receipt {
  const entries: ReceiptEntry[] = input.outcomes.map((o) => ({
    capabilityId: o.capabilityId,
    scope: o.scope,
    expectedResultShape: o.resultShape,
    verdict: o.verdict,
    diagnostic: o.diagnostic,
    permittedDiagnosis: o.permittedDiagnosis,
    neverWrite: o.neverWrite,
    httpStatuses: o.pages.map((p) => p.httpStatus),
    // Codes et types de problème seulement : pas de `title`, qui est un message libre.
    problemCodes: o.pages.flatMap((p) => (p.problem?.code ? [p.problem.code] : [])),
    problemTypes: o.pages.flatMap((p) => (p.problem?.type ? [p.problem.type] : [])),
    traceIds: o.traceIds,
    pagesReceived: o.pagesReceived,
    itemCount: o.itemCount,
    completeness: o.completeness,
    partialReason: o.partialReason,
    businessEmpty: o.businessEmpty,
    limits: o.limits,
    notes: o.notes,
    cursorStates: o.pages.map((p) => p.cursorState),
  }));

  const received = entries.filter((e) => e.verdict === "received").length;
  const refused = entries.filter((e) => e.verdict === "refused").length;
  const notReceived = entries.filter((e) => e.verdict === "not_received").length;
  const partial = entries.filter((e) => e.completeness === "partial").length;

  const calledAtUtc = input.calledAtUtc ?? new Date().toISOString();
  const observedAt = input.runtimeReference.observedAtUtc;
  const observedMs = observedAt ? Date.parse(observedAt) : Number.NaN;
  const runtimeReferenceAgeMinutes = Number.isFinite(observedMs)
    ? Math.round((Date.parse(calledAtUtc) - observedMs) / 60_000)
    : null;
  // Un âge inconnu compte comme périmé : l'absence d'heure de relevé n'est pas une
  // preuve de fraîcheur.
  const runtimeReferenceStale =
    runtimeReferenceAgeMinutes === null ||
    runtimeReferenceAgeMinutes > RUNTIME_REFERENCE_STALE_AFTER_MINUTES;

  return {
    receiptKind: "textos-lot-a-reception",
    clientVersion: CLIENT_VERSION,
    calledAtUtc,
    host: input.host,
    workspaceId: input.workspaceId,
    route: `POST https://${input.host}/api/v1/workspaces/${input.workspaceId}/invoke`,
    environment: input.environment,
    executor: input.executor,
    runtimeReference: input.runtimeReference,
    runtimeReferenceAgeMinutes,
    runtimeReferenceStale,
    maxPagesBound: input.maxPagesBound,
    timeoutMs: input.timeoutMs,
    entries,
    summary: {
      received,
      refused,
      notReceived,
      partial,
      allFiveReceived: entries.length === 5 && received === 5 && partial === 0,
    },
    standingCaveats: STANDING_CAVEATS,
  };
}

/* ------------------------------------------------------------------------- */
/* Garde-fou de rédaction                                                    */
/* ------------------------------------------------------------------------- */

/** Clés autorisées dans un reçu sérialisé. Toute autre clé est une violation. */
const ALLOWED_KEYS: ReadonlySet<string> = new Set([
  "receiptKind", "clientVersion", "calledAtUtc", "host", "workspaceId", "route",
  "environment", "executor", "runtimeReference", "runtimeReferenceAgeMinutes", "runtimeReferenceStale",
  "maxPagesBound", "timeoutMs",
  "entries", "summary", "standingCaveats",
  "value", "provenance", "automaticallyVerified",
  "deploymentId", "sha", "ref", "observedAtUtc", "observedByThisClient", "caveat",
  "capabilityId", "scope", "expectedResultShape", "verdict", "diagnostic",
  "permittedDiagnosis", "neverWrite", "httpStatuses", "problemCodes", "problemTypes",
  "traceIds", "pagesReceived", "itemCount", "completeness", "partialReason",
  "businessEmpty", "limits", "notes", "cursorStates",
  "received", "refused", "notReceived", "partial", "allFiveReceived",
]);

/** Clés qui ne doivent JAMAIS apparaître : elles porteraient du corps métier. */
const FORBIDDEN_KEYS: readonly string[] = Object.freeze([
  "items", "briefs", "connections", "documents", "originSubjects", "persistedBriefs",
  "runOpportunities", "result", "payload", "authorization", "headers", "token",
  "bearer", "next", "nextCursor", "after", "cursor", "title", "originalName",
  "jobId", "repo", "repository", "fullName", "message", "stack",
]);

const FORBIDDEN_VALUE_PATTERNS: readonly { readonly label: string; readonly re: RegExp }[] =
  Object.freeze([
    { label: "mot « Bearer » suivi d'une valeur", re: /bearer\s+\S/i },
    { label: "en-tête Authorization", re: /authorization\s*:/i },
    { label: "curseur hexadécimal de 64 caractères", re: /\b[0-9a-f]{64}\b/i },
    { label: "jeton d'API préfixé", re: /\b(?:sk|pk|ghp|gho|ghs|github_pat)_[A-Za-z0-9_-]{8,}/ },
  ]);

/** Longueur maximale d'une chaîne du reçu, hors champs de prose connus. */
const MAX_STRING_LENGTH = 600;

export interface RedactionViolation {
  readonly path: string;
  readonly reason: string;
}

/**
 * Vérifie qu'un reçu ne porte ni corps métier, ni en-tête, ni valeur de jeton,
 * ni valeur de curseur. Renvoie la liste des violations (vide = conforme).
 *
 * Le SHA attendu fourni par F1 est un hexadécimal de 40 caractères, hors motif
 * des curseurs (64) — il reste donc autorisé sous `runtimeReference.sha`.
 */
export function auditReceiptRedaction(receipt: unknown): RedactionViolation[] {
  const violations: RedactionViolation[] = [];

  const walk = (node: unknown, path: string): void => {
    if (node === null || node === undefined) return;
    if (typeof node === "string") {
      if (node.length > MAX_STRING_LENGTH) {
        violations.push({ path, reason: `chaîne de ${node.length} caractères (> ${MAX_STRING_LENGTH})` });
      }
      for (const { label, re } of FORBIDDEN_VALUE_PATTERNS) {
        // Les mises en garde et diagnostics NOMMENT ces interdits sans les porter :
        // on n'inspecte que les motifs qui contiennent une valeur.
        if (re.test(node)) {
          violations.push({ path, reason: `valeur interdite détectée (${label})` });
        }
      }
      return;
    }
    if (typeof node === "number" || typeof node === "boolean") return;
    if (Array.isArray(node)) {
      node.forEach((child, i) => walk(child, `${path}[${i}]`));
      return;
    }
    if (typeof node === "object") {
      for (const [key, child] of Object.entries(node as Record<string, unknown>)) {
        const childPath = path ? `${path}.${key}` : key;
        if (FORBIDDEN_KEYS.includes(key)) {
          violations.push({ path: childPath, reason: `clé interdite : ${key}` });
        } else if (!ALLOWED_KEYS.has(key)) {
          violations.push({ path: childPath, reason: `clé hors allowlist : ${key}` });
        }
        walk(child, childPath);
      }
      return;
    }
    violations.push({ path, reason: `type non sérialisable : ${typeof node}` });
  };

  walk(receipt, "");
  return violations;
}

/* ------------------------------------------------------------------------- */
/* Rendu texte pour le webmaster                                             */
/* ------------------------------------------------------------------------- */

export function renderReceiptText(receipt: Receipt): string {
  const L: string[] = [];
  const push = (s = "") => L.push(s);

  push("REÇU — Lot A, réception API TextOS (cinq lectures)");
  push("=".repeat(72));
  push(`client            ${receipt.clientVersion}`);
  push(`appel (UTC)       ${receipt.calledAtUtc}`);
  push(`hôte              ${receipt.host}`);
  push(`espace            ${receipt.workspaceId}`);
  push(`route             ${receipt.route}`);
  push(`borne de pages    ${receipt.maxPagesBound}`);
  push(`délai par appel   ${receipt.timeoutMs} ms`);
  push();
  push("IDENTITÉS DÉCLARÉES (non vérifiées automatiquement par ce client)");
  push("-".repeat(72));
  push(`environnement     ${receipt.environment.value}`);
  push(`  provenance      ${receipt.environment.provenance}`);
  push(`  vérifiée auto.  ${receipt.environment.automaticallyVerified ? "oui" : "non"}`);
  push(`exécutant         ${receipt.executor.value}`);
  push(`  provenance      ${receipt.executor.provenance}`);
  push(`  vérifiée auto.  ${receipt.executor.automaticallyVerified ? "oui" : "non"}`);
  push();
  push("RÉFÉRENCE RUNTIME (attendue, PAS mesurée par ce script)");
  push("-".repeat(72));
  push(`déploiement       ${receipt.runtimeReference.deploymentId}`);
  push(`SHA               ${receipt.runtimeReference.sha}`);
  push(`branche suivie    ${receipt.runtimeReference.ref ?? "—"}`);
  push(`relevé le (UTC)   ${receipt.runtimeReference.observedAtUtc ?? "—"}`);
  push(
    `âge au moment     ${
      receipt.runtimeReferenceAgeMinutes === null
        ? "inconnu (aucune heure de relevé fournie)"
        : `${receipt.runtimeReferenceAgeMinutes} min avant cet appel`
    }`,
  );
  push(`provenance        ${receipt.runtimeReference.provenance}`);
  push(`observé ici       ${receipt.runtimeReference.observedByThisClient ? "oui" : "non"}`);
  push(`réserve           ${receipt.runtimeReference.caveat}`);
  push("  ⚠ ce reçu n'atteste pas le SHA servi au moment de l'appel : toute fusion dans");
  push("    le tronc déplace l'alias, l'hôte restant le même.");
  if (receipt.runtimeReferenceStale) {
    push();
    push("  ███ RÉFÉRENCE RUNTIME PÉRIMÉE ███");
    push(
      receipt.runtimeReferenceAgeMinutes === null
        ? "  Aucune heure de relevé n'a été fournie : la fraîcheur de cette référence est"
        : `  Elle précède cet appel de ${receipt.runtimeReferenceAgeMinutes} min, au-delà du seuil de ${RUNTIME_REFERENCE_STALE_AFTER_MINUTES} min. La fraîcheur est`,
    );
    push("  INCONNUE. Ne la citez pas comme décrivant le déploiement servi. Demandez une");
    push("  référence fraîche et repassez-la via --runtime-deployment / --runtime-sha /");
    push("  --runtime-ref / --runtime-observed-at.");
  }
  push();
  push("LES CINQ LECTURES");
  push("=".repeat(72));

  for (const e of receipt.entries) {
    push(`${e.capabilityId}   [scope ${e.scope}]`);
    push(`  verdict         ${e.verdict.toUpperCase()}  (${e.diagnostic})`);
    push(`  diagnostic      ${e.permittedDiagnosis}`);
    if (e.neverWrite.length > 0) {
      push(`  à ne pas écrire ${e.neverWrite.join(" | ")}`);
    }
    push(`  HTTP            ${e.httpStatuses.map((s) => s ?? "—").join(", ")}`);
    if (e.problemCodes.length > 0) push(`  code problème   ${e.problemCodes.join(", ")}`);
    if (e.problemTypes.length > 0) push(`  type problème   ${e.problemTypes.join(", ")}`);
    push(`  traceId         ${e.traceIds.length > 0 ? e.traceIds.join(", ") : "—"}`);
    push(`  pages reçues    ${e.pagesReceived}`);
    push(`  items comptés   ${e.itemCount}${e.businessEmpty ? "  (réussite métier vide — pas une panne)" : ""}`);
    push(`  complétude      ${e.completeness}${e.partialReason ? ` — ${e.partialReason}` : ""}`);
    if (e.cursorStates.length > 0) push(`  curseurs        ${e.cursorStates.join(" → ")}`);
    push(`  forme attendue  ${e.expectedResultShape}`);
    push(`  limites         ${e.limits}`);
    for (const n of e.notes) push(`    · ${n}`);
    push();
  }

  push("SYNTHÈSE");
  push("-".repeat(72));
  push(`reçues            ${receipt.summary.received}/5`);
  push(`refusées          ${receipt.summary.refused}/5`);
  push(`non reçues        ${receipt.summary.notReceived}/5`);
  push(`partielles        ${receipt.summary.partial}/5`);
  push(
    `réf. runtime      ${
      receipt.runtimeReferenceStale ? "PÉRIMÉE — voir l'avertissement ci-dessus" : "dans le seuil de fraîcheur"
    }`,
  );
  push(
    `cinq reçues        ${receipt.summary.allFiveReceived ? "OUI" : "NON"}` +
      (receipt.summary.allFiveReceived ? "" : " — la réception P01 n'est pas établie par ce reçu"),
  );
  push();
  push("RÉSERVES PERMANENTES");
  push("-".repeat(72));
  for (const c of receipt.standingCaveats) push(`  · ${c}`);
  push();
  return L.join("\n");
}
