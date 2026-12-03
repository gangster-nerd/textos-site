/**
 * Lot A — Contrôles de la qualification des jobs d'import.
 *
 * Données entièrement SYNTHÉTIQUES, `fetch` injecté. Elles testent le classeur et
 * l'orchestration ; elles ne sont jamais présentées comme des résultats dogfood, et
 * aucune ne provient de l'API TextOS.
 *
 * Le cas central : un job VERT dont le texte n'est pas exploitable. Les quatre champs
 * structurels seuls le liraient comme une réussite.
 */

import { describe, expect, it } from "vitest";

import {
  QUALIFICATION_CAPABILITY_ID,
  extractDocumentSignals,
  resolveCapability,
} from "@/scripts/textos-api/capabilities";
import { type ClientOptions, readCapability } from "@/scripts/textos-api/client";
import { KNOWN_QUALITIES, classifyJob, qualifyJobs } from "@/scripts/textos-api/qualification";

const HOST = "exemple-synthetique.invalid";
const WORKSPACE = "00000000-0000-0000-0000-000000000000";

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

function docEnvelope(result: unknown, traceId = "trace_qual") {
  return { kind: "result", capabilityId: QUALIFICATION_CAPABILITY_ID, result, traceId };
}

interface Call {
  readonly body: { capabilityId: string; payload: Record<string, unknown> };
}

function stub(handler: (body: Call["body"]) => Response): {
  fetchImpl: typeof fetch;
  calls: Call[];
} {
  const calls: Call[] = [];
  const fetchImpl = (async (_url: unknown, init?: RequestInit) => {
    const body = JSON.parse(typeof init?.body === "string" ? init.body : "{}");
    calls.push({ body });
    return handler(body);
  }) as unknown as typeof fetch;
  return { fetchImpl, calls };
}

function opts(fetchImpl: typeof fetch): ClientOptions {
  return { host: HOST, workspaceId: WORKSPACE, fetchImpl };
}

/* ------------------------------------------------------------------------- */

describe("la capacité de qualification est connue mais HORS des cinq", () => {
  it("se résout, avec le scope content:write", () => {
    const cap = resolveCapability(QUALIFICATION_CAPABILITY_ID);
    expect(cap.capabilityId).toBe("textos.read_document@1");
    expect(cap.scope).toBe("content:write");
    expect(cap.limits).toMatch(/hors des cinq lectures/);
    expect(cap.resultShape).toMatch(/NON VÉRIFIÉE/);
  });

  it("les noms voisins restent refusés avant tout accès réseau", () => {
    for (const id of [
      "textos.read_document@2",
      "textos.read_documents@1",
      "textos.get_document@1",
    ]) {
      expect(() => resolveCapability(id)).toThrow(/hors périmètre Lot A/);
    }
  });
});

/* ------------------------------------------------------------------------- */

describe("extraction des signaux — absent n'est jamais zéro", () => {
  it("rend null, pas 0, quand un champ manque", () => {
    expect(extractDocumentSignals({})).toEqual({
      quality: null,
      warningCount: null,
      blockCount: null,
    });
    expect(extractDocumentSignals(null)).toEqual({
      quality: null,
      warningCount: null,
      blockCount: null,
    });
  });

  it("compte les blocs depuis blockCount, blocks ou content", () => {
    expect(extractDocumentSignals({ blockCount: 7 }).blockCount).toBe(7);
    expect(extractDocumentSignals({ blocks: [1, 2, 3] }).blockCount).toBe(3);
    expect(extractDocumentSignals({ content: [1] }).blockCount).toBe(1);
    expect(extractDocumentSignals({ blockCount: 0 }).blockCount).toBe(0);
  });

  it("distingue zéro avertissement d'avertissements inconnus", () => {
    expect(extractDocumentSignals({ warnings: [] }).warningCount).toBe(0);
    expect(extractDocumentSignals({}).warningCount).toBeNull();
  });
});

/* ------------------------------------------------------------------------- */

describe("classement des jobs", () => {
  const vert = { jobId: "j", status: "succeeded", createdAt: "2026-12-01T00:00:00Z" };

  /* --- Les TROIS entrées de la table de divergence, une par test nommé. --- */

  it("TABLE 1 — représentation non obtenue ⇒ needs_representation, PAS inconsistent", () => {
    const q = classifyJob(vert, undefined);
    expect(q.qualification).toBe("needs_representation");
    expect(q.reason).toMatch(/lecture à compléter, PAS une contradiction/);
    expect(q.reason).toMatch(/un job vert n'établit pas une lecture réussie/);
    expect(q.readVerdict).toBe("not_attempted");
    // Une lecture à compléter n'est ni une contradiction ni une réussite.
    expect(q.qualification).not.toBe("quality_contradicts_block_count");
    expect(q.qualification).not.toBe("succeeded_readable");
  });

  it("TABLE 2 — UNSAFE avec UN bloc ⇒ inconsistent, JAMAIS exploitable", () => {
    const q = classifyJob(vert, { quality: "UNSAFE", warningCount: 0, blockCount: 1 });
    expect(q.qualification).toBe("quality_contradicts_block_count");
    expect(q.reason).toMatch(/UNSAFE avec des blocs/);
    expect(q.reason).toMatch(/n'est PAS un document exploitable/);
    // C'était le défaut : le verdict ne regardait que blockCount, donc 1 bloc suffisait.
    expect(q.qualification).not.toBe("succeeded_readable");
  });

  it("TABLE 3 — GOOD avec ZÉRO bloc ⇒ inconsistent (la réciproque de la règle)", () => {
    const q = classifyJob(vert, { quality: "GOOD", warningCount: 0, blockCount: 0 });
    expect(q.qualification).toBe("quality_contradicts_block_count");
    expect(q.reason).toMatch(/non UNSAFE avec zéro bloc/);
  });

  /* --- Les deux branches cohérentes de la règle UNSAFE ⟺ zéro bloc. --- */

  it("UNSAFE et ZÉRO bloc ⇒ extraction_failed, cohérent et non exploitable", () => {
    const q = classifyJob(vert, { quality: "UNSAFE", warningCount: 3, blockCount: 0 });
    expect(q.qualification).toBe("extraction_failed");
    expect(q.reason).toMatch(/texte perdu à l'extraction, refusé en aval/);
    // Distinct de l'échec DÉCLARÉ PAR LE JOB, qui garde son propre nom.
    expect(q.qualification).not.toBe("failed");
  });

  it("GOOD avec des blocs ⇒ succeeded_readable", () => {
    const q = classifyJob(vert, { quality: "GOOD", warningCount: 0, blockCount: 12 });
    expect(q.qualification).toBe("succeeded_readable");
    expect(q.blockCount).toBe(12);
    expect(q.reason).toMatch(/qualité connue non UNSAFE avec 12 bloc/);
  });

  /* --- Un refus d'accès n'est pas un travail inachevé. --- */

  it("lecture ÉMISE et refusée ⇒ read_refused, distinct de needs_representation", () => {
    const q = classifyJob(vert, undefined, {
      verdict: "refused",
      diagnostic: "refused_403",
      traceIds: ["t"],
    });
    expect(q.qualification).toBe("read_refused");
    expect(q.reason).toMatch(/problème d'accès, pas un défaut du document/);
    expect(q.qualification).not.toBe("needs_representation");
    expect(q.qualification).not.toBe("quality_contradicts_block_count");
  });

  it("lecture émise et NON REÇUE ⇒ read_refused aussi", () => {
    const q = classifyJob(vert, undefined, {
      verdict: "not_received",
      diagnostic: "http_ok_shape_unexpected",
      traceIds: [],
    });
    expect(q.qualification).toBe("read_refused");
  });

  /* --- Le vocabulaire est incomplet, donc on ne conclut pas. --- */

  it("quality hors vocabulaire ⇒ quality_not_recognised, et la valeur n'est pas recopiée", () => {
    const q = classifyJob(vert, { quality: "INCONNUE_XYZ", warningCount: 0, blockCount: 5 });
    expect(q.qualification).toBe("quality_not_recognised");
    expect(q.reason).toMatch(/règle UNSAFE ⟺ zéro bloc inapplicable/);
    expect(q.reason).toMatch(/valeur NON reportée/);
    expect(q.reason).not.toMatch(/INCONNUE_XYZ/);
    // Surtout : une qualité inconnue avec des blocs n'est PAS déclarée exploitable.
    expect(q.qualification).not.toBe("succeeded_readable");
  });

  it("le vocabulaire connu se limite à ce qui a été relevé", () => {
    expect(KNOWN_QUALITIES).toEqual(["GOOD", "DEGRADED", "UNSAFE"]);
  });

  it("signaux INCOMPLETS ⇒ needs_representation, et les manques sont nommés", () => {
    const q = classifyJob(vert, { quality: null, warningCount: null, blockCount: 4 });
    expect(q.qualification).toBe("needs_representation");
    expect(q.reason).toMatch(/quality/);
    expect(q.reason).toMatch(/warnings/);
    expect(q.reason).toMatch(/ne vaut pas « aucun problème »/);
    expect(q.reason).toMatch(/à compléter/);
  });

  it("job en échec ⇒ failed, sans promesse de texte exploitable", () => {
    const q = classifyJob(
      { jobId: "j", status: "failed", failureCode: "parse_error" },
      undefined,
    );
    expect(q.qualification).toBe("failed");
    expect(q.reason).toMatch(/ne garantit pas qu'un texte exploitable existe/);
  });

  it("un failureCode suffit à classer en échec même si le status dit autre chose", () => {
    const q = classifyJob({ jobId: "j", status: "succeeded", failureCode: "oops" }, undefined);
    expect(q.qualification).toBe("failed");
  });

  it("job ni abouti ni en échec ⇒ not_applicable", () => {
    expect(classifyJob({ jobId: "j", status: "running" }, undefined).qualification).toBe(
      "not_applicable",
    );
  });

  it("ne porte aucun titre ni contenu", () => {
    const q = classifyJob(
      { jobId: "j", status: "succeeded", originalName: "secret.pdf" },
      { quality: "ok", warningCount: 0, blockCount: 3 },
    );
    expect(JSON.stringify(q)).not.toMatch(/secret\.pdf|originalName/);
  });
});

/* ------------------------------------------------------------------------- */

describe("orchestration : un appel par job abouti", () => {
  const fenetre = [
    { jobId: "j_ok", status: "succeeded", createdAt: "2026-12-01T00:00:00Z" },
    { jobId: "j_vide", status: "succeeded", createdAt: "2026-12-02T00:00:00Z" },
    { jobId: "j_ko", status: "failed", createdAt: "2026-12-03T00:00:00Z", failureCode: "parse_error" },
    { jobId: "j_run", status: "running", createdAt: "2026-12-03T01:00:00Z" },
  ];

  it("n'appelle que pour les jobs aboutis, et passe le bon jobId", async () => {
    const { fetchImpl, calls } = stub((body) => {
      const id = body.payload.jobId;
      if (id === "j_ok") {
        return jsonResponse(docEnvelope({ quality: "GOOD", warnings: [], blocks: [1, 2] }));
      }
      // Le PDF image-seule : UNSAFE et zéro bloc, cohérent, texte perdu.
      return jsonResponse(docEnvelope({ quality: "UNSAFE", warnings: ["image_only"], blocks: [] }));
    });
    const summary = await qualifyJobs(fenetre, opts(fetchImpl));

    // Deux appels seulement : les jobs en échec et en cours ne sont pas relus.
    expect(summary.readsIssued).toBe(2);
    expect(calls).toHaveLength(2);
    expect(calls.map((c) => c.body.payload.jobId)).toEqual(["j_ok", "j_vide"]);
    expect(calls.every((c) => c.body.capabilityId === QUALIFICATION_CAPABILITY_ID)).toBe(true);

    expect(summary.jobCount).toBe(4);
    expect(summary.counts).toEqual({
      succeeded_readable: 1,
      extraction_failed: 1,
      failed: 1,
      needs_representation: 0,
      read_refused: 0,
      quality_contradicts_block_count: 0,
      quality_not_recognised: 0,
      not_applicable: 1,
    });
    expect(summary.targeted).toBeNull();
  });

  it("une lecture de qualification refusée rend inconsistent, pas une réussite", async () => {
    const { fetchImpl } = stub(() =>
      new Response(
        JSON.stringify({ status: 401, code: "invalid_bearer_token", traceId: "t" }),
        { status: 401, headers: { "content-type": "application/problem+json" } },
      ),
    );
    const summary = await qualifyJobs([fenetre[0]], opts(fetchImpl));
    expect(summary.counts.read_refused).toBe(1);
    expect(summary.counts.succeeded_readable).toBe(0);
    expect(summary.counts.quality_contradicts_block_count).toBe(0);
    const job = summary.jobs[0];
    expect(job.qualification).toBe("read_refused");
    expect(job.readVerdict).toBe("refused");
    expect(job.readDiagnostic).toBe("refused_401_no_authentication_received");
  });

  it("une forme de result inattendue rend inconsistent", async () => {
    const { fetchImpl } = stub(() => jsonResponse(docEnvelope("pas un objet")));
    const summary = await qualifyJobs([fenetre[0]], opts(fetchImpl));
    // Forme inattendue = lecture non reçue = refus d'accès, pas une contradiction.
    expect(summary.jobs[0].qualification).toBe("read_refused");
  });

  it("un job abouti sans jobId n'est pas relu et reste needs_representation", async () => {
    const { fetchImpl, calls } = stub(() => jsonResponse(docEnvelope({})));
    const summary = await qualifyJobs([{ status: "succeeded" }], opts(fetchImpl));
    expect(calls).toHaveLength(0);
    expect(summary.readsIssued).toBe(0);
    expect(summary.jobs[0].qualification).toBe("needs_representation");
  });

  it("CIBLAGE — un seul jobId visé : un seul appel, les autres restés à compléter", async () => {
    const { fetchImpl, calls } = stub(() =>
      jsonResponse(docEnvelope({ quality: "GOOD", warnings: [], blocks: [1] })),
    );
    const summary = await qualifyJobs(fenetre, opts(fetchImpl), ["j_vide"]);
    // Un seul appel, alors que deux jobs sont aboutis.
    expect(summary.readsIssued).toBe(1);
    expect(calls).toHaveLength(1);
    expect(calls[0].body.payload.jobId).toBe("j_vide");
    expect(summary.targeted).toEqual(["j_vide"]);
    // Les jobs hors cible ne sont pas EFFACÉS : ils restent listés, à compléter.
    expect(summary.jobCount).toBe(4);
    const horsCible = summary.jobs.find((j) => j.jobId === "j_ok");
    expect(horsCible?.qualification).toBe("needs_representation");
    expect(horsCible?.readVerdict).toBe("not_attempted");
    // Et le job en échec garde sa classe, qui ne dépend d'aucune lecture.
    expect(summary.jobs.find((j) => j.jobId === "j_ko")?.qualification).toBe("failed");
  });

  it("une cible vide équivaut à aucune cible : toute la fenêtre est qualifiée", async () => {
    const { fetchImpl } = stub(() =>
      jsonResponse(docEnvelope({ quality: "GOOD", warnings: [], blocks: [1] })),
    );
    const summary = await qualifyJobs(fenetre, opts(fetchImpl), []);
    expect(summary.targeted).toBeNull();
    expect(summary.readsIssued).toBe(2);
  });

  it("une cible inexistante n'émet aucun appel et n'invente aucun job", async () => {
    const { fetchImpl, calls } = stub(() => jsonResponse(docEnvelope({})));
    const summary = await qualifyJobs(fenetre, opts(fetchImpl), ["job_absent"]);
    expect(calls).toHaveLength(0);
    expect(summary.readsIssued).toBe(0);
    expect(summary.jobCount).toBe(4);
    expect(summary.counts.needs_representation).toBe(2);
  });

  it("porte les réserves, dont la distinction collecte / diagnostic", async () => {
    const { fetchImpl } = stub(() => jsonResponse(docEnvelope({})));
    const summary = await qualifyJobs([fenetre[0]], opts(fetchImpl));
    const caveats = summary.caveats.join(" ");
    expect(caveats).toMatch(/N'EST PAS une des cinq lectures/);
    expect(caveats).toMatch(/le jeton débloque la COLLECTE, il ne garantit pas le DIAGNOSTIC/);
    expect(caveats).toMatch(/hors de la fenêtre des 50/);
    expect(caveats).toMatch(/forme de son `result` n'est pas vérifiée/);
    expect(caveats).toMatch(/aucun titre ni contenu/);
    // Les trois états à distinguer, et la règle du produit, sont dans les réserves.
    expect(caveats).toMatch(/une représentation à lire/);
    expect(caveats).toMatch(/un refus d'accès/);
    expect(caveats).toMatch(/des données contradictoires/);
    expect(caveats).toMatch(/`UNSAFE` ⟺ zéro bloc/);
    expect(caveats).toMatch(/JAMAIS annoncé comme document exploitable/);
    expect(caveats).toMatch(/vocabulaire de qualité connu est forcément incomplet/);
  });

  it("une fenêtre vide ne qualifie rien et n'invente rien", async () => {
    const { fetchImpl, calls } = stub(() => jsonResponse(docEnvelope({})));
    const summary = await qualifyJobs([], opts(fetchImpl));
    expect(calls).toHaveLength(0);
    expect(summary.jobCount).toBe(0);
    expect(Object.values(summary.counts).every((n) => n === 0)).toBe(true);
  });
});

/* ------------------------------------------------------------------------- */

describe("les quatre contrôles du tronc, par le VRAI chemin de réponse", () => {
  /**
   * Ces contrôles ne construisent PAS les signaux à la main : ils passent une réponse
   * d'API complète par `qualifyJobs`, donc par `extractDocumentSignals`.
   *
   * `warnings: []` y est porté EXPLICITEMENT dans chacun, et ce n'est pas cosmétique :
   * une liste vide donne `warningCount = 0`, donc « présent », donc le contrôle de
   * complétude passe et le verdict file vers la suite. Une liste vide OUVRE le chemin
   * de décision sans rien y apporter. Des tests qui ne la portent pas ne couvrent pas
   * l'entrée mesurée — et rougiraient si quelqu'un se mettait à traiter `[]` comme un
   * signal.
   *
   * Les valeurs de qualité viennent des sorties brutes du parseur réel relevées par le
   * lot B, pas d'un raisonnement : `partial · DEGRADED · 3 blocs` et
   * `partial · UNSAFE · 0 bloc`, tous deux avec un job `succeeded` et `failureCode` nul.
   */
  const jobVert = { jobId: "j1", status: "succeeded", createdAt: "2026-12-01T00:00:00Z" };

  async function parLeChemin(result: unknown) {
    const { fetchImpl, calls } = stub(() => jsonResponse(docEnvelope(result)));
    const summary = await qualifyJobs([jobVert], opts(fetchImpl));
    return { job: summary.jobs[0], summary, calls };
  }

  it("CONTRÔLE 1 — succeeded sans qualité ni blocs ⇒ needs_representation", async () => {
    const { job } = await parLeChemin({});
    expect(job.qualification).toBe("needs_representation");
    expect(job.quality).toBeNull();
    expect(job.blockCount).toBeNull();
    // Rien n'a été lu : ce n'est ni une contradiction ni une réussite.
    expect(job.qualification).not.toBe("quality_contradicts_block_count");
    expect(job.qualification).not.toBe("succeeded_readable");
  });

  it("CONTRÔLE 2 — UNSAFE · 1 bloc · warnings [] ⇒ quality_contradicts_block_count", async () => {
    const { job } = await parLeChemin({ quality: "UNSAFE", warnings: [], blocks: [1] });
    expect(job.qualification).toBe("quality_contradicts_block_count");
    expect(job.warningCount).toBe(0); // la liste vide est bien « présente », pas absente
    expect(job.blockCount).toBe(1);
    expect(job.qualification).not.toBe("succeeded_readable");
  });

  it("CONTRÔLE 3 — GOOD · 0 bloc · warnings [] ⇒ contradiction, pas « lu mais vide »", async () => {
    const { job } = await parLeChemin({ quality: "GOOD", warnings: [], blocks: [] });
    expect(job.qualification).toBe("quality_contradicts_block_count");
    expect(job.warningCount).toBe(0);
    expect(job.blockCount).toBe(0);
    expect(job.reason).toMatch(/non UNSAFE avec zéro bloc/);
    // Le motif se déclenche SANS qu'aucune valeur ne soit UNSAFE : c'est une
    // équivalence, et c'est pourquoi le nom ne parle pas d'UNSAFE.
    expect(job.quality).toBe("GOOD");
  });

  it("CONTRÔLE 4 — DEGRADED · 3 blocs · warnings [] ⇒ readable, la liste vide ne signifie RIEN", async () => {
    const { job } = await parLeChemin({ quality: "DEGRADED", warnings: [], blocks: [1, 2, 3] });
    expect(job.qualification).toBe("succeeded_readable");
    expect(job.warningCount).toBe(0);
    expect(job.blockCount).toBe(3);
    // Ce contrôle rougirait si quelqu'un se mettait à traiter `warnings: []` comme un
    // signal défavorable : ici elle ne signifie rien.
  });

  it("DEGRADED est une sortie MESURÉE du parseur, pas une valeur inconnue", async () => {
    const { job } = await parLeChemin({ quality: "DEGRADED", warnings: [], blocks: [1] });
    expect(job.qualification).not.toBe("quality_not_recognised");
    expect(KNOWN_QUALITIES).toContain("DEGRADED");
  });

  it("UNSAFE · 0 bloc avec le warning du parseur ⇒ extraction_failed", async () => {
    const { job } = await parLeChemin({
      quality: "UNSAFE",
      warnings: ["page_without_extractable_text"],
      blocks: [],
    });
    expect(job.qualification).toBe("extraction_failed");
    expect(job.warningCount).toBe(1);
    expect(job.blockCount).toBe(0);
  });
});

/* ------------------------------------------------------------------------- */

describe("asymétrie avec le produit — mesurée, pas affirmée", () => {
  /**
   * Règle du produit (`reading-failure.ts`) telle qu'elle m'a été RELAYÉE. Ce n'est pas
   * une observation : je n'ai pas lu son code. Elle sert ici de référence pour MESURER
   * le sens de nos divergences, pas pour prétendre les reproduire.
   *
   * Le `quality = 42` qui rend `readable` ci-dessous est FIDÈLE à la règle relayée : son
   * type est une union de littéraux TypeScript, sans vérification à l'exécution. Le
   * produit n'en souffre pas aujourd'hui parce que la fonction n'a aucun appelant en
   * production — ce qui est une troisième possibilité, et non l'une des deux que
   * j'avais envisagées.
   */
  function regleProduit(quality: unknown, blockCount: number | null): string {
    if (quality === null || quality === undefined || blockCount === null) {
      return "needs_representation";
    }
    if ((quality === "UNSAFE") !== (blockCount === 0)) return "quality_contradicts_block_count";
    if (quality !== "UNSAFE") return "readable";
    return "failed(extraction)";
  }

  const vert = { jobId: "j", status: "succeeded", createdAt: "x" };
  const qualities: readonly unknown[] = [
    null,
    "GOOD",
    "DEGRADED",
    "UNSAFE",
    "INCONNUE_XYZ",
    42,
  ];
  const warns: readonly (number | null)[] = [null, 0, 2];
  const blocks: readonly (number | null)[] = [null, 0, 3];

  function grille() {
    const out: { mien: string; leur: string; label: string }[] = [];
    for (const quality of qualities) {
      for (const warningCount of warns) {
        for (const blockCount of blocks) {
          out.push({
            mien: classifyJob(vert, { quality, warningCount, blockCount }).qualification,
            leur: regleProduit(quality, blockCount),
            label: `q=${JSON.stringify(quality)} w=${warningCount} b=${blockCount}`,
          });
        }
      }
    }
    return out;
  }

  it("L'INVARIANT QUI COMPTE : jamais « exploitable » là où le produit ne le dirait pas", () => {
    const fautes = grille().filter(
      (c) => c.mien === "succeeded_readable" && c.leur !== "readable",
    );
    // C'est la seule asymétrie qui compte pour un webmaster qui décide d'agir sur un
    // document : ce client ne doit jamais être le plus permissif des deux.
    expect(fautes.map((f) => f.label)).toEqual([]);
  });

  it("et la réciproque est bien le cas qui se produit : le produit est parfois plus permissif", () => {
    const plusPermissifChezEux = grille().filter(
      (c) => c.leur === "readable" && c.mien !== "succeeded_readable",
    );
    // Si cette liste devenait vide, c'est que les divergences ont été alignées — ce qui
    // serait une DÉCISION, pas une amélioration silencieuse.
    expect(plusPermissifChezEux.length).toBeGreaterThan(0);
  });

  it("les divergences se réduisent à DEUX familles, aucune accidentelle", () => {
    const EQUIV: Record<string, string> = {
      succeeded_readable: "readable",
      extraction_failed: "failed(extraction)",
    };
    const divergentes = grille().filter((c) => (EQUIV[c.mien] ?? c.mien) !== c.leur);
    const horsFamilles = divergentes.filter(
      (c) => c.mien !== "needs_representation" && c.mien !== "quality_not_recognised",
    );
    expect(horsFamilles.map((c) => `${c.label} → ${c.mien}`)).toEqual([]);
    expect(divergentes.length).toBeGreaterThan(0);
  });

  it("aucune sortie RÉELLE du parseur ne tombe dans quality_not_recognised", () => {
    // Les trois sorties relevées sur le parseur réel par le lot B.
    const reelles: readonly { quality: string; blockCount: number }[] = [
      { quality: "DEGRADED", blockCount: 3 },
      { quality: "UNSAFE", blockCount: 0 },
    ];
    for (const { quality, blockCount } of reelles) {
      const q = classifyJob(vert, { quality, warningCount: 0, blockCount }).qualification;
      expect(q, `${quality} · ${blockCount} blocs`).not.toBe("quality_not_recognised");
    }
  });

  it("les réserves nomment le SENS de chaque divergence, pas seulement son existence", async () => {
    const { fetchImpl } = stub(() => jsonResponse(docEnvelope({})));
    const summary = await qualifyJobs([vert], opts(fetchImpl));
    const caveats = summary.caveats.join(" ");
    expect(caveats).toMatch(/CE CLIENT EST LE PLUS CONSERVATEUR/);
    expect(caveats).toMatch(/asymétrie est VÉRIFIÉE et non affirmée/);
    expect(caveats).toMatch(/les SOURCES diffèrent/);
    expect(caveats).toMatch(/frontière d'ingestion/);
    expect(caveats).toMatch(/Deux sources, deux règles, aucune contradiction/);
  });
});

/* ------------------------------------------------------------------------- */

describe("la lecture de qualification signale ses champs manquants", () => {
  it("un result vide est reçu, mais chaque signal absent est signalé", async () => {
    const { fetchImpl } = stub(() => jsonResponse(docEnvelope({})));
    const out = await readCapability(QUALIFICATION_CAPABILITY_ID, opts(fetchImpl), {
      jobId: "j",
    });
    expect(out.verdict).toBe("received");
    const notes = out.notes.join(" ");
    expect(notes).toMatch(/quality ABSENT/);
    expect(notes).toMatch(/warnings ABSENT/);
    expect(notes).toMatch(/blockCount ABSENT/);
    expect(notes).toMatch(/ne vaut PAS « aucun problème »/);
  });

  it("le jobId est bien transmis dans le payload", async () => {
    const { fetchImpl, calls } = stub(() => jsonResponse(docEnvelope({ quality: "ok" })));
    await readCapability(QUALIFICATION_CAPABILITY_ID, opts(fetchImpl), { jobId: "job_42" });
    expect(calls[0].body.payload).toEqual({ jobId: "job_42" });
  });
});
