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
import { classifyJob, qualifyJobs } from "@/scripts/textos-api/qualification";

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

  it("LE CAS CENTRAL : job vert, aucun échec, ZÉRO bloc ⇒ texte non exploitable", () => {
    const q = classifyJob(vert, { quality: "low", warningCount: 2, blockCount: 0 });
    expect(q.qualification).toBe("succeeded_not_readable");
    expect(q.reason).toMatch(/ZÉRO bloc/);
    expect(q.reason).toMatch(/malgré un job vert/);
    // Et surtout : ce n'est PAS classé comme une réussite.
    expect(q.qualification).not.toBe("succeeded_readable");
  });

  it("job vert avec des blocs ⇒ lecture exploitable", () => {
    const q = classifyJob(vert, { quality: "ok", warningCount: 0, blockCount: 12 });
    expect(q.qualification).toBe("succeeded_readable");
    expect(q.blockCount).toBe(12);
  });

  it("job vert SANS signaux ⇒ inconsistent, jamais une réussite", () => {
    const q = classifyJob(vert, undefined);
    expect(q.qualification).toBe("inconsistent");
    expect(q.reason).toMatch(/un job vert n'établit pas une lecture réussie/);
    expect(q.readVerdict).toBe("not_attempted");
  });

  it("job vert avec signaux INCOMPLETS ⇒ inconsistent, et les manques sont nommés", () => {
    const q = classifyJob(vert, { quality: null, warningCount: null, blockCount: 4 });
    expect(q.qualification).toBe("inconsistent");
    expect(q.reason).toMatch(/quality/);
    expect(q.reason).toMatch(/warnings/);
    expect(q.reason).toMatch(/ne vaut pas « aucun problème »/);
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
        return jsonResponse(docEnvelope({ quality: "ok", warnings: [], blocks: [1, 2] }));
      }
      return jsonResponse(docEnvelope({ quality: "low", warnings: ["image_only"], blocks: [] }));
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
      succeeded_not_readable: 1,
      failed: 1,
      inconsistent: 0,
      not_applicable: 1,
    });
  });

  it("une lecture de qualification refusée rend inconsistent, pas une réussite", async () => {
    const { fetchImpl } = stub(() =>
      new Response(
        JSON.stringify({ status: 401, code: "invalid_bearer_token", traceId: "t" }),
        { status: 401, headers: { "content-type": "application/problem+json" } },
      ),
    );
    const summary = await qualifyJobs([fenetre[0]], opts(fetchImpl));
    expect(summary.counts.inconsistent).toBe(1);
    expect(summary.counts.succeeded_readable).toBe(0);
    const job = summary.jobs[0];
    expect(job.qualification).toBe("inconsistent");
    expect(job.readVerdict).toBe("refused");
    expect(job.readDiagnostic).toBe("refused_401_no_authentication_received");
  });

  it("une forme de result inattendue rend inconsistent", async () => {
    const { fetchImpl } = stub(() => jsonResponse(docEnvelope("pas un objet")));
    const summary = await qualifyJobs([fenetre[0]], opts(fetchImpl));
    expect(summary.jobs[0].qualification).toBe("inconsistent");
  });

  it("un job abouti sans jobId n'est pas relu et reste inconsistent", async () => {
    const { fetchImpl, calls } = stub(() => jsonResponse(docEnvelope({})));
    const summary = await qualifyJobs([{ status: "succeeded" }], opts(fetchImpl));
    expect(calls).toHaveLength(0);
    expect(summary.readsIssued).toBe(0);
    expect(summary.jobs[0].qualification).toBe("inconsistent");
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
