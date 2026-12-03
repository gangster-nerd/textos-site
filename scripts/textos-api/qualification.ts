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

/**
 * Vocabulaire de qualité, tel que la règle du produit le suppose.
 *
 * `UNSAFE` ⟺ zéro bloc est la règle du produit (`local-adapter.ts`) : un `UNSAFE`
 * avec des blocs n'est pas un document exploitable, c'est une contradiction dans les
 * données — et sa réciproque vaut aussi, un non-`UNSAFE` à zéro bloc l'est également.
 *
 * Cette liste reste INCOMPLÈTE : aucune réponse 200 n'a été observée depuis ce client.
 * Une valeur hors liste ne permet pas d'appliquer l'équivalence, et la traiter comme
 * « non UNSAFE » reviendrait à supposer le cas favorable. Elle est classée à part.
 *
 * `DEGRADED` a été ajouté sur une MESURE et non sur une supposition : le banc du lot B
 * cite les sorties brutes du parseur réel, où `text.pdf` rend `partial · DEGRADED ·
 * 3 blocs` avec un job `succeeded` et `failureCode` nul. L'exclure aurait fait classer
 * `quality_not_recognised` une sortie normale et mesurée du parseur.
 */
export const KNOWN_QUALITIES: readonly string[] = Object.freeze([
  "GOOD",
  "DEGRADED",
  "UNSAFE",
]);

export type Qualification =
  /** Job en échec déclaré par le job lui-même. */
  | "failed"
  /**
   * Lecture de représentation PAS ENCORE obtenue — appel non émis, ou signaux absents
   * de la réponse. Ce n'est PAS une contradiction : c'est une lecture à compléter.
   *
   * Vocabulaire repris du produit (`reading-failure.ts`) À DESSEIN : deux noms pour le
   * même état recréeraient la divergence que cette correction supprime. Son commentaire
   * dit pourquoi l'état existe — qualifier un lot depuis la seule liste rendrait sinon
   * « contradictoire » chaque document réussi, ce qui est faux et alarmant pour rien.
   */
  | "needs_representation"
  /**
   * La lecture a été ÉMISE et REFUSÉE (401, 403, 404, forme inattendue, réseau).
   *
   * Le produit n'a pas ce cas : il lit une base, pas une API. Nommé ici parce qu'un
   * refus d'accès et une représentation non demandée sont deux états distincts, et que
   * les écraser ensemble ferait passer un problème d'autorisation pour un travail
   * inachevé.
   */
  | "read_refused"
  /**
   * Données CONTRADICTOIRES : `(quality === "UNSAFE") !== (blockCount === 0)`.
   * Un `UNSAFE` avec des blocs, ou un non-`UNSAFE` sans bloc.
   *
   * NOMMÉ D'APRÈS LE COMPORTEMENT, pas d'après `UNSAFE`. L'invariant du parseur est une
   * ÉQUIVALENCE, donc le motif se déclenche aussi quand AUCUNE valeur n'est `UNSAFE` —
   * `GOOD` avec zéro bloc, par exemple. Un nom en `unsafe_*` dirait le contraire du
   * code, et le tronc a renommé pour cette raison précise : un autre classifieur
   * pouvait s'aligner sur le NOM plutôt que sur le comportement. C'était de ce
   * classifieur-ci qu'il s'agissait.
   */
  | "quality_contradicts_block_count"
  /**
   * `quality` hors du vocabulaire connu : la règle `UNSAFE` ⟺ zéro bloc ne peut pas
   * être appliquée. Ni contradiction établie, ni lecture exploitable — un refus de
   * conclure, parce que conclure « exploitable » supposerait le cas favorable.
   */
  | "quality_not_recognised"
  /**
   * `UNSAFE` ET zéro bloc : cohérent, et le texte est perdu à l'extraction. Le produit
   * appelle cet état `failed` ; nommé autrement ici parce que `failed` désigne déjà
   * l'échec DÉCLARÉ PAR LE JOB, et confondre les deux perdrait l'information de savoir
   * lequel des deux niveaux a échoué.
   */
  | "extraction_failed"
  /** Qualité connue et non `UNSAFE`, au moins un bloc : lecture exploitable. */
  | "succeeded_readable"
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
  // sans les signaux — et où il faut distinguer TROIS états que l'ancienne version
  // écrasait tous les trois dans `inconsistent` : une représentation à lire, un refus
  // d'accès, et des données contradictoires.
  if (!signals) {
    // Un refus d'accès n'est pas un travail inachevé. L'information était déjà dans
    // `base` (readVerdict, readDiagnostic) sans servir au verdict ; elle sert ici.
    if (read && read.verdict !== "received") {
      return {
        ...base,
        qualification: "read_refused",
        reason:
          "lecture de représentation ÉMISE et refusée — problème d'accès, pas un défaut du document",
      };
    }
    return {
      ...base,
      qualification: "needs_representation",
      reason:
        "représentation pas encore obtenue — lecture à compléter, PAS une contradiction ; un job vert n'établit pas une lecture réussie",
    };
  }

  const missing: string[] = [];
  if (signals.quality === null || signals.quality === undefined) missing.push("quality");
  if (signals.warningCount === null) missing.push("warnings");
  if (signals.blockCount === null) missing.push("nombre de blocs");
  if (missing.length > 0) {
    return {
      ...base,
      qualification: "needs_representation",
      reason: `représentation incomplète (${missing.join(", ")} absent(s)) — à compléter ; leur absence ne vaut pas « aucun problème »`,
    };
  }

  // Le vocabulaire est forcément incomplet : une valeur inconnue ne permet pas
  // d'appliquer la règle, et la traiter comme « non UNSAFE » supposerait le favorable.
  // La valeur elle-même n'est PAS recopiée — elle entrerait dans un artefact.
  if (typeof signals.quality !== "string" || !KNOWN_QUALITIES.includes(signals.quality)) {
    return {
      ...base,
      qualification: "quality_not_recognised",
      reason:
        "quality hors du vocabulaire connu — règle UNSAFE ⟺ zéro bloc inapplicable, aucune conclusion ; valeur NON reportée",
    };
  }

  const unsafe = signals.quality === "UNSAFE";
  const noBlocks = signals.blockCount === 0;

  // LA RÈGLE DU PRODUIT, reprise comme règle et non comme code : UNSAFE ⟺ zéro bloc.
  // Les deux sens comptent. C'est l'absence de ce test qui faisait sortir un UNSAFE
  // avec un bloc en « exploitable », parce que le verdict ne regardait que blockCount.
  if (unsafe !== noBlocks) {
    return {
      ...base,
      qualification: "quality_contradicts_block_count",
      reason: unsafe
        ? "données contradictoires : quality UNSAFE avec des blocs — ce n'est PAS un document exploitable"
        : "données contradictoires : quality non UNSAFE avec zéro bloc",
    };
  }

  if (unsafe) {
    return {
      ...base,
      qualification: "extraction_failed",
      reason:
        "quality UNSAFE et zéro bloc, cohérent — texte perdu à l'extraction, refusé en aval",
    };
  }

  return {
    ...base,
    qualification: "succeeded_readable",
    reason: `qualité connue non UNSAFE avec ${signals.blockCount} bloc(s) — lecture exploitable`,
  };
}

export interface QualificationSummary {
  readonly attempted: boolean;
  readonly jobCount: number;
  /** `jobId` visés, si la qualification a été ciblée. `null` = toute la fenêtre. */
  readonly targeted: readonly string[] | null;
  readonly counts: Readonly<Record<Qualification, number>>;
  readonly jobs: readonly QualifiedJob[];
  /** Nombre d'appels de qualification réellement émis. */
  readonly readsIssued: number;
  readonly caveats: readonly string[];
}

export const QUALIFICATION_CAVEATS: readonly string[] = Object.freeze([
  `la qualification passe par ${QUALIFICATION_CAPABILITY_ID}, qui N'EST PAS une des cinq lectures de la réception P01`,
  "la forme de son `result` n'est pas vérifiée : aucune réponse 200 n'a pu être observée au moment d'écrire ce client",
  "l'absence de quality, warnings ou nombre de blocs rend la qualification `needs_representation` — une lecture à compléter, jamais une réussite et jamais une contradiction",
  "trois états sont distingués et ne doivent pas être confondus : une représentation à lire (`needs_representation`), un refus d'accès (`read_refused`) et des données contradictoires (`quality_contradicts_block_count`)",
  "une qualité non UNSAFE avec zéro bloc n'est PAS un document illisible : c'est une contradiction, car le parseur ne produit jamais cette sortie — l'annoncer comme « lu mais vide » nommerait un état qui n'existe pas",
  'règle du produit reprise ici : `UNSAFE` ⟺ zéro bloc. Un `UNSAFE` avec des blocs n\'est JAMAIS annoncé comme document exploitable — c\'est une contradiction',
  "le vocabulaire de qualité connu est forcément incomplet (aucune réponse 200 observée) : une valeur hors vocabulaire ne conclut pas, elle est classée `quality_not_recognised`",
  "le jeton débloque la COLLECTE, il ne garantit pas le DIAGNOSTIC : les cinq lectures peuvent réussir sans que le document visé soit qualifié",
  "un document hors de la fenêtre des 50 jobs les plus récents n'apparaît pas ici, et son absence n'est pas une information sur son état",
  "avec un ciblage par jobId, les jobs hors cible sont listés et classés `needs_representation` : leur représentation n'a pas été demandée, ce n'est pas un constat sur leur état",
  "DIVERGENCES ASSUMÉES avec le classifieur du produit, et le SENS de chacune — `warnings` absent : ce client rend `needs_representation` là où le produit conclurait, donc CE CLIENT EST LE PLUS CONSERVATEUR ; `quality` hors vocabulaire connu : ce client rend `quality_not_recognised` là où le produit appliquerait `quality !== \"UNSAFE\"`, donc CE CLIENT EST LE PLUS CONSERVATEUR",
  "l'asymétrie est VÉRIFIÉE et non affirmée : aucune combinaison ne fait dire « exploitable » à ce client là où la règle du produit ne le dirait pas. Un contrôle le mesure sur la grille complète",
  "la raison de la divergence est que les SOURCES diffèrent : le produit valide la qualité à sa frontière d'ingestion, sur une donnée qu'il écrit lui-même ; ce client lit une réponse d'API dont il n'a jamais observé la forme. Deux sources, deux règles, aucune contradiction",
  "aucun titre ni contenu de document n'entre dans cette qualification",
]);

const EMPTY_COUNTS: Record<Qualification, number> = {
  failed: 0,
  needs_representation: 0,
  read_refused: 0,
  quality_contradicts_block_count: 0,
  quality_not_recognised: 0,
  extraction_failed: 0,
  succeeded_readable: 0,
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
  /**
   * Restreint les lectures de représentation à ces `jobId`.
   *
   * Sans cible, un appel part pour CHAQUE job abouti de la fenêtre — jusqu'à 50 — alors
   * qu'un seul document est souvent cherché. Les autres jobs restent listés et classés
   * `needs_representation` : ils ne sont pas effacés, leur représentation n'a simplement
   * pas été demandée. La qualification par élimination garde donc son usage, et le
   * ciblage s'y ajoute sans la remplacer.
   */
  targetJobIds?: readonly string[],
): Promise<QualificationSummary> {
  const out: QualifiedJob[] = [];
  let readsIssued = 0;
  const targeted = targetJobIds && targetJobIds.length > 0 ? [...targetJobIds] : null;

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
    if (targeted && !targeted.includes(jobId)) {
      // Hors cible : pas d'appel, et la classe dit « à compléter », pas « contradictoire ».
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
    targeted,
    counts,
    jobs: out,
    readsIssued,
    caveats: QUALIFICATION_CAVEATS,
  };
}
