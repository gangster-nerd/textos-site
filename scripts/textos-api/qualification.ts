/**
 * Lot A — Qualification des jobs d'import.
 *
 * POURQUOI CE MODULE EXISTE. Les quatre champs structurels d'un job
 * (`jobId`, `status`, `createdAt`, `failureCode`) ne suffisent PAS à dire qu'une
 * lecture a réussi. Un PDF image-seule rend `status: succeeded`, `failureCode: null`
 * et ZÉRO bloc : avec les seuls champs du job, ce cas se lit comme une réussite alors
 * que le texte n'est pas exploitable, et il n'est refusé qu'en aval.
 *
 * La règle que ce module applique, et qui est la raison de son existence :
 * EN L'ABSENCE des signaux (`quality`, `warnings`, nombre de blocs), la qualification
 * est `inconsistent` PAR CONCEPTION. Elle ne dit jamais qu'un job vert est une lecture
 * réussie faute d'avoir pu le vérifier.
 *
 * Rien ici ne porte de titre ni de contenu : uniquement des classes et des comptes.
 */

import {
  QUALIFICATION_CAPABILITY_ID,
  type DocumentSignals,
} from "./capabilities";
import { type ClientOptions, type ReadOutcome, readCapability } from "./client";

export type Qualification =
  /** Job en échec déclaré par le job lui-même. */
  | "failed"
  /** `succeeded`, signaux présents, au moins un bloc : lecture exploitable. */
  | "succeeded_readable"
  /** `succeeded` mais ZÉRO bloc : vert au niveau du job, texte NON exploitable. */
  | "succeeded_not_readable"
  /** Signaux manquants, lecture refusée ou forme inattendue : on REFUSE de conclure. */
  | "inconsistent"
  /** Job non `succeeded` et non en échec (en cours, inconnu) : rien à qualifier. */
  | "not_applicable";

export interface QualifiedJob {
  readonly jobId: string | null;
  readonly status: unknown;
  readonly createdAt: unknown;
  readonly failureCode: unknown;
  readonly qualification: Qualification;
  /** Pourquoi cette classe, en une phrase. Jamais un message d'erreur brut. */
  readonly reason: string;
  /** Verdict de la lecture de qualification, si elle a été tentée. */
  readonly readVerdict: ReadOutcome["verdict"] | "not_attempted";
  readonly readDiagnostic: string | null;
  readonly readTraceIds: readonly string[];
  readonly quality: unknown;
  readonly warningCount: number | null;
  readonly blockCount: number | null;
}

function isFailed(job: Record<string, unknown>): boolean {
  return job.status === "failed" || typeof job.failureCode === "string";
}

function isSucceeded(job: Record<string, unknown>): boolean {
  return job.status === "succeeded" || job.status === "ready";
}

/**
 * Classe un job à partir de ses champs et, le cas échéant, des signaux de sa lecture.
 *
 * `signals` à `undefined` signifie que la lecture n'a pas abouti : la classe est alors
 * `inconsistent`, jamais une réussite.
 */
export function classifyJob(
  job: Record<string, unknown>,
  signals: DocumentSignals | undefined,
  read?: { verdict: ReadOutcome["verdict"]; diagnostic: string; traceIds: readonly string[] },
): QualifiedJob {
  const base = {
    jobId: typeof job.jobId === "string" ? job.jobId : null,
    status: job.status ?? null,
    createdAt: job.createdAt ?? null,
    failureCode: job.failureCode ?? null,
    readVerdict: read?.verdict ?? ("not_attempted" as const),
    readDiagnostic: read?.diagnostic ?? null,
    readTraceIds: read?.traceIds ?? [],
    quality: signals?.quality ?? null,
    warningCount: signals?.warningCount ?? null,
    blockCount: signals?.blockCount ?? null,
  };

  if (isFailed(job)) {
    return {
      ...base,
      qualification: "failed",
      reason:
        "le job se déclare en échec — un échec ne garantit pas qu'un texte exploitable existe",
    };
  }

  if (!isSucceeded(job)) {
    return {
      ...base,
      qualification: "not_applicable",
      reason: "le job n'est ni en échec ni abouti : rien à qualifier à cet instant",
    };
  }

  // À partir d'ici le job est vert. C'est précisément le cas où il ne faut pas conclure
  // sans les signaux.
  if (!signals) {
    return {
      ...base,
      qualification: "inconsistent",
      reason:
        "job abouti mais lecture de qualification non obtenue — un job vert n'établit pas une lecture réussie",
    };
  }
  const missing: string[] = [];
  if (signals.quality === null || signals.quality === undefined) missing.push("quality");
  if (signals.warningCount === null) missing.push("warnings");
  if (signals.blockCount === null) missing.push("nombre de blocs");
  if (missing.length > 0) {
    return {
      ...base,
      qualification: "inconsistent",
      reason: `job abouti mais signaux manquants (${missing.join(", ")}) — leur absence ne vaut pas « aucun problème »`,
    };
  }
  if ((signals.blockCount ?? 0) === 0) {
    return {
      ...base,
      qualification: "succeeded_not_readable",
      reason:
        "job abouti, aucun échec déclaré, mais ZÉRO bloc — le texte n'est pas exploitable malgré un job vert",
    };
  }
  return {
    ...base,
    qualification: "succeeded_readable",
    reason: `job abouti avec ${signals.blockCount} bloc(s) — lecture exploitable`,
  };
}

export interface QualificationSummary {
  readonly attempted: boolean;
  readonly jobCount: number;
  readonly counts: Readonly<Record<Qualification, number>>;
  readonly jobs: readonly QualifiedJob[];
  /** Nombre d'appels de qualification réellement émis. */
  readonly readsIssued: number;
  readonly caveats: readonly string[];
}

export const QUALIFICATION_CAVEATS: readonly string[] = Object.freeze([
  `la qualification passe par ${QUALIFICATION_CAPABILITY_ID}, qui N'EST PAS une des cinq lectures de la réception P01`,
  "la forme de son `result` n'est pas vérifiée : aucune réponse 200 n'a pu être observée au moment d'écrire ce client",
  "l'absence de quality, warnings ou nombre de blocs rend la qualification `inconsistent` PAR CONCEPTION — jamais une réussite",
  "le jeton débloque la COLLECTE, il ne garantit pas le DIAGNOSTIC : les cinq lectures peuvent réussir sans que le document visé soit qualifié",
  "un document hors de la fenêtre des 50 jobs les plus récents n'apparaît pas ici, et son absence n'est pas une information sur son état",
  "aucun titre ni contenu de document n'entre dans cette qualification",
]);

const EMPTY_COUNTS: Record<Qualification, number> = {
  failed: 0,
  succeeded_readable: 0,
  succeeded_not_readable: 0,
  inconsistent: 0,
  not_applicable: 0,
};

/**
 * Qualifie chaque job de la fenêtre : un appel de qualification par job ABOUTI.
 *
 * Les jobs en échec ne sont pas relus — leur classe est déjà déterminée par le job.
 */
export async function qualifyJobs(
  jobs: readonly Record<string, unknown>[],
  opts: ClientOptions,
): Promise<QualificationSummary> {
  const out: QualifiedJob[] = [];
  let readsIssued = 0;

  for (const job of jobs) {
    if (!isSucceeded(job) || isFailed(job)) {
      out.push(classifyJob(job, undefined));
      continue;
    }
    const jobId = typeof job.jobId === "string" ? job.jobId : null;
    if (!jobId) {
      out.push(classifyJob(job, undefined));
      continue;
    }
    readsIssued += 1;
    const read = await readCapability(QUALIFICATION_CAPABILITY_ID, opts, { jobId });
    out.push(
      classifyJob(job, read.verdict === "received" ? read.documentSignals : undefined, {
        verdict: read.verdict,
        diagnostic: read.diagnostic,
        traceIds: read.traceIds,
      }),
    );
  }

  const counts = { ...EMPTY_COUNTS };
  for (const job of out) counts[job.qualification] += 1;

  return {
    attempted: true,
    jobCount: out.length,
    counts,
    jobs: out,
    readsIssued,
    caveats: QUALIFICATION_CAVEATS,
  };
}
