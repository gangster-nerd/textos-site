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

import { CLIENT_VERSION, type SectionCount, type ShapeReport } from "./capabilities";
import type { Completeness, DiagnosticCode, ReadOutcome, Verdict } from "./client";

/**
 * Au-delà de cet âge, la FRAÎCHEUR de la référence runtime est déclarée INCONNUE.
 *
 * Le seuil est choisi sur un fait et non sur une intuition : l'alias suit la branche et
 * se déplace à CHAQUE fusion dans le tronc, et pendant une intégration active ces
 * fusions tombent à moins d'une heure d'intervalle — c'est arrivé deux fois le
 * 2026-12-03 avant 06:10. Et comme la valeur par défaut est codée en dur, elle vieillit
 * toute seule : il faut que ce vieillissement soit BRUYANT, pas seulement lisible.
 *
 * ATTENTION AU LIBELLÉ. Ce seuil ne permet PAS de dire « la référence est périmée » :
 * au-delà d'une heure, elle peut parfaitement décrire encore le déploiement servi, si
 * rien n'a été fusionné. Ce qu'on sait est strictement qu'on ne sait pas. Dire
 * « périmée » affirmerait un résultat défavorable à partir d'une absence de mesure —
 * la faute symétrique de celle que ce client refuse partout ailleurs (`null` n'est pas
 * `0`, un 404 ne prouve pas la non-exposition, un job vert n'est pas une lecture
 * réussie). Une absence de mesure n'est ni un résultat favorable ni un résultat
 * défavorable : c'est une absence, et elle se déclare comme telle.
 */
export const RUNTIME_REFERENCE_FRESHNESS_WINDOW_MINUTES = 60;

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
  /**
   * Le `kind` de chaque enveloppe, tel qu'OBSERVÉ — jamais déduit du verdict. C'est le
   * seul critère de réception : un 200 dont `kind` n'est pas "result" n'est pas un
   * résultat. Le reçu le porte parce que le lecteur doit pouvoir le lire, et non faire
   * confiance au verdict qui l'encode.
   */
  readonly envelopeKinds: readonly (string | null)[];
  readonly problemCodes: readonly string[];
  readonly problemTypes: readonly string[];
  readonly traceIds: readonly string[];
  readonly pagesReceived: number;
  readonly itemCount: number;
  readonly completeness: Completeness;
  readonly partialReason: string | null;
  readonly businessEmpty: boolean;
  /** Une section au moins n'est pas décomptée : « vide » ne peut pas être ÉTABLI. */
  readonly emptinessNotEstablished: boolean;
  readonly sections: readonly SectionCount[];
  readonly shapeReport: ShapeReport;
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
   * `true` si la référence dépasse la fenêtre de fraîcheur, OU si son âge est inconnu.
   * Nommé d'après ce qu'on sait — que la fraîcheur est inconnue — et non d'après une
   * péremption qu'on n'a pas mesurée.
   */
  readonly runtimeReferenceFreshnessUnknown: boolean;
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

/**
 * Réserve sur la référence runtime, CONDITIONNELLE à ce que l'exécution a reçu.
 *
 * Corrigée le 2026-12-03 après relecture des reçus : la réserve affirmait « fournie par
 * F1 » dans TOUS les reçus, y compris ceux produits sans aucune référence — ce que le
 * reçu déclarait pourtant deux lignes plus haut. Une réserve qui décrit une provenance
 * que l'exécution n'a pas eue est fausse, même quand elle penche du côté prudent.
 */
function runtimeReferenceCaveat(ref: RuntimeReference): string {
  const fournie = ref.deploymentId !== "non fournie" || ref.sha !== "non fournie";
  return fournie
    ? "La référence runtime (déploiement, SHA) a été FOURNIE à cette exécution, pas mesurée par ce script : valeur ATTENDUE. Sa provenance est déclarée dans le reçu, et l'alias suit la branche — il peut avoir changé depuis le relevé."
    : "AUCUNE référence runtime n'a été fournie à cette exécution, et ce client n'en mesure aucune : ce reçu ne désigne donc aucun déploiement ni aucun SHA. Ce n'est pas une référence périmée, c'est une absence de référence.";
}

/** Mises en garde portées par CHAQUE reçu, indépendamment du résultat. */
export const STANDING_CAVEATS: readonly string[] = Object.freeze([
  "L'identité de l'environnement et celle de l'exécutant sont DÉCLARÉES, pas vérifiées automatiquement par ce client.",
  "Ce reçu n'atteste PAS le SHA servi au moment de l'appel : toute fusion dans le tronc déplace l'alias, l'hôte restant le même. Cas réel observé le 2026-12-03 — un redéploiement à 05:32Z a changé le SHA servi sans changer l'hôte.",
  "Règle générale appliquée partout dans ce reçu : une absence de mesure n'est ni un résultat favorable, ni un résultat défavorable — c'est une absence, et elle se déclare comme telle.",
  "Aucune valeur de jeton n'entre dans ce reçu, et ce client n'écrit, ne lit ni ne journalise jamais d'en-tête d'identification — il n'envoie que `content-type` et `accept`, ce qu'un contrôle vérifie. CE QU'IL NE PEUT PAS ATTESTER, et qu'il n'affirme donc pas : qu'une identification soit ajoutée en transit. Un en-tête ajouté par un proxy réseau ne lui est pas visible. Un 401 `invalid_bearer_token` est compatible avec une requête n'ayant porté AUCUNE identification.",
  "Aucune redirection n'est suivie : un autre alias sert le même déploiement mais n'est pas le même nom d'hôte.",
  "Un `result` bien formé mais vide est une réussite métier vide, jamais une panne.",
  "« Vide » n'est écrit que si TOUTES les sections pertinentes sont DÉCOMPTÉES et à zéro. Une section non mesurée n'est pas vide, et une section anormalement absente est un défaut à signaler : dans les deux cas le total ne compte que les sections décomptées, et ce reçu ne conclut pas à une absence de valeur dans l'espace.",
  "textos.list_documents@1 ne couvre au mieux que les 50 jobs d'import les plus récents, sans curseur : aucun inventaire historique exhaustif n'est établi par ce reçu.",
  'textos.list_github_connections@1 renvoie providerVerification "not_checked" : cette lecture n\'appelle pas GitHub, aucun accès au fournisseur n\'est testé.',
  "Une lecture PARTIELLE n'est pas une liste complète, quel que soit le nombre d'items comptés.",
  "Les données synthétiques des contrôles locaux ne sont jamais présentées comme des résultats dogfood.",
  "Le contrat de référence auquel la forme observée est comparée a été LU SUR LE CODE du produit, pas observé sur une réponse : plus solide qu'une supposition, moins solide qu'une observation. Un écart relevé ne tranche donc PAS qui a tort — le produit peut rendre autre chose, la réponse peut venir d'une autre surface, ou la lecture de code peut avoir été incomplète. Le relevé décrit ; il n'arbitre pas.",
  "Si une qualification de documents a été demandée, elle vit dans un artefact DISTINCT de ce reçu — ce reçu ne porte aucun de ses résultats. Elle diverge délibérément du classifieur du produit sur deux familles de cas, et toujours dans le même sens : ce client ne conclut JAMAIS « document exploitable » là où le produit ne le conclurait pas. Cette asymétrie est vérifiée par un contrôle, pas affirmée.",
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
    envelopeKinds: o.pages.map((p) => p.envelopeKind),
    // Codes et types de problème seulement. `title` et `detail` ne sont même pas
    // conservés par le client (voir ProblemSummary) : il n'y a rien à filtrer ici.
    problemCodes: o.pages.flatMap((p) => (p.problem?.code ? [p.problem.code] : [])),
    problemTypes: o.pages.flatMap((p) => (p.problem?.type ? [p.problem.type] : [])),
    traceIds: o.traceIds,
    pagesReceived: o.pagesReceived,
    itemCount: o.itemCount,
    completeness: o.completeness,
    partialReason: o.partialReason,
    businessEmpty: o.businessEmpty,
    emptinessNotEstablished: o.emptinessNotEstablished,
    sections: o.sections,
    shapeReport: o.shapeReport,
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
  // Un âge inconnu rend la fraîcheur inconnue : l'absence d'heure de relevé n'est pas
  // une preuve de fraîcheur — ni une preuve du contraire.
  const runtimeReferenceFreshnessUnknown =
    runtimeReferenceAgeMinutes === null ||
    runtimeReferenceAgeMinutes > RUNTIME_REFERENCE_FRESHNESS_WINDOW_MINUTES;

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
    runtimeReferenceFreshnessUnknown,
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
    standingCaveats: Object.freeze([
      ...STANDING_CAVEATS,
      runtimeReferenceCaveat(input.runtimeReference),
    ]),
  };
}

/* ------------------------------------------------------------------------- */
/* Garde-fou de rédaction                                                    */
/* ------------------------------------------------------------------------- */

/** Clés autorisées dans un reçu sérialisé. Toute autre clé est une violation. */
const ALLOWED_KEYS: ReadonlySet<string> = new Set([
  "receiptKind", "clientVersion", "calledAtUtc", "host", "workspaceId", "route",
  "environment", "executor", "runtimeReference", "runtimeReferenceAgeMinutes", "runtimeReferenceFreshnessUnknown",
  "maxPagesBound", "timeoutMs",
  "entries", "summary", "standingCaveats",
  "value", "provenance", "automaticallyVerified",
  "deploymentId", "sha", "ref", "observedAtUtc", "observedByThisClient", "caveat",
  "capabilityId", "scope", "expectedResultShape", "verdict", "diagnostic",
  "permittedDiagnosis", "neverWrite", "httpStatuses", "envelopeKinds", "problemCodes", "problemTypes",
  "traceIds", "pagesReceived", "itemCount", "completeness", "partialReason",
  "businessEmpty", "emptinessNotEstablished", "sections", "section", "count",
  "state", "why",
  "shapeReport", "match", "expectedPresent", "expectedMissing", "unexpected",
  "observations",
  "limits", "notes", "cursorStates",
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

/**
 * Longueur maximale de TOUTE chaîne du reçu, sans exception.
 *
 * Il n'y a aucune exemption, pas même pour les champs de prose (`limits`, `notes`,
 * `permittedDiagnosis`, les réserves permanentes) : ils doivent tenir sous cette
 * borne comme le reste. Le commentaire précédent annonçait une exemption « hors
 * champs de prose connus » que le code n'a jamais implémentée — un lecteur ajoutant
 * un champ de prose long en aurait conclu qu'il était exempté, aurait vu la garde
 * rougir, et aurait cru à un bug.
 */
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
  if (receipt.runtimeReferenceFreshnessUnknown) {
    push();
    push("  ███ FRAÎCHEUR DE CETTE RÉFÉRENCE : INCONNUE ███");
    push(
      receipt.runtimeReferenceAgeMinutes === null
        ? "  Aucune heure de relevé n'a été fournie."
        : `  Elle précède cet appel de ${receipt.runtimeReferenceAgeMinutes} min, au-delà de la fenêtre de ${RUNTIME_REFERENCE_FRESHNESS_WINDOW_MINUTES} min.`,
    );
    push("  Cela ne dit PAS qu'elle est périmée : rien ne permet de l'affirmer non plus.");
    push("  Ne la citez ni comme décrivant le déploiement servi, ni comme ne le décrivant");
    push("  plus. Demandez une référence fraîche et repassez-la via --runtime-deployment /");
    push("  --runtime-sha / --runtime-ref / --runtime-observed-at.");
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
    push(
      `  kind observé    ${e.envelopeKinds.map((k) => k ?? "—").join(", ")}` +
        (e.envelopeKinds.some((k) => k === "result") ? "   (critère de réception)" : ""),
    );
    if (e.problemCodes.length > 0) push(`  code problème   ${e.problemCodes.join(", ")}`);
    if (e.problemTypes.length > 0) push(`  type problème   ${e.problemTypes.join(", ")}`);
    push(`  traceId         ${e.traceIds.length > 0 ? e.traceIds.join(", ") : "—"}`);
    push(`  pages reçues    ${e.pagesReceived}`);
    push(
      `  items comptés   ${e.itemCount}${
        e.businessEmpty ? "  (réussite métier vide — pas une panne)" : ""
      }${e.emptinessNotEstablished ? "  (sections décomptées seulement — voir ci-dessous)" : ""}`,
    );
    for (const { section, count, state, why } of e.sections) {
      const valeur =
        state === "counted"
          ? String(count)
          : state === "not_measured"
            ? `NON MESURÉ — ${why ?? "raison inconnue"}`
            : `ABSENTE, ANORMAL — ${why ?? "raison inconnue"}`;
      push(`    ${section.padEnd(26)}${valeur}`);
    }
    if (e.emptinessNotEstablished) {
      push("  ⚠ ce reçu ne dit PAS que cet espace est vide : au moins une section n'est");
      push("    pas décomptée. Une section non mesurée n'est pas une section vide, et une");
      push("    absence anormale est un défaut à signaler, pas un zéro.");
    }
    push(`  complétude      ${e.completeness}${e.partialReason ? ` — ${e.partialReason}` : ""}`);
    if (e.cursorStates.length > 0) push(`  curseurs        ${e.cursorStates.join(" → ")}`);
    push(`  forme attendue  ${e.expectedResultShape}`);
    push(
      `  forme OBSERVÉE  ${
        e.shapeReport.match === "non_observe"
          ? "non observée (aucun 200 reçu)"
          : e.shapeReport.match === "conforme"
            ? "conforme au contrat de référence"
            : "ÉCART par rapport au contrat de référence"
      }`,
    );
    if (e.shapeReport.expectedMissing.length > 0) {
      push(`    clés attendues absentes : ${e.shapeReport.expectedMissing.join(", ")}`);
    }
    if (e.shapeReport.unexpected.length > 0) {
      push(`    clés non décrites        : ${e.shapeReport.unexpected.join(", ")}`);
    }
    for (const o of e.shapeReport.observations) push(`    · ${o}`);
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
      receipt.runtimeReferenceFreshnessUnknown
        ? "fraîcheur INCONNUE — voir l'avertissement ci-dessus"
        : "dans la fenêtre de fraîcheur"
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
