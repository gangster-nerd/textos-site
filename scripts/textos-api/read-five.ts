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

import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";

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

/**
 * AUCUNE CIBLE PAR DÉFAUT — ce dépôt est PUBLIC.
 *
 * L'hôte et l'identifiant d'espace sont des identifiants internes. Les coder en dur
 * ici les publierait, et un dépôt public est visible de tout le monde. L'opérateur les
 * fournit donc à chaque exécution, ce qui a aussi l'avantage de rendre la cible
 * explicite au lieu de la laisser implicite — cohérent avec le reste de ce client, qui
 * déclare ses hypothèses plutôt que de les supposer.
 */

/**
 * Référence runtime : ATTENDUE quand elle est fournie, jamais observée par ce script.
 *
 * Pourquoi aucune valeur par défaut, et pourquoi `observedAtUtc` existe : le 2026-12-03,
 * une fusion dans le tronc a redéployé et déplacé l'alias en cours de journée. Le tuple
 * relevé la veille au soir était exact à l'heure de son relevé et faux quelques heures
 * plus tard. L'hôte n'avait pas changé — seul le SHA servi. Une référence vieillit sans
 * que personne n'intervienne, et le reçu doit montrer son âge plutôt que de laisser
 * croire qu'elle décrit le déploiement servi pendant l'appel.
 */
/**
 * PRÉCONDITION DE TRANSPORT — mesurée le 2026-12-03 à 12:50Z, et apprise à ses frais.
 *
 * Le `fetch` global de Node NE PASSE PAS par un proxy déclaré dans l'environnement :
 * `HTTPS_PROXY` ne lui suffit pas, il faut `NODE_USE_ENV_PROXY=1`, lu AU DÉMARRAGE du
 * processus (le poser depuis le code, après démarrage, ne prend pas — vérifié).
 *
 * Conséquence constatée : les cinq lectures ont rendu `401` alors qu'un `curl` vers la
 * même route, sur le même hôte, à la même seconde, était authentifié. Le jeton était
 * valide ; c'est le transport qui sortait du chemin où l'identification est ajoutée.
 *
 * POURQUOI CECI REFUSE AU LIEU D'AVERTIR : un `401` obtenu hors du proxy n'est pas une
 * mesure de l'authentification, c'est une mesure de rien. Produire un reçu portant cinq
 * refus dont la cause réelle n'est pas nommée serait pire qu'un échec — ce serait un
 * reçu faux dans un sens défavorable, et un reçu faux ne se rattrape pas en aval.
 */
export function transportPreconditionFailure(
  env: Readonly<Record<string, string | undefined>>,
): string | null {
  const proxy = env.HTTPS_PROXY ?? env.https_proxy ?? null;
  if (!proxy) return null; // aucun proxy déclaré : rien à contourner.
  if (env.NODE_USE_ENV_PROXY === "1") return null;
  return (
    "transport : un proxy réseau est déclaré dans cet environnement (HTTPS_PROXY), mais\n" +
    "le fetch de Node ne l'empruntera pas sans NODE_USE_ENV_PROXY=1, qui doit être posé\n" +
    "AVANT le démarrage du processus. Hors du proxy, toute identification ajoutée en\n" +
    "transit est absente et un 401 ne mesure rien.\n" +
    "AUCUN REÇU N'EST ÉCRIT : un reçu portant des refus dont la cause n'est pas nommée\n" +
    "serait faux dans le sens défavorable.\n" +
    "  → `pnpm textos:read-five …` (le script pose la variable)\n" +
    "  → ou `NODE_USE_ENV_PROXY=1 tsx scripts/textos-api/read-five.ts …`"
  );
}

/**
 * LA DESTINATION D'UN EXPORT DE DÉTAIL EST CONTRAINTE, ET LA CONTRAINTE SE MESURE.
 *
 * Trouvé en revue le 2026-12-03, et c'est d'une autre famille que mes autres défauts du
 * jour : ce n'est pas un contrôle qui mentait, c'est une ÉCRITURE QUI ÉCHAPPAIT AU
 * GARDE-FOU. L'export de détail s'écrit APRÈS `auditReceiptRedaction`, sur un chemin
 * quelconque, et avec `--include-document-titles` il porte `originalName` — des titres de
 * documents clients. Sa seule protection était une chaîne d'avertissement À L'INTÉRIEUR
 * du fichier, qui ne protège que le lecteur qui l'ouvre déjà.
 *
 * Ce dépôt est PUBLIC. Un `--export-documents-detail ./detail.json` déposait donc du
 * contenu métier privé dans l'arbre de travail d'un dépôt public — et le contrôle de
 * sortie ne l'aurait pas vu : il cherche des FORMES (`env_`, `dpl_`, UUID, hôte), et
 * UN TITRE DE DOCUMENT N'A PAS DE FORME. C'est la limite que j'avais écrite moi-même en
 * resserrant ce contrôle, retournée contre moi.
 *
 * La règle : à l'intérieur d'un arbre git, la destination doit être IGNORÉE par git.
 * `.artifacts/` l'est. Hors de tout arbre git, aucune contrainte — il n'y a rien à
 * publier par accident. Et la contrainte est mesurée, pas conventionnelle : on demande
 * à git, on ne suppose pas d'après le chemin.
 */
export interface ExportDestinationProbes {
  /**
   * Racine de l'arbre git contenant CE RÉPERTOIRE, ou `null` hors de tout dépôt.
   *
   * Prend le répertoire en argument au lieu de le deviner : la version précédente
   * résolvait la racine depuis le répertoire de LANCEMENT, donc une destination située
   * dans un AUTRE dépôt tombait hors de ma racine et passait pour « hors de tout
   * dépôt ». La garde protégeait mon dépôt et laissait exposer celui du voisin.
   */
  readonly repoRootFor: (directory: string) => string | null;
  /** `true` si git ignore ce chemin, index pris en compte. */
  readonly isIgnored: (absolutePath: string) => boolean;
  /** `true` si ce chemin est DÉJÀ SUIVI par git. Ignoré et non suivi sont distincts. */
  readonly isTracked: (absolutePath: string) => boolean;
}

export function exportDestinationRefusal(
  absolutePath: string,
  probes: ExportDestinationProbes,
): string | null {
  // La racine est résolue depuis le répertoire de la DESTINATION : si elle est non
  // nulle, la destination est dans ce dépôt par construction — plus besoin de comparer
  // des préfixes de chemin, et plus de dépôt voisin oublié.
  const root = probes.repoRootFor(dirname(absolutePath));
  if (root === null) return null; // hors de tout dépôt : rien à publier par accident

  const commun =
    "Un export de détail peut porter des titres de documents, et un titre n'a aucune\n" +
    "forme reconnaissable : aucun contrôle de sortie ne le rattrapera s'il est committé.\n" +
    "AUCUN FICHIER N'EST ÉCRIT.\n" +
    "  → une destination IGNORÉE par git et NON SUIVIE (`.artifacts/` l'est), ou un\n" +
    "    chemin hors de tout dépôt.";

  // SUIVI d'abord : un fichier déjà suivi reste suivi même s'il figure dans
  // `.gitignore`, et `check-ignore` pouvait le déclarer ignoré. Ignoré ne veut pas dire
  // non suivi, et c'est le suivi qui décide de ce qui part dans un commit.
  if (probes.isTracked(absolutePath)) {
    return `destination refusée : ${absolutePath}\nElle est DÉJÀ SUIVIE par git, qu'elle soit ignorée ou non.\n${commun}`;
  }
  if (!probes.isIgnored(absolutePath)) {
    return `destination refusée : ${absolutePath}\nElle est dans l'arbre git ${root} et n'y est PAS ignorée.\n${commun}`;
  }
  return null;
}

function gitExportProbes(): ExportDestinationProbes {
  // La destination peut ne pas exister encore : on interroge git depuis le premier
  // ancêtre existant, sinon git échouerait et l'absence de réponse passerait pour
  // « hors de tout dépôt » — une faiblesse de plus déguisée en permission.
  const premierExistant = (dir: string): string => {
    let d = dir;
    for (;;) {
      if (existsSync(d)) return d;
      const parent = dirname(d);
      if (parent === d) return d;
      d = parent;
    }
  };
  const run = (args: readonly string[], cwd: string): { code: number; out: string } => {
    const r = spawnSync("git", [...args], { cwd, encoding: "utf-8" });
    return { code: r.status ?? 1, out: (r.stdout ?? "").trim() };
  };
  return {
    repoRootFor: (dir) => {
      const r = run(["rev-parse", "--show-toplevel"], premierExistant(dir));
      return r.code === 0 && r.out.length > 0 ? r.out : null;
    },
    isIgnored: (abs) =>
      run(["check-ignore", "-q", abs], premierExistant(dirname(abs))).code === 0,
    isTracked: (abs) =>
      run(["ls-files", "--error-unmatch", "--", abs], premierExistant(dirname(abs))).code === 0,
  };
}

const RUNTIME_REFERENCE_NOT_SUPPLIED = "non fournie";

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
        "  --host <v>               hôte, en un seul morceau (OBLIGATOIRE)",
        "  --workspace <v>          identifiant d'espace (OBLIGATOIRE)",
        "                           Aucune cible n'est codée en dur : ce dépôt est public.",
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

  const host = args.get("host");
  const workspaceId = args.get("workspace");
  const transportFailure = transportPreconditionFailure(process.env);
  if (transportFailure) {
    process.stderr.write(`${transportFailure}\n`);
    return 2;
  }

  if (!host || host === "true" || !workspaceId || workspaceId === "true") {
    process.stderr.write(
      "erreur : --host et --workspace sont OBLIGATOIRES. Ce dépôt est public : aucune\n" +
        "cible n'y est codée en dur, et les identifiants internes ne s'y écrivent pas.\n",
    );
    return 2;
  }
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

  // Pas de référence runtime par défaut non plus : un identifiant de déploiement est
  // un identifiant interne, et une référence codée en dur vieillit sans que personne
  // n'intervienne. Non fournie, le reçu déclare sa fraîcheur inconnue — ce qui est exact.
  const runtimeReference: RuntimeReference = {
    deploymentId: args.get("runtime-deployment") ?? RUNTIME_REFERENCE_NOT_SUPPLIED,
    sha: args.get("runtime-sha") ?? RUNTIME_REFERENCE_NOT_SUPPLIED,
    ref: args.get("runtime-ref") ?? null,
    observedAtUtc: args.get("runtime-observed-at") ?? null,
    provenance:
      args.get("runtime-provenance") ??
      "aucune référence runtime fournie à cette exécution ; ce client n'en mesure aucune",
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

  // LA DESTINATION EST JUGÉE AVANT TOUTE LECTURE.
  //
  // La version précédente la jugeait après : les réponses métier étaient déjà en
  // mémoire quand la garde refusait. Refuser à ce moment-là empêche l'écriture mais pas
  // la lecture, et un refus qui arrive après coup n'est pas une garde, c'est un regret.
  let exportTarget: string | null = null;
  if (wantsDetail || wantsQualification) {
    exportTarget = resolve(detailPath as string);
    const refus = exportDestinationRefusal(exportTarget, gitExportProbes());
    if (refus) {
      process.stderr.write(`${refus}\n`);
      return 2;
    }
  }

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
    // Destination déjà jugée avant les lectures ; `exportTarget` est donc non nul ici.
    const target = exportTarget as string;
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

/**
 * `main()` NE S'EXÉCUTE QUE si ce module est le point d'entrée du processus.
 *
 * Sans cette garde, un simple `import` de ce fichier lançait les cinq lectures et
 * appelait `process.exit(2)`. Constaté le 2026-12-03 : un contrôle important depuis ce
 * module a fait échouer la porte de livraison du dépôt, et les erreurs non gérées qui en
 * résultaient ont fait tomber des tests d'interface qui n'avaient rien à voir —
 * `hero-actions` entre autres. Un module exécutable à l'import n'est pas importable, et
 * ses dégâts ne restent pas chez lui.
 */
const estPointDEntree = (() => {
  const entry = process.argv[1];
  if (!entry) return false;
  try {
    return resolve(entry) === fileURLToPath(import.meta.url);
  } catch {
    return false;
  }
})();

if (estPointDEntree) {
  main()
    .then((code) => process.exit(code))
    .catch((err) => {
      // Détail technique borné : pas de corps, pas d'en-tête, pas de pile complète.
      process.stderr.write(
        `erreur interne : ${err instanceof Error ? err.name : "inconnue"} — appel non reçu ou reçu non produit\n`,
      );
      process.exit(2);
    });
}
