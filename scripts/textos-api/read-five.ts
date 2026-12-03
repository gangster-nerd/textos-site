#!/usr/bin/env tsx
/**
 * Lot A — Exécutant opérateur : les cinq lectures, puis un reçu pour le webmaster.
 *
 * Usage :
 *   pnpm textos:read-five --executant "<étiquette>" [options]
 *
 * Le jeton n'est NI passé NI lu ici : aucun en-tête `Authorization` n'est écrit, et
 * aucun identifiant, secret ou fichier d'authentification n'est produit.
 *
 * Si une identification atteint l'hôte, c'est qu'un secret réseau est enregistré sur
 * l'environnement pour cet hôte et que le proxy l'ajoute en transit — une propriété de
 * l'environnement, invisible d'ici, et à vérifier là-bas plutôt qu'à supposer.
 *
 * Codes de sortie :
 *   0  reçu produit, les cinq lectures reçues et non partielles
 *   1  reçu produit, réception incomplète (refus, non reçu, ou partielle)
 *   2  erreur interne, ou violation du garde-fou de rédaction (aucun reçu écrit)
 */

import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import {
  CAPABILITY_IDS,
  DOCUMENT_DETAIL_FIELDS,
  DOCUMENT_TITLE_FIELDS,
} from "./capabilities";
import { type ClientOptions, type ReadOutcome, readCapability } from "./client";
import { type QualificationSummary, qualifyJobs } from "./qualification";
import {
  type DeclaredIdentity,
  type RuntimeReference,
  auditReceiptRedaction,
  buildReceipt,
  renderReceiptText,
} from "./receipt";

/** Cible du mandat. Hôte unique, en un seul morceau. */
const DEFAULT_HOST =
  "textos-git-cert-textos-v1-e2e-20261023-marcprp-5751s-projects.vercel.app";
const DEFAULT_WORKSPACE = "bb15b7e0-5319-4fb7-8e11-be14bd596221";

/**
 * Référence runtime fournie par F1 : ATTENDUE, pas observée par ce script.
 *
 * Corrigée le 2026-12-03 : la fusion de la PR #228 dans le tronc a redéployé et
 * déplacé l'alias à 05:32:44Z. Le tuple précédent
 * (dpl_EFTRhhJWDZGizmSdaiswWeD6cuTV / 2988d955…) était vrai la veille à 20:00Z et
 * faux depuis. L'HÔTE n'a pas changé — seul le SHA servi. C'est la raison d'être de
 * `observedAtUtc` : la référence vieillit, et le reçu doit montrer son âge plutôt
 * que de laisser croire qu'elle décrit le déploiement servi pendant l'appel.
 */
const F1_DEPLOYMENT = "dpl_25Xmn1cbH3qLPNDEYzoFVTZa1RZy";
const F1_SHA = "80c0aaac0f41b85a63f3bd22ff442f53968fb0d7";
const F1_REF = "cert/textos-v1-e2e-20261023";
const F1_OBSERVED_AT = "2026-12-03T05:37:38Z";

function parseArgs(argv: readonly string[]): Map<string, string> {
  const out = new Map<string, string>();
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (!arg.startsWith("--")) continue;
    const eq = arg.indexOf("=");
    if (eq !== -1) {
      out.set(arg.slice(2, eq), arg.slice(eq + 1));
    } else {
      const next = argv[i + 1];
      if (next !== undefined && !next.startsWith("--")) {
        out.set(arg.slice(2), next);
        i += 1;
      } else {
        out.set(arg.slice(2), "true");
      }
    }
  }
  return out;
}

async function main(): Promise<number> {
  const args = parseArgs(process.argv.slice(2));

  if (args.has("help")) {
    process.stdout.write(
      [
        "Usage: tsx scripts/textos-api/read-five.ts --executant \"<étiquette>\" [options]",
        "",
        "  --executant <v>          étiquette DÉCLARÉE de l'exécutant (obligatoire)",
        "  --environment <v>        étiquette DÉCLARÉE de l'environnement (défaut: $CCR_ENVIRONMENT_ID ou \"non déclarée\")",
        "  --environment-provenance <v>  d'où vient cette étiquette (reporté tel quel dans le reçu)",
        "  --executant-provenance <v>    d'où vient l'étiquette de l'exécutant",
        "  --runtime-deployment <v>      référence de déploiement (défaut: celle de F1)",
        "  --runtime-sha <v>             SHA attendu (défaut: celui de F1)",
        "  --runtime-ref <v>             branche suivie par l'alias",
        "  --runtime-observed-at <v>     heure UTC du relevé de cette référence (ISO 8601)",
        "  --runtime-provenance <v>      d'où vient cette référence",
        "  --host <v>               hôte, en un seul morceau",
        "  --workspace <v>          identifiant d'espace",
        "  --capability <v>         n'exécuter qu'une des cinq lectures",
        "  --max-pages <n>          borne de sécurité de pagination (défaut 50)",
        "  --timeout-ms <n>         délai par appel (défaut 30000)",
        "  --out <chemin>           reçu texte (défaut .artifacts/textos-api/receipt-<horodatage>.txt)",
        "  --json-out <chemin>      reçu JSON (défaut à côté du reçu texte)",
        "  --export-documents-detail <chemin>",
        "                           écrit à part le détail des jobs d'import",
        `                           (${DOCUMENT_DETAIL_FIELDS.join(", ")}).`,
        "                           Hors reçu, hors dépôt, jamais sans ce drapeau.",
        "  --include-document-titles",
        `                           ajoute ${DOCUMENT_TITLE_FIELDS.join(", ")} à l'export.`,
        "                           CONTENU MÉTIER PRIVÉ : fichier LOCAL seulement,",
        "                           ne pas transmettre. Second accord, distinct.",
        "  --qualify-documents      qualifie chaque job abouti via textos.read_document@1",
        "                           (HORS des cinq lectures ; un appel par job abouti).",
        "                           Sans quality/warnings/blocs, la classe est",
        "                           `needs_representation`, jamais une réussite.",
        "  --qualify-job <id[,id]>  cible la qualification sur ces jobId seulement.",
        "                           Sans cible, un appel part par job abouti (jusqu'à 50)",
        "                           alors qu'un seul document est souvent cherché.",
        "                           Les jobs hors cible restent listés, classés",
        "                           `needs_representation` — non effacés.",
        "",
        `Les cinq lectures figées : ${CAPABILITY_IDS.join(", ")}`,
        "",
        "Le jeton n'est ni passé ni lu : cet outil n'écrit aucun en-tête Authorization.",
        "Qu'une identification soit ajoutée en transit dépend des secrets réseau de",
        "l'environnement, ce que cet outil ne voit pas et n'affirme pas.",
      ].join("\n") + "\n",
    );
    return 0;
  }

  const executantLabel = args.get("executant");
  if (!executantLabel || executantLabel === "true") {
    process.stderr.write(
      "erreur : --executant est obligatoire. Le reçu doit porter l'identité DÉCLARÉE de l'exécutant.\n",
    );
    return 2;
  }

  const host = args.get("host") ?? DEFAULT_HOST;
  const workspaceId = args.get("workspace") ?? DEFAULT_WORKSPACE;
  const maxPages = Number(args.get("max-pages") ?? 50);
  const timeoutMs = Number(args.get("timeout-ms") ?? 30_000);

  if (!Number.isInteger(maxPages) || maxPages < 1) {
    process.stderr.write("erreur : --max-pages doit être un entier ≥ 1.\n");
    return 2;
  }
  if (!Number.isInteger(timeoutMs) || timeoutMs < 1) {
    process.stderr.write("erreur : --timeout-ms doit être un entier ≥ 1.\n");
    return 2;
  }

  const declaredEnvironment =
    args.get("environment") ??
    process.env.CCR_ENVIRONMENT_ID ??
    "non déclarée";

  // La provenance peut être précisée par l'opérateur : le reçu doit dire D'OÙ vient
  // l'étiquette, sans jamais la présenter comme vérifiée par ce client.
  const environment: DeclaredIdentity = {
    value: declaredEnvironment,
    provenance:
      args.get("environment-provenance") ??
      (args.has("environment")
        ? "étiquette passée en argument --environment par l'opérateur ; origine non précisée"
        : process.env.CCR_ENVIRONMENT_ID
          ? "variable d'environnement CCR_ENVIRONMENT_ID du processus appelant"
          : "aucune étiquette fournie"),
    automaticallyVerified: false,
  };

  const executor: DeclaredIdentity = {
    value: executantLabel,
    provenance:
      args.get("executant-provenance") ??
      "étiquette passée en argument --executant par l'opérateur ; origine non précisée",
    automaticallyVerified: false,
  };

  const runtimeReference: RuntimeReference = {
    deploymentId: args.get("runtime-deployment") ?? F1_DEPLOYMENT,
    sha: args.get("runtime-sha") ?? F1_SHA,
    ref: args.get("runtime-ref") ?? F1_REF,
    observedAtUtc: args.get("runtime-observed-at") ?? F1_OBSERVED_AT,
    provenance:
      args.get("runtime-provenance") ??
      "fournie par F1 (session d'orchestration d'intégration), mesurée par elle via l'API Vercel ; non mesurée par ce client",
    observedByThisClient: false,
    caveat:
      "référence ATTENDUE : l'alias suit la branche et peut avoir changé depuis le relevé — ne pas présenter comme une mesure",
  };

  const selected = args.get("capability");
  if (selected && selected !== "true" && !CAPABILITY_IDS.includes(selected)) {
    process.stderr.write(
      `erreur : --capability hors périmètre Lot A. Les cinq lectures figées : ${CAPABILITY_IDS.join(", ")}\n`,
    );
    return 2;
  }
  const toRun =
    selected && selected !== "true" ? [selected] : [...CAPABILITY_IDS];

  // Export de détail des jobs d'import : CONTENU MÉTIER PRIVÉ (dont des titres de
  // documents). Hors du reçu, dans un fichier distinct, sur demande explicite.
  const detailPath = args.get("export-documents-detail");
  const wantsDetail = detailPath !== undefined && detailPath !== "true";
  // Second accord, DISTINCT du premier : les titres sont un contenu privé réservé à un
  // fichier local. L'export par défaut ne les porte pas, donc il est transmissible.
  const wantsTitles = wantsDetail && args.get("include-document-titles") === "true";
  // La qualification a besoin des champs structurels des jobs : elle implique donc la
  // collecte de détail, et elle n'a jamais besoin d'un titre.
  // Ciblage : --qualify-job peut être répété sous forme de liste séparée par virgules.
  const targetedJobs = (args.get("qualify-job") ?? "")
    .split(",")
    .map((v) => v.trim())
    .filter((v) => v.length > 0 && v !== "true");
  const wantsQualification =
    args.get("qualify-documents") === "true" || targetedJobs.length > 0;
  const collectDetail = wantsDetail || wantsQualification;

  const clientOptions: ClientOptions = {
    host,
    workspaceId,
    maxPages,
    timeoutMs,
    collectDocumentsDetail: collectDetail,
    includeDocumentTitles: wantsTitles,
  };

  const outcomes: ReadOutcome[] = [];
  for (const capabilityId of toRun) {
    process.stderr.write(`→ ${capabilityId}\n`);
    outcomes.push(await readCapability(capabilityId, clientOptions));
  }

  const receipt = buildReceipt({
    host,
    workspaceId,
    environment,
    executor,
    runtimeReference,
    outcomes,
    maxPagesBound: maxPages,
    timeoutMs,
  });

  // Garde-fou : aucun reçu n'est écrit s'il porte un corps métier, un en-tête,
  // une valeur de curseur ou quoi que ce soit ressemblant à un jeton.
  const violations = auditReceiptRedaction(receipt);
  if (violations.length > 0) {
    process.stderr.write("GARDE-FOU DE RÉDACTION — aucun reçu écrit. Violations :\n");
    for (const v of violations) process.stderr.write(`  · ${v.path} : ${v.reason}\n`);
    return 2;
  }

  // Qualification : un appel de qualification par job ABOUTI, après les cinq lectures.
  // Elle est hors de la réception P01 et ne change aucun de ses verdicts.
  let qualification: QualificationSummary | null = null;
  if (wantsQualification) {
    const documents = outcomes.find((o) => o.capabilityId === "textos.list_documents@1");
    if (documents?.verdict === "received") {
      process.stderr.write(
        targetedJobs.length > 0
          ? `→ qualification ciblée sur ${targetedJobs.length} jobId\n`
          : "→ qualification de TOUS les jobs aboutis de la fenêtre\n",
      );
      qualification = await qualifyJobs(
        documents.documentsDetail ?? [],
        clientOptions,
        targetedJobs,
      );
    } else {
      process.stderr.write(
        `qualification non tentée : textos.list_documents@1 n'a pas été reçue (${documents?.diagnostic ?? "non exécutée"})\n`,
      );
    }
  }

  if (wantsDetail || qualification) {
    const documents = outcomes.find((o) => o.capabilityId === "textos.list_documents@1");
    const rows = documents?.documentsDetail ?? [];
    const target = resolve(detailPath as string);
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(
      target,
      `${JSON.stringify(
        {
          exportKind: "textos-lot-a-documents-detail",
          containsDocumentTitles: wantsTitles,
          warning: wantsTitles
            ? "CONTENU MÉTIER PRIVÉ — contient des titres de documents (originalName). " +
              "Fichier LOCAL : ne pas committer, ne pas transmettre, ne pas coller dans une " +
              "conversation. Ce fichier n'est PAS un reçu et n'atteste aucune réception."
            : "Champs STRUCTURELS seulement — aucun titre de document, aucun contenu " +
              "rédactionnel. Transmissible pour qualifier les imports par élimination. " +
              "Ce fichier n'est PAS un reçu et n'atteste aucune réception.",
          fields: wantsTitles
            ? [...DOCUMENT_DETAIL_FIELDS, ...DOCUMENT_TITLE_FIELDS]
            : DOCUMENT_DETAIL_FIELDS,
          calledAtUtc: receipt.calledAtUtc,
          host,
          workspaceId,
          capabilityId: "textos.list_documents@1",
          verdict: documents?.verdict ?? "not_run",
          completeness: documents?.completeness ?? null,
          windowCaveat:
            "au maximum les 50 jobs d'import les plus récents, sans curseur — ne dit rien des documents plus anciens",
          rowCount: rows.length,
          rows,
          qualification: qualification
            ? {
                capabilityId: "textos.read_document@1",
                notOneOfTheFive:
                  "cette capacité n'est PAS une des cinq lectures de la réception P01",
                targeted: qualification.targeted,
                jobCount: qualification.jobCount,
                readsIssued: qualification.readsIssued,
                counts: qualification.counts,
                jobs: qualification.jobs,
                caveats: qualification.caveats,
              }
            : null,
        },
        null,
        2,
      )}\n`,
      "utf8",
    );
    process.stderr.write(
      `export détail documents : ${target} (${
        wantsTitles
          ? "CONTENU MÉTIER PRIVÉ, titres inclus — fichier local, ne pas transmettre"
          : "champs structurels seulement, aucun titre — transmissible"
      }, hors reçu, ne pas committer)\n`,
    );
  }

  const stamp = receipt.calledAtUtc.replace(/[:.]/g, "-");
  const textPath = resolve(args.get("out") ?? `.artifacts/textos-api/receipt-${stamp}.txt`);
  const jsonPath = resolve(args.get("json-out") ?? textPath.replace(/\.txt$/, ".json"));
  const text = renderReceiptText(receipt);

  mkdirSync(dirname(textPath), { recursive: true });
  writeFileSync(textPath, text, "utf8");
  mkdirSync(dirname(jsonPath), { recursive: true });
  writeFileSync(jsonPath, `${JSON.stringify(receipt, null, 2)}\n`, "utf8");

  process.stdout.write(`${text}\n`);
  process.stderr.write(`reçu texte : ${textPath}\nreçu JSON  : ${jsonPath}\n`);

  return receipt.summary.allFiveReceived ? 0 : 1;
}

main()
  .then((code) => process.exit(code))
  .catch((err) => {
    // Détail technique borné : pas de corps, pas d'en-tête, pas de pile complète.
    process.stderr.write(
      `erreur interne : ${err instanceof Error ? err.name : "inconnue"} — appel non reçu ou reçu non produit\n`,
    );
    process.exit(2);
  });
