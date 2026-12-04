/**
 * Lot A — Contrôles locaux du client opérateur des cinq lectures.
 *
 * Toutes les données de ces contrôles sont SYNTHÉTIQUES. Elles testent le client ;
 * elles ne sont JAMAIS présentées comme des résultats dogfood, et aucune ne provient
 * de l'API TextOS.
 */

import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, readdirSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { describe, expect, it } from "vitest";

import {
  exportDestinationRefusal,
  transportPreconditionFailure,
} from "../scripts/textos-api/read-five";

import {
  CAPABILITIES,
  CAPABILITY_IDS,
  CLIENT_VERSION,
  DOCUMENT_DETAIL_FIELDS,
  DOCUMENT_TITLE_FIELDS,
  projectDocumentDetail,
  resolveCapability,
  type SectionCount,
} from "@/scripts/textos-api/capabilities";
import {
  type ClientOptions,
  invokeUrl,
  readCapability,
} from "@/scripts/textos-api/client";
import {
  RUNTIME_REFERENCE_FRESHNESS_WINDOW_MINUTES,
  auditReceiptRedaction,
  buildReceipt,
  renderReceiptText,
} from "@/scripts/textos-api/receipt";

const HOST = "exemple-synthetique.invalid";
const WORKSPACE = "00000000-0000-0000-0000-000000000000";

interface Call {
  readonly url: string;
  readonly init: RequestInit;
  readonly body: { capabilityId: string; payload: Record<string, unknown> };
}

/** Fabrique un `fetch` synthétique qui rejoue une suite de réponses. */
function stubFetch(responses: readonly (() => Response)[]): {
  fetchImpl: typeof fetch;
  calls: Call[];
} {
  const calls: Call[] = [];
  let i = 0;
  const fetchImpl = (async (url: string | URL | Request, init?: RequestInit) => {
    const raw = typeof init?.body === "string" ? init.body : "{}";
    calls.push({ url: String(url), init: init ?? {}, body: JSON.parse(raw) });
    const factory = responses[Math.min(i, responses.length - 1)];
    i += 1;
    return factory();
  }) as unknown as typeof fetch;
  return { fetchImpl, calls };
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

function problemResponse(body: unknown, status: number): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/problem+json" },
  });
}

function resultEnvelope(capabilityId: string, result: unknown, traceId = "trace_synth_1") {
  return { kind: "result", capabilityId, result, traceId };
}

function opts(fetchImpl: typeof fetch, extra: Partial<ClientOptions> = {}): ClientOptions {
  return { host: HOST, workspaceId: WORKSPACE, fetchImpl, ...extra };
}

const HEX64_A = "a".repeat(64);
const HEX64_B = "b".repeat(64);
const HEX64_C = "c".repeat(64);

/* ------------------------------------------------------------------------- */

describe("périmètre figé des cinq lectures", () => {
  it("expose exactement les cinq capacités, dans l'ordre du reçu", () => {
    expect(CAPABILITY_IDS).toEqual([
      "textos.get_opportunities@1",
      "textos.list_competitor_candidates@1",
      "textos.list_accepted_briefs@1",
      "textos.list_documents@1",
      "textos.list_github_connections@1",
    ]);
  });

  it("refuse tout capabilityId hors périmètre, sans toucher au réseau", () => {
    expect(() => resolveCapability("textos.create_brief@1")).toThrow(/hors périmètre Lot A/);
    expect(() => resolveCapability("textos.list_documents@2")).toThrow(/hors périmètre Lot A/);
  });

  it("porte les scopes réels : deux lectures exigent content:write", () => {
    const byId = new Map(CAPABILITIES.map((c) => [c.capabilityId, c.scope]));
    expect(byId.get("textos.get_opportunities@1")).toBe("authority:read");
    expect(byId.get("textos.list_competitor_candidates@1")).toBe("authority:read");
    expect(byId.get("textos.list_github_connections@1")).toBe("authority:read");
    expect(byId.get("textos.list_accepted_briefs@1")).toBe("content:write");
    expect(byId.get("textos.list_documents@1")).toBe("content:write");
  });

  it("n'envoie ni Idempotency-Key, ni trustGrantId, ni Authorization, et n'appelle pas /decisions", async () => {
    const { fetchImpl, calls } = stubFetch([
      () => jsonResponse(resultEnvelope("textos.list_accepted_briefs@1", { briefs: [] })),
    ]);
    await readCapability("textos.list_accepted_briefs@1", opts(fetchImpl));

    const headers = calls[0].init.headers as Record<string, string>;
    const headerNames = Object.keys(headers).map((h) => h.toLowerCase());
    // L'invariant que ce client PEUT garantir : il n'écrit aucun en-tête d'identification.
    // Ce qu'un proxy ajoute en transit ne lui est pas visible et n'est pas affirmé ici.
    expect(headerNames).not.toContain("authorization");
    expect(headerNames).not.toContain("x-vercel-protection-bypass");
    expect(headerNames.sort()).toEqual(["accept", "content-type"]);
    expect(headerNames).not.toContain("idempotency-key");
    expect(headers["content-type"]).toBe("application/json");
    expect(JSON.stringify(calls[0].body)).not.toMatch(/trustGrantId/);
    expect(calls[0].url).toBe(invokeUrl(HOST, WORKSPACE));
    expect(calls[0].url).not.toMatch(/\/decisions/);
  });

  it("ne suit aucune redirection : redirect manual", async () => {
    const { fetchImpl, calls } = stubFetch([
      () => jsonResponse(resultEnvelope("textos.list_accepted_briefs@1", { briefs: [] })),
    ]);
    await readCapability("textos.list_accepted_briefs@1", opts(fetchImpl));
    expect(calls[0].init.redirect).toBe("manual");
  });

  it("envoie le corps littéral du premier appel attendu", async () => {
    const { fetchImpl, calls } = stubFetch([
      () =>
        jsonResponse(
          resultEnvelope("textos.get_opportunities@1", {
            scope: {},
            persistedBriefs: [],
            runOpportunities: { status: "no_panel_selected" },
            originSubjects: [],
          }),
        ),
    ]);
    await readCapability("textos.get_opportunities@1", opts(fetchImpl));
    expect(calls[0].body).toEqual({ capabilityId: "textos.get_opportunities@1", payload: {} });
  });
});

/* ------------------------------------------------------------------------- */

describe("réussite métier vide — jamais une panne", () => {
  it("items: [] est une réussite reçue, avec businessEmpty", async () => {
    const { fetchImpl } = stubFetch([
      () =>
        jsonResponse(
          resultEnvelope("textos.list_competitor_candidates@1", { items: [], next: null }),
        ),
    ]);
    const out = await readCapability("textos.list_competitor_candidates@1", opts(fetchImpl));
    expect(out.verdict).toBe("received");
    expect(out.itemCount).toBe(0);
    expect(out.businessEmpty).toBe(true);
    expect(out.completeness).toBe("complete");
    expect(out.notes.join(" ")).toMatch(/pas une panne/);
  });

  it("briefs: [] et tableau de documents vide sont des réussites", async () => {
    const briefs = stubFetch([
      () => jsonResponse(resultEnvelope("textos.list_accepted_briefs@1", { briefs: [] })),
    ]);
    const docs = stubFetch([() => jsonResponse(resultEnvelope("textos.list_documents@1", []))]);
    const a = await readCapability("textos.list_accepted_briefs@1", opts(briefs.fetchImpl));
    const b = await readCapability("textos.list_documents@1", opts(docs.fetchImpl));
    expect([a.verdict, b.verdict]).toEqual(["received", "received"]);
    expect([a.businessEmpty, b.businessEmpty]).toEqual([true, true]);
  });
});

/* ------------------------------------------------------------------------- */

describe("formes de result — le contrat réel, pas le contrat supposé", () => {
  it("list_documents accepte un tableau DIRECT", async () => {
    const { fetchImpl } = stubFetch([
      () =>
        jsonResponse(
          resultEnvelope("textos.list_documents@1", [
            { jobId: "job_1", originalName: "x", status: "ready", createdAt: "2026-12-01T00:00:00Z" },
          ]),
        ),
    ]);
    const out = await readCapability("textos.list_documents@1", opts(fetchImpl));
    expect(out.verdict).toBe("received");
    expect(out.itemCount).toBe(1);
  });

  it("list_documents REFUSE l'enveloppe { documents: [...] }", async () => {
    const { fetchImpl } = stubFetch([
      () => jsonResponse(resultEnvelope("textos.list_documents@1", { documents: [] })),
    ]);
    const out = await readCapability("textos.list_documents@1", opts(fetchImpl));
    expect(out.verdict).toBe("not_received");
    expect(out.diagnostic).toBe("http_ok_shape_unexpected");
  });

  it("list_documents signale la fenêtre à 50 et ne conclut aucun inventaire historique", async () => {
    const fifty = Array.from({ length: 50 }, (_, i) => ({
      jobId: `job_${i}`,
      originalName: "x",
      status: i % 10 === 0 ? "failed" : "ready",
      createdAt: "2026-12-01T00:00:00Z",
      ...(i % 10 === 0 ? { failureCode: "parse_error" } : {}),
      ...(i % 25 === 0 ? { provenance: "assistant" } : {}),
    }));
    const { fetchImpl } = stubFetch([
      () => jsonResponse(resultEnvelope("textos.list_documents@1", fifty)),
    ]);
    const out = await readCapability("textos.list_documents@1", opts(fifty.length ? fetchImpl : fetchImpl));
    expect(out.verdict).toBe("received");
    expect(out.completeness).toBe("recent_window");
    const notes = out.notes.join(" ");
    expect(notes).toMatch(/fenêtre atteinte/);
    expect(notes).toMatch(/ne dit rien des documents plus anciens/);
    expect(notes).toMatch(/jobs en échec : 5/);
    expect(notes).toMatch(/un échec ne garantit aucun texte exploitable/);
    expect(notes).toMatch(/provenance.*: 2/);
  });

  it("LE DÉFAUT CORRIGÉ : briefs et écarts présents, originSubjects absent ⇒ PAS « vide »", async () => {
    const { fetchImpl } = stubFetch([
      () =>
        jsonResponse(
          resultEnvelope("textos.get_opportunities@1", {
            scope: {},
            persistedBriefs: [{ id: "b1" }, { id: "b2" }, { id: "b3" }],
            // `ready` est le seul état où `gaps` existe, et la clé est `gaps` — pas
            // `items`, qui est le nom de la projection MCP d'une autre surface.
            runOpportunities: { status: "ready", gaps: [{ id: "e1" }, { id: "e2" }] },
            // originSubjects ABSENT — anormal sur cette surface.
          }),
        ),
    ]);
    const out = await readCapability("textos.get_opportunities@1", opts(fetchImpl));
    // Le verdict de transport reste juste et ne bouge pas.
    expect(out.verdict).toBe("received");
    // « vide » est REFUSÉ, et le total compte les sections décomptées : 3 + 2.
    expect(out.businessEmpty).toBe(false);
    expect(out.emptinessNotEstablished).toBe(true);
    expect(out.itemCount).toBe(5);
    expect(out.sections.map((x) => [x.section, x.count, x.state])).toEqual([
      ["sujets d'origine", null, "absent_unexpected"],
      ["briefs conservés", 3, "counted"],
      ["écarts mesurés du run", 2, "counted"],
    ]);
    const notes = out.notes.join(" ");
    expect(notes).toMatch(/« VIDE » NON ÉTABLI/);
    expect(notes).toMatch(/ABSENCE ANORMALE à signaler/);
    expect(notes).not.toMatch(/réussite métier vide/);
  });

  it("les quatre états non-`ready` rendent NON MESURÉ avec leur raison, pas « inconnu »", async () => {
    const attendus: readonly [string, RegExp][] = [
      ["no_panel_selected", /aucun panel sélectionné/],
      ["no_restituable_run", /aucun run restituable/],
      ["no_official_baseline", /aucune référence officielle/],
      ["analysis_context_missing", /contexte d'analyse manquant/],
    ];
    for (const [status, raison] of attendus) {
      const { fetchImpl } = stubFetch([
        () =>
          jsonResponse(
            resultEnvelope("textos.get_opportunities@1", {
              scope: {},
              originSubjects: [{ id: "s" }],
              persistedBriefs: [],
              runOpportunities: { status },
            }),
          ),
      ]);
      const out = await readCapability("textos.get_opportunities@1", opts(fetchImpl));
      const gaps = out.sections[2];
      // L'absence est DÉTERMINÉE par le statut : connue, avec sa raison.
      expect(gaps.state, status).toBe("not_measured");
      expect(gaps.count).toBeNull();
      expect(gaps.why ?? "", status).toMatch(raison);
      expect(out.notes.join(" ")).toMatch(/NON MESURÉ/);
      // Non mesuré n'est pas vide, mais ce n'est pas une anomalie non plus.
      expect(out.emptinessNotEstablished).toBe(true);
      expect(out.notes.join(" ")).not.toMatch(/ABSENCE ANORMALE/);
    }
  });

  it("un run `ready` avec `gaps: []` est un ZÉRO CONNU, donc « vide » reste possible", async () => {
    const { fetchImpl } = stubFetch([
      () =>
        jsonResponse(
          resultEnvelope("textos.get_opportunities@1", {
            scope: {},
            originSubjects: [],
            persistedBriefs: [],
            runOpportunities: { status: "ready", gaps: [] },
          }),
        ),
    ]);
    const out = await readCapability("textos.get_opportunities@1", opts(fetchImpl));
    expect(out.sections[2]).toMatchObject({ count: 0, state: "counted" });
    expect(out.emptinessNotEstablished).toBe(false);
    expect(out.businessEmpty).toBe(true);
  });

  it("`items` n'est PAS accepté comme clé d'écarts : c'est la projection d'une autre surface", async () => {
    const { fetchImpl } = stubFetch([
      () =>
        jsonResponse(
          resultEnvelope("textos.get_opportunities@1", {
            scope: {},
            originSubjects: [],
            persistedBriefs: [],
            runOpportunities: { status: "ready", items: [{ id: "e1" }, { id: "e2" }] },
          }),
        ),
    ]);
    const out = await readCapability("textos.get_opportunities@1", opts(fetchImpl));
    // Accepter `items` reviendrait à accepter une réponse ne venant pas de cette
    // capacité — c'est ce que la garde de forme existe pour refuser.
    expect(out.sections[2]).toMatchObject({ count: null, state: "absent_unexpected" });
    expect(out.sections[2].why ?? "").toMatch(/sans tableau `gaps`, que le contrat garantit/);
    expect(out.emptinessNotEstablished).toBe(true);
  });

  it("un statut hors de l'union fermée est signalé sans être recopié", async () => {
    const { fetchImpl } = stubFetch([
      () =>
        jsonResponse(
          resultEnvelope("textos.get_opportunities@1", {
            scope: {},
            originSubjects: [],
            persistedBriefs: [],
            runOpportunities: { status: "panel_selected" }, // n'existe PAS dans l'union
          }),
        ),
    ]);
    const out = await readCapability("textos.get_opportunities@1", opts(fetchImpl));
    // `unknown_to_this_client`, PAS `absent_unexpected` : un statut que ce client ne
    // connaît pas est une limite de ce client, pas une anomalie du produit. Les deux
    // partageaient un état, et `state` est consommé pour construire les notes — un
    // statut ajouté par le produit était donc annoncé comme une absence anormale.
    expect(out.sections[2]).toMatchObject({ count: null, state: "unknown_to_this_client" });
    const notes = out.notes.join(" ");
    expect(notes).toMatch(/hors du vocabulaire connu/);
    expect(notes).toMatch(/INCONNU DE CE CLIENT, pas un défaut du produit/);
    expect(notes).not.toMatch(/ABSENCE ANORMALE/);
    expect(notes).not.toMatch(/panel_selected/);
  });

  it("trois sections distinctes : « 0 sujet, 3 briefs » ne rend pas le même compte que l'inverse", async () => {
    async function lire(payload: Record<string, unknown>) {
      const { fetchImpl } = stubFetch([
        () => jsonResponse(resultEnvelope("textos.get_opportunities@1", payload)),
      ]);
      return readCapability("textos.get_opportunities@1", opts(fetchImpl));
    }
    const a = await lire({
      scope: {},
      originSubjects: [{ id: 1 }, { id: 2 }, { id: 3 }],
      persistedBriefs: [],
      runOpportunities: { status: "ready", gaps: [{ id: "e" }, { id: "e2" }] },
    });
    const b = await lire({
      scope: {},
      originSubjects: [],
      persistedBriefs: [{ id: 1 }, { id: 2 }, { id: 3 }],
      runOpportunities: { status: "ready", gaps: [] },
    });
    // Les deux espaces ne se décrivent pas pareil, même si un total unique les confondrait.
    expect(a.sections.map((x) => x.count)).toEqual([3, 0, 2]);
    expect(b.sections.map((x) => x.count)).toEqual([0, 3, 0]);
    expect(a.businessEmpty).toBe(false);
    expect(b.businessEmpty).toBe(false);
    expect(a.emptinessNotEstablished).toBe(false);
    expect(b.emptinessNotEstablished).toBe(false);
  });

  it("« vide » n'est écrit que si les TROIS sections sont décomptées ET vides", async () => {
    const { fetchImpl } = stubFetch([
      () =>
        jsonResponse(
          resultEnvelope("textos.get_opportunities@1", {
            scope: {},
            originSubjects: [],
            persistedBriefs: [],
            runOpportunities: { status: "ready", gaps: [] },
          }),
        ),
    ]);
    const out = await readCapability("textos.get_opportunities@1", opts(fetchImpl));
    expect(out.businessEmpty).toBe(true);
    expect(out.emptinessNotEstablished).toBe(false);
    expect(out.itemCount).toBe(0);
    expect(out.notes.join(" ")).toMatch(/réussite métier vide/);
  });

  it("get_opportunities SIGNALE un originSubjects absent au lieu de l'effacer", async () => {
    const { fetchImpl } = stubFetch([
      () =>
        jsonResponse(
          resultEnvelope("textos.get_opportunities@1", {
            scope: {},
            persistedBriefs: [],
            runOpportunities: { status: "no_panel_selected" },
          }),
        ),
    ]);
    const out = await readCapability("textos.get_opportunities@1", opts(fetchImpl));
    expect(out.verdict).toBe("received");
    // Le commentaire du descripteur promettait de SIGNALER sans effacer ; le compteur
    // effaçait. Les deux disent maintenant la même chose.
    expect(out.notes.join(" ")).toMatch(/sujets d'origine : ABSENTE \(anormal\)/);
    expect(out.notes.join(" ")).toMatch(/absence anormale/i);
    expect(out.notes.join(" ")).toMatch(/ce n'est pas « aucun »/);
    expect(out.emptinessNotEstablished).toBe(true);
    expect(out.businessEmpty).toBe(false);
  });

  it("no_panel_selected n'est jamais rendu comme « aucune source »", async () => {
    const { fetchImpl } = stubFetch([
      () =>
        jsonResponse(
          resultEnvelope("textos.get_opportunities@1", {
            scope: {},
            persistedBriefs: [],
            runOpportunities: { status: "no_panel_selected" },
            originSubjects: [{ id: "s1" }, { id: "s2" }],
          }),
        ),
    ]);
    const out = await readCapability("textos.get_opportunities@1", opts(fetchImpl));
    const notes = out.notes.join(" ");
    expect(notes).toMatch(/n'implique PAS « aucune source »/);
    expect(notes).toMatch(/sujets d'origine : 2/);
    expect(out.itemCount).toBe(2);
    expect(out.businessEmpty).toBe(false);
    // no_panel_selected n'empêche pas de compter les sujets.
    expect(out.sections[0]).toMatchObject({ section: "sujets d'origine", count: 2, state: "counted" });
  });

  it("get_opportunities non reçu si un champ structurant manque", async () => {
    const { fetchImpl } = stubFetch([
      () => jsonResponse(resultEnvelope("textos.get_opportunities@1", { scope: {} })),
    ]);
    const out = await readCapability("textos.get_opportunities@1", opts(fetchImpl));
    expect(out.verdict).toBe("not_received");
    expect(out.diagnostic).toBe("http_ok_shape_unexpected");
  });

  it("list_github_connections porte la réserve providerVerification not_checked", async () => {
    const { fetchImpl } = stubFetch([
      () =>
        jsonResponse(
          resultEnvelope("textos.list_github_connections@1", {
            connections: [{ id: "c1" }],
            nextCursor: null,
            providerVerification: "not_checked",
          }),
        ),
    ]);
    const out = await readCapability("textos.list_github_connections@1", opts(fetchImpl));
    expect(out.verdict).toBe("received");
    expect(out.notes.join(" ")).toMatch(/accès au fournisseur GitHub NON testé/);
    expect(out.limits).toMatch(/n'appelle pas GitHub/);
  });

  it("une valeur inattendue de providerVerification est signalée, pas silencieuse", async () => {
    const { fetchImpl } = stubFetch([
      () =>
        jsonResponse(
          resultEnvelope("textos.list_github_connections@1", {
            connections: [],
            nextCursor: null,
            providerVerification: "checked",
          }),
        ),
    ]);
    const out = await readCapability("textos.list_github_connections@1", opts(fetchImpl));
    const notes = out.notes.join(" ");
    expect(notes).toMatch(/valeur inattendue — signalée, valeur NON reportée/);
    // La valeur elle-même n'est PAS recopiée : elle entrerait dans le reçu.
    expect(notes).not.toMatch(/"checked"/);
  });

  it("un runOpportunities.status hors vocabulaire est signalé sans être recopié", async () => {
    const { fetchImpl } = stubFetch([
      () =>
        jsonResponse(
          resultEnvelope("textos.get_opportunities@1", {
            scope: {},
            persistedBriefs: [],
            runOpportunities: { status: "statut_maison_inconnu" },
            originSubjects: [],
          }),
        ),
    ]);
    const out = await readCapability("textos.get_opportunities@1", opts(fetchImpl));
    const notes = out.notes.join(" ");
    expect(notes).toMatch(/hors du vocabulaire connu — signalé, valeur NON reportée/);
    expect(notes).not.toMatch(/statut_maison_inconnu/);
  });

  it("formes invalides : next non textuel, connections absent, briefs non tabulaire", async () => {
    const cases: readonly [string, unknown][] = [
      ["textos.list_competitor_candidates@1", { items: [], next: 42 }],
      ["textos.list_competitor_candidates@1", { items: {}, next: null }],
      ["textos.list_github_connections@1", { connections: [], providerVerification: "not_checked" }],
      ["textos.list_accepted_briefs@1", { briefs: "nope" }],
      ["textos.list_documents@1", { nope: true }],
      ["textos.get_opportunities@1", []],
    ];
    for (const [capabilityId, result] of cases) {
      const { fetchImpl } = stubFetch([() => jsonResponse(resultEnvelope(capabilityId, result))]);
      const out = await readCapability(capabilityId, opts(fetchImpl));
      expect(out.verdict, `${capabilityId} / ${JSON.stringify(result)}`).toBe("not_received");
      expect(out.diagnostic).toBe("http_ok_shape_unexpected");
    }
  });
});

/* ------------------------------------------------------------------------- */

describe("relevé de forme du premier 200 — décrit, n'arbitre pas", () => {
  /**
   * Le contrat de référence a été LU SUR LE CODE du produit, pas observé sur une
   * réponse. Un écart ne tranche donc pas qui a tort : le produit peut rendre autre
   * chose, la réponse peut venir d'une autre surface, ou la lecture de code peut avoir
   * été incomplète. Ces contrôles vérifient que le relevé dit cela, et pas un verdict.
   */
  it("sans aucun 200, le relevé est `non_observe` — jamais « conforme » par défaut", async () => {
    const { fetchImpl } = stubFetch([
      () => problemResponse({ status: 401, code: "invalid_bearer_token", traceId: "t" }, 401),
    ]);
    const out = await readCapability("textos.get_opportunities@1", opts(fetchImpl));
    expect(out.shapeReport.match).toBe("non_observe");
    expect(out.shapeReport.observations.join(" ")).toMatch(
      /la forme réelle n'a pas été observée/,
    );
    expect(out.shapeReport.observations.join(" ")).toMatch(
      /le contrat de référence reste une lecture de code/,
    );
  });

  it("une réponse conforme au contrat de référence est relevée comme telle", async () => {
    const { fetchImpl } = stubFetch([
      () =>
        jsonResponse(
          resultEnvelope("textos.get_opportunities@1", {
            scope: {},
            persistedBriefs: [],
            runOpportunities: { status: "ready", gaps: [] },
            originSubjects: [],
            productChangeOutcome: {},
            valueLoop: {},
          }),
        ),
    ]);
    const out = await readCapability("textos.get_opportunities@1", opts(fetchImpl));
    expect(out.shapeReport.match).toBe("conforme");
    expect(out.shapeReport.expectedMissing).toEqual([]);
    expect(out.shapeReport.unexpected).toEqual([]);
    const obs = out.shapeReport.observations.join(" ");
    expect(obs).toMatch(/correspondent exactement au contrat de référence/);
    expect(obs).toMatch(/appartient à l'union fermée de cinq états/);
    expect(obs).toMatch(/`ready` et tableau `gaps` présent/);
  });

  it("LE CAS QUE F1 VEUT APPRENDRE : le produit rend autre chose que ce qu'il a lu", async () => {
    const { fetchImpl } = stubFetch([
      () =>
        jsonResponse(
          resultEnvelope("textos.get_opportunities@1", {
            scope: {},
            persistedBriefs: [],
            runOpportunities: { status: "ready", gaps: [] },
            // originSubjects, productChangeOutcome et valueLoop ABSENTS
            autreChoseEntierement: {},
          }),
        ),
    ]);
    const out = await readCapability("textos.get_opportunities@1", opts(fetchImpl));
    expect(out.shapeReport.match).toBe("ecart_observe");
    expect(out.shapeReport.expectedMissing).toEqual([
      "originSubjects",
      "productChangeOutcome",
      "valueLoop",
    ]);
    expect(out.shapeReport.unexpected).toEqual(["autreChoseEntierement"]);
    const obs = out.shapeReport.observations.join(" ");
    // Les TROIS causes possibles sont nommées, et aucune n'est tranchée.
    expect(obs).toMatch(/soit le produit rend autre chose/);
    expect(obs).toMatch(/soit cette réponse ne vient pas de cette capacité/);
    expect(obs).toMatch(/non tranché ici/);
    expect(obs).toMatch(/la lecture de code était peut-être incomplète/);
    // Et le relevé n'accuse personne par verdict.
    expect(obs).not.toMatch(/défaut du produit|bug|erreur du produit/i);
  });

  it("un sixième statut de run est relevé comme possible, pas comme une faute", async () => {
    const { fetchImpl } = stubFetch([
      () =>
        jsonResponse(
          resultEnvelope("textos.get_opportunities@1", {
            scope: {},
            persistedBriefs: [],
            runOpportunities: { status: "un_sixieme_etat" },
            originSubjects: [],
            productChangeOutcome: {},
            valueLoop: {},
          }),
        ),
    ]);
    const out = await readCapability("textos.get_opportunities@1", opts(fetchImpl));
    const obs = out.shapeReport.observations.join(" ");
    expect(obs).toMatch(/HORS de l'union fermée/);
    expect(obs).toMatch(/sixième état possible, ou lecture de code incomplète/);
    // La valeur n'est pas recopiée, même dans un relevé de forme.
    expect(obs).not.toMatch(/un_sixieme_etat/);
    expect(JSON.stringify(out.shapeReport)).not.toMatch(/un_sixieme_etat/);
  });

  it("`ready` sans `gaps` est décrit comme à vérifier, non tranché", async () => {
    const { fetchImpl } = stubFetch([
      () =>
        jsonResponse(
          resultEnvelope("textos.get_opportunities@1", {
            scope: {},
            persistedBriefs: [],
            runOpportunities: { status: "ready" },
            originSubjects: [],
            productChangeOutcome: {},
            valueLoop: {},
          }),
        ),
    ]);
    const out = await readCapability("textos.get_opportunities@1", opts(fetchImpl));
    expect(out.shapeReport.observations.join(" ")).toMatch(
      /`ready` SANS tableau `gaps`.*à vérifier côté produit, non tranché ici/,
    );
  });

  it("pour list_documents, le relevé décrit le PREMIER élément et le dit", async () => {
    const { fetchImpl } = stubFetch([
      () =>
        jsonResponse(
          resultEnvelope("textos.list_documents@1", [
            { jobId: "j", status: "succeeded", createdAt: "x", champInconnu: 1 },
            { jobId: "j2", status: "failed", createdAt: "y" },
          ]),
        ),
    ]);
    const out = await readCapability("textos.list_documents@1", opts(fetchImpl));
    expect(out.shapeReport.observations.join(" ")).toMatch(
      /tableau de 2 élément\(s\) ; le relevé décrit le PREMIER/,
    );
    expect(out.shapeReport.expectedMissing).toEqual(["originalName", "failureCode"]);
    expect(out.shapeReport.unexpected).toEqual(["champInconnu"]);
  });

  it("un tableau vide ne permet pas d'observer la forme de ses éléments", async () => {
    const { fetchImpl } = stubFetch([
      () => jsonResponse(resultEnvelope("textos.list_documents@1", [])),
    ]);
    const out = await readCapability("textos.list_documents@1", opts(fetchImpl));
    expect(out.shapeReport.match).toBe("non_observe");
    expect(out.shapeReport.observations.join(" ")).toMatch(/tableau VIDE/);
  });

  it("le relevé ne porte que des noms de clés, jamais une valeur de réponse", async () => {
    const S = "ZZVALEUR";
    const { fetchImpl } = stubFetch([
      () =>
        jsonResponse(
          resultEnvelope("textos.list_accepted_briefs@1", {
            briefs: [{ id: `${S}_id`, titre: `${S}_titre` }],
          }),
        ),
    ]);
    const out = await readCapability("textos.list_accepted_briefs@1", opts(fetchImpl));
    expect(out.shapeReport.match).toBe("conforme");
    expect(JSON.stringify(out.shapeReport)).not.toMatch(S);
  });

  it("le reçu porte le relevé, et la réserve qui dit qu'il n'arbitre pas", async () => {
    const { fetchImpl } = stubFetch([
      () => jsonResponse(resultEnvelope("textos.list_accepted_briefs@1", { briefs: [] })),
    ]);
    const out = await readCapability("textos.list_accepted_briefs@1", opts(fetchImpl));
    const receipt = buildReceipt({
      host: HOST,
      workspaceId: WORKSPACE,
      environment: { value: "e", provenance: "p", automaticallyVerified: false },
      executor: { value: "e", provenance: "p", automaticallyVerified: false },
      runtimeReference: {
        deploymentId: "d",
        sha: "0".repeat(40),
        ref: null,
        observedAtUtc: null,
        provenance: "p",
        observedByThisClient: false,
        caveat: "c",
      },
      outcomes: [out],
      maxPagesBound: 50,
      timeoutMs: 30_000,
    });
    expect(receipt.entries[0].shapeReport.match).toBe("conforme");
    const text = renderReceiptText(receipt);
    expect(text).toMatch(/forme OBSERVÉE  conforme au contrat de référence/);
    expect(receipt.standingCaveats.join(" ")).toMatch(/LU SUR LE CODE du produit/);
    expect(receipt.standingCaveats.join(" ")).toMatch(/Le relevé décrit ; il n'arbitre pas/);
    expect(auditReceiptRedaction(JSON.parse(JSON.stringify(receipt)))).toEqual([]);
  });
});

/* ------------------------------------------------------------------------- */

describe("réception : ce qui n'est pas reçu", () => {
  it("HTTP 200 avec du HTML n'est pas reçu", async () => {
    const { fetchImpl } = stubFetch([
      () =>
        new Response("<!doctype html><html><body>Vercel</body></html>", {
          status: 200,
          headers: { "content-type": "text/html" },
        }),
    ]);
    const out = await readCapability("textos.list_accepted_briefs@1", opts(fetchImpl));
    expect(out.verdict).toBe("not_received");
    expect(out.diagnostic).toBe("http_ok_html");
    expect(out.neverWrite).toContain("réponse métier");
  });

  it("HTTP 200 avec un autre capabilityId n'est pas reçu", async () => {
    const { fetchImpl } = stubFetch([
      () => jsonResponse(resultEnvelope("textos.list_documents@1", { briefs: [] })),
    ]);
    const out = await readCapability("textos.list_accepted_briefs@1", opts(fetchImpl));
    expect(out.verdict).toBe("not_received");
    expect(out.diagnostic).toBe("http_ok_capability_mismatch");
  });

  it("HTTP 200 sans traceId n'est pas reçu", async () => {
    const { fetchImpl } = stubFetch([
      () =>
        jsonResponse({
          kind: "result",
          capabilityId: "textos.list_accepted_briefs@1",
          result: { briefs: [] },
          traceId: "",
        }),
    ]);
    const out = await readCapability("textos.list_accepted_briefs@1", opts(fetchImpl));
    expect(out.verdict).toBe("not_received");
    expect(out.diagnostic).toBe("http_ok_missing_trace_id");
  });

  it("HTTP 202 kind:job ne correspond pas au contrat inline", async () => {
    const { fetchImpl } = stubFetch([
      () =>
        jsonResponse(
          { kind: "job", capabilityId: "textos.list_documents@1", jobId: "job_x", traceId: "trace_j" },
          202,
        ),
    ]);
    const out = await readCapability("textos.list_documents@1", opts(fetchImpl));
    expect(out.verdict).toBe("not_received");
    expect(out.diagnostic).toBe("http_202_job_not_inline");
    expect(out.permittedDiagnosis).toMatch(/ne correspond pas au contrat inline/);
  });

  it("une redirection n'est pas suivie et n'est pas une réponse métier", async () => {
    const { fetchImpl } = stubFetch([
      () => new Response(null, { status: 307, headers: { location: "https://autre-alias.invalid/x" } }),
    ]);
    const out = await readCapability("textos.list_documents@1", opts(fetchImpl));
    expect(out.verdict).toBe("not_received");
    expect(out.diagnostic).toBe("redirect_not_followed");
  });

  it("corps non JSON en 200 n'est pas reçu", async () => {
    const { fetchImpl } = stubFetch([() => new Response("pas du json", { status: 200 })]);
    const out = await readCapability("textos.list_documents@1", opts(fetchImpl));
    expect(out.verdict).toBe("not_received");
    expect(out.diagnostic).toBe("http_ok_non_json");
  });

  it("erreur réseau : appel non reçu, détail borné, jamais « absence de sources »", async () => {
    const fetchImpl = (async () => {
      throw new TypeError("fetch failed");
    }) as unknown as typeof fetch;
    const out = await readCapability("textos.get_opportunities@1", opts(fetchImpl));
    expect(out.verdict).toBe("not_received");
    expect(out.diagnostic).toBe("network_error");
    expect(out.permittedDiagnosis).toMatch(/appel non reçu/);
    expect(out.neverWrite).toContain("absence de sources");
  });

  it("délai dépassé : appel non reçu", async () => {
    const fetchImpl = (async () => {
      const e = new Error("timed out");
      e.name = "TimeoutError";
      throw e;
    }) as unknown as typeof fetch;
    const out = await readCapability("textos.get_opportunities@1", opts(fetchImpl));
    expect(out.diagnostic).toBe("timeout");
    expect(out.verdict).toBe("not_received");
  });
});

/* ------------------------------------------------------------------------- */

describe("refus JSON — code, status et traceId AU NIVEAU SUPÉRIEUR", () => {
  it("401 invalid_bearer_token : authentification non reçue, jamais « API indisponible »", async () => {
    const { fetchImpl } = stubFetch([
      () =>
        problemResponse(
          {
            type: "urn:textos:problem:invalid_bearer_token",
            title: "Authentication failed",
            status: 401,
            code: "invalid_bearer_token",
            traceId: "trace_synth_401",
          },
          401,
        ),
    ]);
    const out = await readCapability("textos.get_opportunities@1", opts(fetchImpl));
    expect(out.verdict).toBe("refused");
    expect(out.diagnostic).toBe("refused_401_no_authentication_received");
    expect(out.permittedDiagnosis).toBe("authentification non reçue dans cet exécutant");
    expect(out.neverWrite).toEqual(["API indisponible", "accès métier validé"]);
    expect(out.traceIds).toEqual(["trace_synth_401"]);
    expect(out.pages[0].problem?.code).toBe("invalid_bearer_token");
    expect(out.pages[0].problem?.bodyStatus).toBe(401);
  });

  it("403 : le code précis est conservé, et « scope absent » reste interdit", async () => {
    for (const code of ["capability_not_enabled", "operation_disabled", "contract_refused"]) {
      const { fetchImpl } = stubFetch([
        () => problemResponse({ status: 403, code, traceId: `trace_${code}` }, 403),
      ]);
      const out = await readCapability("textos.list_documents@1", opts(fetchImpl));
      expect(out.verdict).toBe("refused");
      expect(out.diagnostic).toBe("refused_403");
      expect(out.pages[0].problem?.code).toBe(code);
      expect(out.neverWrite).toContain("scope absent (sur le seul statut)");
    }
  });

  it("404 not_found ne conclut pas « capacité non exposée » et conserve le contexte", async () => {
    const { fetchImpl } = stubFetch([
      () => problemResponse({ status: 404, code: "not_found", traceId: "trace_404" }, 404),
    ]);
    const out = await readCapability("textos.list_github_connections@1", opts(fetchImpl));
    expect(out.diagnostic).toBe("refused_404_not_found");
    expect(out.permittedDiagnosis).toMatch(/ne distingue PAS à lui seul QUATRE cas/);
    expect(out.permittedDiagnosis).toMatch(/VERSION non exposée/);
    expect(out.neverWrite).toContain("capacité non exposée (comme conclusion)");
    expect(out.traceIds).toEqual(["trace_404"]);
  });

  it("503 api_temporarily_disabled : interrupteur runtime, jamais « jeton faux »", async () => {
    const { fetchImpl } = stubFetch([
      () =>
        problemResponse({ status: 503, code: "api_temporarily_disabled", traceId: "trace_503a" }, 503),
    ]);
    const out = await readCapability("textos.get_opportunities@1", opts(fetchImpl));
    expect(out.diagnostic).toBe("refused_503_api_temporarily_disabled");
    expect(out.neverWrite).toContain("jeton faux");
  });

  it("503 api_control_plane_not_ready : control plane, jamais « liste vide »", async () => {
    const { fetchImpl } = stubFetch([
      () =>
        problemResponse(
          { status: 503, code: "api_control_plane_not_ready", traceId: "trace_503b" },
          503,
        ),
    ]);
    const out = await readCapability("textos.list_accepted_briefs@1", opts(fetchImpl));
    expect(out.diagnostic).toBe("refused_503_api_control_plane_not_ready");
    expect(out.neverWrite).toContain("liste vide");
    expect(out.itemCount).toBe(0);
    // Un refus n'est pas une réussite métier vide.
    expect(out.businessEmpty).toBe(false);
  });

  it("le code du niveau supérieur primes sur error.code", async () => {
    const { fetchImpl } = stubFetch([
      () =>
        problemResponse(
          {
            status: 403,
            code: "operation_disabled",
            traceId: "trace_top",
            error: { code: "something_else" },
          },
          403,
        ),
    ]);
    const out = await readCapability("textos.list_documents@1", opts(fetchImpl));
    expect(out.pages[0].problem?.code).toBe("operation_disabled");
  });

  it("un refus sans code au niveau supérieur retombe sur error.code sans perdre le diagnostic", async () => {
    const { fetchImpl } = stubFetch([
      () => problemResponse({ status: 403, traceId: "trace_nested", error: { code: "nested_only" } }, 403),
    ]);
    const out = await readCapability("textos.list_documents@1", opts(fetchImpl));
    expect(out.verdict).toBe("refused");
    expect(out.pages[0].problem?.code).toBe("nested_only");
  });
});

/* ------------------------------------------------------------------------- */

describe("pagination — une interruption ne devient jamais une liste complète", () => {
  it("candidats concurrents : trois pages jusqu'au curseur null", async () => {
    const { fetchImpl, calls } = stubFetch([
      () =>
        jsonResponse(
          resultEnvelope("textos.list_competitor_candidates@1", {
            items: [{ id: 1 }, { id: 2 }],
            next: HEX64_A,
          }),
        ),
      () =>
        jsonResponse(
          resultEnvelope("textos.list_competitor_candidates@1", { items: [{ id: 3 }], next: HEX64_B }),
        ),
      () =>
        jsonResponse(
          resultEnvelope("textos.list_competitor_candidates@1", { items: [{ id: 4 }], next: null }),
        ),
    ]);
    const out = await readCapability("textos.list_competitor_candidates@1", opts(fetchImpl));
    expect(out.verdict).toBe("received");
    expect(out.completeness).toBe("complete");
    expect(out.pagesReceived).toBe(3);
    expect(out.itemCount).toBe(4);
    expect(out.partialReason).toBeNull();
    // Le curseur est reporté SANS TRANSFORMATION dans payload.after, limite conservée.
    expect(calls[0].body.payload).toEqual({ limit: 100 });
    expect(calls[1].body.payload).toEqual({ limit: 100, after: HEX64_A });
    expect(calls[2].body.payload).toEqual({ limit: 100, after: HEX64_B });
  });

  it("connexions GitHub : nextCursor reporté sans transformation", async () => {
    const opaque = "x".repeat(128);
    const { fetchImpl, calls } = stubFetch([
      () =>
        jsonResponse(
          resultEnvelope("textos.list_github_connections@1", {
            connections: [{ id: "c1" }],
            nextCursor: opaque,
            providerVerification: "not_checked",
          }),
        ),
      () =>
        jsonResponse(
          resultEnvelope("textos.list_github_connections@1", {
            connections: [{ id: "c2" }],
            nextCursor: null,
            providerVerification: "not_checked",
          }),
        ),
    ]);
    const out = await readCapability("textos.list_github_connections@1", opts(fetchImpl));
    expect(out.completeness).toBe("complete");
    expect(out.itemCount).toBe(2);
    expect(calls[1].body.payload).toEqual({ limit: 100, after: opaque });
  });

  it("curseur RÉPÉTÉ ⇒ PARTIELLE, avec les pages réellement reçues", async () => {
    const { fetchImpl } = stubFetch([
      () =>
        jsonResponse(
          resultEnvelope("textos.list_competitor_candidates@1", { items: [{ id: 1 }], next: HEX64_A }),
        ),
      () =>
        jsonResponse(
          resultEnvelope("textos.list_competitor_candidates@1", { items: [{ id: 2 }], next: HEX64_A }),
        ),
    ]);
    const out = await readCapability("textos.list_competitor_candidates@1", opts(fetchImpl));
    expect(out.verdict).toBe("received");
    expect(out.completeness).toBe("partial");
    expect(out.partialReason).toMatch(/curseur répété/);
    expect(out.pagesReceived).toBe(2);
    expect(out.itemCount).toBe(2);
    expect(out.notes.join(" ")).toMatch(/n'est PAS une liste complète/);
  });

  it("curseur INVALIDE (hors 64 hexadécimaux) ⇒ PARTIELLE", async () => {
    const { fetchImpl } = stubFetch([
      () =>
        jsonResponse(
          resultEnvelope("textos.list_competitor_candidates@1", { items: [{ id: 1 }], next: "ZZZZ" }),
        ),
    ]);
    const out = await readCapability("textos.list_competitor_candidates@1", opts(fetchImpl));
    expect(out.completeness).toBe("partial");
    expect(out.partialReason).toMatch(/curseur invalide/);
    expect(out.notes.join(" ")).toMatch(/64 hexadécimaux attendus/);
  });

  it("curseur GitHub trop long (> 128) ⇒ PARTIELLE", async () => {
    const { fetchImpl } = stubFetch([
      () =>
        jsonResponse(
          resultEnvelope("textos.list_github_connections@1", {
            connections: [{ id: "c1" }],
            nextCursor: "y".repeat(129),
            providerVerification: "not_checked",
          }),
        ),
    ]);
    const out = await readCapability("textos.list_github_connections@1", opts(fetchImpl));
    expect(out.completeness).toBe("partial");
    expect(out.notes.join(" ")).toMatch(/128 caractères/);
  });

  it("erreur intermédiaire en page 2 ⇒ PARTIELLE, les items de la page 1 restent comptés", async () => {
    let n = 0;
    const fetchImpl = (async () => {
      n += 1;
      if (n === 1) {
        return jsonResponse(
          resultEnvelope("textos.list_competitor_candidates@1", { items: [{ id: 1 }], next: HEX64_A }),
        );
      }
      return problemResponse({ status: 503, code: "api_temporarily_disabled", traceId: "t2" }, 503);
    }) as unknown as typeof fetch;
    const out = await readCapability("textos.list_competitor_candidates@1", opts(fetchImpl));
    expect(out.verdict).toBe("received");
    expect(out.completeness).toBe("partial");
    expect(out.partialReason).toMatch(/erreur intermédiaire en page 1/);
    expect(out.pagesReceived).toBe(1);
    expect(out.itemCount).toBe(1);
  });

  it("borne de sécurité atteinte ⇒ PARTIELLE, jamais « complet »", async () => {
    let n = 0;
    const fetchImpl = (async () => {
      n += 1;
      const cursor = String(n).padStart(64, "0");
      return jsonResponse(
        resultEnvelope("textos.list_competitor_candidates@1", { items: [{ id: n }], next: cursor }),
      );
    }) as unknown as typeof fetch;
    const out = await readCapability(
      "textos.list_competitor_candidates@1",
      opts(fetchImpl, { maxPages: 3 }),
    );
    expect(out.completeness).toBe("partial");
    expect(out.partialReason).toMatch(/borne de sécurité atteinte \(3 pages\)/);
    expect(out.pagesReceived).toBe(3);
  });

  it("échec dès la page 1 : aucune page reçue, verdict porté par la lecture", async () => {
    const { fetchImpl } = stubFetch([
      () => problemResponse({ status: 401, code: "invalid_bearer_token", traceId: "t" }, 401),
    ]);
    const out = await readCapability("textos.list_competitor_candidates@1", opts(fetchImpl));
    expect(out.verdict).toBe("refused");
    expect(out.completeness).toBe("partial");
    expect(out.partialReason).toBe("aucune page reçue");
    expect(out.pagesReceived).toBe(0);
    expect(out.itemCount).toBe(0);
  });

  it("les lectures paginées portent la réserve de non-photographie transactionnelle", async () => {
    const { fetchImpl } = stubFetch([
      () =>
        jsonResponse(
          resultEnvelope("textos.list_competitor_candidates@1", { items: [], next: null }),
        ),
    ]);
    const out = await readCapability("textos.list_competitor_candidates@1", opts(fetchImpl));
    expect(out.notes.join(" ")).toMatch(/photographie transactionnelle/);
  });

  it("les lectures non paginées ne sont ni complete ni partial par défaut", async () => {
    const briefs = stubFetch([
      () => jsonResponse(resultEnvelope("textos.list_accepted_briefs@1", { briefs: [{ id: "b" }] })),
    ]);
    const out = await readCapability("textos.list_accepted_briefs@1", opts(briefs.fetchImpl));
    expect(out.completeness).toBe("single_page");
    expect(out.limits).toMatch(/n'établit ni sa qualité ni sa publication/);
  });
});

/* ------------------------------------------------------------------------- */

describe("le reçu", () => {
  const declared = {
    value: "etiquette-synthetique",
    provenance: "étiquette synthétique de contrôle local",
    automaticallyVerified: false as const,
  };
  const runtimeReference = {
    deploymentId: "dpl_SYNTH",
    sha: "0".repeat(40),
    ref: "branche/synthetique",
    observedAtUtc: "2026-12-03T05:00:00.000Z",
    provenance: "référence synthétique de contrôle local",
    observedByThisClient: false as const,
    caveat: "référence attendue, pas une mesure",
  };

  async function fiveOutcomes() {
    const plans: readonly [string, () => Response][] = [
      [
        "textos.get_opportunities@1",
        () =>
          jsonResponse(
            resultEnvelope("textos.get_opportunities@1", {
              scope: {},
              persistedBriefs: [],
              runOpportunities: { status: "no_panel_selected" },
              originSubjects: [{ id: "s1" }],
            }),
          ),
      ],
      [
        "textos.list_competitor_candidates@1",
        () =>
          jsonResponse(
            resultEnvelope("textos.list_competitor_candidates@1", { items: [{ id: 1 }], next: null }),
          ),
      ],
      [
        "textos.list_accepted_briefs@1",
        () => jsonResponse(resultEnvelope("textos.list_accepted_briefs@1", { briefs: [] })),
      ],
      ["textos.list_documents@1", () => jsonResponse(resultEnvelope("textos.list_documents@1", []))],
      [
        "textos.list_github_connections@1",
        () =>
          jsonResponse(
            resultEnvelope("textos.list_github_connections@1", {
              connections: [],
              nextCursor: null,
              providerVerification: "not_checked",
            }),
          ),
      ],
    ];
    const outcomes = [];
    for (const [capabilityId, factory] of plans) {
      const { fetchImpl } = stubFetch([factory]);
      outcomes.push(await readCapability(capabilityId, opts(fetchImpl)));
    }
    return outcomes;
  }

  it("porte les champs attendus et aucune identité présentée comme vérifiée", async () => {
    const receipt = buildReceipt({
      host: HOST,
      workspaceId: WORKSPACE,
      environment: declared,
      executor: declared,
      runtimeReference,
      outcomes: await fiveOutcomes(),
      maxPagesBound: 50,
      timeoutMs: 30_000,
    });
    expect(receipt.clientVersion).toBe(CLIENT_VERSION);
    // La version doit avoir bougé depuis la première : le reçu a changé de forme et de
    // sémantique plusieurs fois, et deux comportements différents ne doivent pas se
    // déclarer sous la même version — un reçu est lu plus tard, sans son code.
    expect(CLIENT_VERSION).not.toBe("lot-a-reception/1.0.0");
    expect(CLIENT_VERSION).toMatch(/^lot-a-reception\/\d+\.\d+\.\d+$/);
    expect(receipt.calledAtUtc).toMatch(/Z$/);
    expect(receipt.host).toBe(HOST);
    expect(receipt.workspaceId).toBe(WORKSPACE);
    expect(receipt.entries).toHaveLength(5);
    expect(receipt.environment.automaticallyVerified).toBe(false);
    expect(receipt.executor.automaticallyVerified).toBe(false);
    expect(receipt.runtimeReference.observedByThisClient).toBe(false);
    expect(receipt.summary.allFiveReceived).toBe(true);
    expect(receipt.summary.received).toBe(5);
  });

  it("allFiveReceived est faux dès qu'une lecture est refusée ou partielle", async () => {
    const outcomes = await fiveOutcomes();
    const { fetchImpl } = stubFetch([
      () => problemResponse({ status: 401, code: "invalid_bearer_token", traceId: "t" }, 401),
    ]);
    const refused = await readCapability("textos.get_opportunities@1", opts(fetchImpl));
    const receipt = buildReceipt({
      host: HOST,
      workspaceId: WORKSPACE,
      environment: declared,
      executor: declared,
      runtimeReference,
      outcomes: [refused, ...outcomes.slice(1)],
      maxPagesBound: 50,
      timeoutMs: 30_000,
    });
    expect(receipt.summary.allFiveReceived).toBe(false);
    expect(receipt.summary.refused).toBe(1);
    expect(renderReceiptText(receipt)).toMatch(/la réception P01 n'est pas établie par ce reçu/);
  });

  it("le garde-fou de rédaction passe sur un reçu normal", async () => {
    const receipt = buildReceipt({
      host: HOST,
      workspaceId: WORKSPACE,
      environment: declared,
      executor: declared,
      runtimeReference,
      outcomes: await fiveOutcomes(),
      maxPagesBound: 50,
      timeoutMs: 30_000,
    });
    expect(auditReceiptRedaction(JSON.parse(JSON.stringify(receipt)))).toEqual([]);
  });

  it("le garde-fou REFUSE un corps métier, un en-tête ou une valeur de jeton", () => {
    const cases: readonly [string, unknown, RegExp][] = [
      ["corps métier", { items: [{ name: "concurrent" }] }, /clé interdite : items/],
      ["titres de documents", { originalName: "contrat.docx" }, /clé interdite : originalName/],
      ["noms de dépôts", { repository: "org/depot" }, /clé interdite : repository/],
      ["en-têtes", { headers: {} }, /clé interdite : headers/],
      ["message d'erreur arbitraire", { message: "oops" }, /clé interdite : message/],
      ["valeur de curseur", { host: HEX64_C }, /curseur hexadécimal/],
      ["jeton porteur", { host: "Bearer abcdef" }, /mot « Bearer »/],
      ["clé hors allowlist", { surprise: 1 }, /hors allowlist : surprise/],
    ];
    for (const [label, payload, re] of cases) {
      const violations = auditReceiptRedaction(payload);
      expect(violations.length, label).toBeGreaterThan(0);
      expect(violations.map((v) => v.reason).join(" | "), label).toMatch(re);
    }
  });

  it("le rendu texte ne contient ni jeton, ni curseur, ni mot « Authorization: »", async () => {
    const receipt = buildReceipt({
      host: HOST,
      workspaceId: WORKSPACE,
      environment: declared,
      executor: declared,
      runtimeReference,
      outcomes: await fiveOutcomes(),
      maxPagesBound: 50,
      timeoutMs: 30_000,
    });
    const text = renderReceiptText(receipt);
    expect(text).not.toMatch(/\b[0-9a-f]{64}\b/i);
    expect(text).not.toMatch(/authorization\s*:/i);
    expect(text).not.toMatch(/bearer\s+\S/i);
    // Les réserves permanentes, elles, doivent être présentes.
    expect(text).toMatch(/PAS mesurée par ce script/);
    expect(text).toMatch(/non vérifiées automatiquement/);
    expect(text).toMatch(/aucun inventaire historique exhaustif/);
    expect(text).toMatch(/n'appelle pas GitHub/);
  });
});

/* ------------------------------------------------------------------------- */

describe("inférence d'exposition — et sa direction", () => {
  it("un 401 atteste que la capacité est exposée (exposition vérifiée avant l'authentification)", async () => {
    const { fetchImpl } = stubFetch([
      () =>
        problemResponse(
          { status: 401, code: "invalid_bearer_token", traceId: "trace_401" },
          401,
        ),
    ]);
    const out = await readCapability("textos.get_opportunities@1", opts(fetchImpl));
    const notes = out.notes.join(" ");
    expect(notes).toMatch(/atteste que la capacité EST exposée/);
    expect(notes).toMatch(/avant l'authentification/);
    // L'inférence est explicitement unidirectionnelle.
    expect(notes).toMatch(/ne va QUE dans ce sens/);
  });

  it("un 404 n'établit PAS la non-exposition : l'inférence inverse est marquée invalide", async () => {
    const { fetchImpl } = stubFetch([
      () => problemResponse({ status: 404, code: "not_found", traceId: "trace_404" }, 404),
    ]);
    const out = await readCapability("textos.list_documents@1", opts(fetchImpl));
    const notes = out.notes.join(" ");
    expect(notes).toMatch(/l'inférence inverse est INVALIDE/);
    // Les QUATRE cas qu'un 404 recouvre, la version absente comprise.
    expect(notes).toMatch(/quatre cas indiscernables/);
    expect(notes).toMatch(/capacité absente/);
    expect(notes).toMatch(/VERSION absente/);
    expect(notes).toMatch(/espace non autorisé masqué/);
    expect(notes).toMatch(/ressource absente/);
    expect(notes).toMatch(/get_opportunities@99 rend 404 alors que @1 rend 401/);
    // Et le diagnostic permis ne conclut rien non plus.
    expect(out.permittedDiagnosis).toMatch(/ne distingue PAS à lui seul/);
    expect(out.neverWrite).toContain("capacité non exposée (comme conclusion)");
  });

  it("aucune note d'exposition n'est attachée à un diagnostic qui ne la porte pas", async () => {
    const { fetchImpl } = stubFetch([
      () => problemResponse({ status: 403, code: "operation_disabled", traceId: "t" }, 403),
    ]);
    const out = await readCapability("textos.list_documents@1", opts(fetchImpl));
    expect(out.notes.join(" ")).not.toMatch(/EST exposée/);
  });
});

/* ------------------------------------------------------------------------- */

describe("âge de la référence runtime", () => {
  const declared = {
    value: "etiquette-synthetique",
    provenance: "étiquette synthétique de contrôle local",
    automaticallyVerified: false as const,
  };

  function receiptWith(observedAtUtc: string | null, calledAtUtc: string) {
    return buildReceipt({
      host: HOST,
      workspaceId: WORKSPACE,
      environment: declared,
      executor: declared,
      runtimeReference: {
        deploymentId: "dpl_SYNTH",
        sha: "0".repeat(40),
        ref: "branche/synthetique",
        observedAtUtc,
        provenance: "référence synthétique",
        observedByThisClient: false,
        caveat: "référence attendue, pas une mesure",
      },
      outcomes: [],
      maxPagesBound: 50,
      timeoutMs: 30_000,
      calledAtUtc,
    });
  }

  it("calcule l'âge en minutes entre le relevé et l'appel", () => {
    const r = receiptWith("2026-12-03T05:00:00.000Z", "2026-12-03T08:30:00.000Z");
    expect(r.runtimeReferenceAgeMinutes).toBe(210);
    expect(renderReceiptText(r)).toMatch(/210 min avant cet appel/);
  });

  it("une référence sans heure de relevé donne un âge inconnu, jamais zéro", () => {
    const r = receiptWith(null, "2026-12-03T08:30:00.000Z");
    expect(r.runtimeReferenceAgeMinutes).toBeNull();
    expect(renderReceiptText(r)).toMatch(/inconnu \(aucune heure de relevé fournie\)/);
  });

  it("au-delà de la fenêtre, le reçu déclare la FRAÎCHEUR INCONNUE — pas la péremption", () => {
    const r = receiptWith("2026-12-03T05:00:00.000Z", "2026-12-03T08:30:00.000Z");
    expect(r.runtimeReferenceAgeMinutes).toBe(210);
    expect(r.runtimeReferenceFreshnessUnknown).toBe(true);
    const text = renderReceiptText(r);
    expect(text).toMatch(/FRAÎCHEUR DE CETTE RÉFÉRENCE : INCONNUE/);
    expect(text).toMatch(/au-delà de la fenêtre de 60 min/);
    expect(text).toMatch(/réf\. runtime\s+fraîcheur INCONNUE/);
    // Il REFUSE les deux lectures, pas seulement la favorable.
    expect(text).toMatch(/ne dit PAS qu'elle est périmée/);
    expect(text).toMatch(/ni comme ne le décrivant\s*\n?\s*plus/);
    // Et il n'affirme nulle part une péremption.
    expect(text).not.toMatch(/RÉFÉRENCE RUNTIME PÉRIMÉE/);
  });

  it("une référence dans la fenêtre ne déclenche aucun avertissement", () => {
    const r = receiptWith("2026-12-03T05:00:00.000Z", "2026-12-03T05:13:00.000Z");
    expect(r.runtimeReferenceAgeMinutes).toBe(13);
    expect(r.runtimeReferenceFreshnessUnknown).toBe(false);
    const text = renderReceiptText(r);
    expect(text).not.toMatch(/FRAÎCHEUR DE CETTE RÉFÉRENCE/);
    expect(text).toMatch(/dans la fenêtre de fraîcheur/);
  });

  it("un âge INCONNU rend la fraîcheur inconnue, sans la supposer ni la nier", () => {
    const r = receiptWith(null, "2026-12-03T08:30:00.000Z");
    expect(r.runtimeReferenceAgeMinutes).toBeNull();
    expect(r.runtimeReferenceFreshnessUnknown).toBe(true);
    const text = renderReceiptText(r);
    expect(text).toMatch(/FRAÎCHEUR DE CETTE RÉFÉRENCE : INCONNUE/);
    expect(text).toMatch(/Aucune heure de relevé n'a été fournie/);
    expect(text).toMatch(/ne dit PAS qu'elle est périmée/);
  });

  it("la fenêtre est juste au bord : 60 min passe, 61 min bascule en inconnu", () => {
    const base = Date.parse("2026-12-03T05:00:00.000Z");
    const at = (min: number) => new Date(base + min * 60_000).toISOString();
    expect(RUNTIME_REFERENCE_FRESHNESS_WINDOW_MINUTES).toBe(60);
    expect(
      receiptWith("2026-12-03T05:00:00.000Z", at(60)).runtimeReferenceFreshnessUnknown,
    ).toBe(false);
    expect(
      receiptWith("2026-12-03T05:00:00.000Z", at(61)).runtimeReferenceFreshnessUnknown,
    ).toBe(true);
  });

  it("le reçu n'affirme PAS qu'une identification est injectée — il ne peut pas l'attester", () => {
    const r = receiptWith("2026-12-03T05:00:00.000Z", "2026-12-03T05:10:00.000Z");
    const caveats = r.standingCaveats.join(" ");
    // L'invariant VÉRIFIABLE est conservé : ce client ne touche pas au jeton.
    expect(caveats).toMatch(/n'écrit, ne lit ni ne journalise jamais d'en-tête d'identification/);
    expect(caveats).toMatch(/n'envoie que `content-type` et `accept`/);
    // La formulation évite « Authorization » suivi d'un deux-points : la typographie
    // française met une espace avant, et le garde-fou de rédaction de ce reçu interdit
    // ce motif à juste titre. Il a attrapé ma première rédaction de cette réserve.
    // Et ce qu'il ne peut pas attester est dit comme tel.
    expect(caveats).toMatch(/CE QU'IL NE PEUT PAS ATTESTER/);
    expect(caveats).toMatch(/compatible avec une requête n'ayant porté AUCUNE identification/);
    // La prémisse fausse du mandat n'est plus affirmée nulle part dans le reçu.
    expect(caveats).not.toMatch(/est injecté par le proxy/);
  });

  it("le reçu dit le SENS de la divergence de qualification sans en porter les données", () => {
    const r = receiptWith("2026-12-03T05:00:00.000Z", "2026-12-03T05:10:00.000Z");
    const caveats = r.standingCaveats.join(" ");
    expect(caveats).toMatch(/artefact DISTINCT de ce reçu/);
    expect(caveats).toMatch(/ne conclut JAMAIS « document exploitable » là où le produit ne le conclurait pas/);
    expect(caveats).toMatch(/vérifiée par un contrôle, pas affirmée/);
    // Et le reçu reste structurellement vide de qualification.
    const serialise = JSON.stringify(r);
    expect(serialise).not.toMatch(/documentsDetail|documentSignals|succeeded_readable|needs_representation/);
  });

  it("la règle générale est consignée dans les réserves permanentes", () => {
    const r = receiptWith("2026-12-03T05:00:00.000Z", "2026-12-03T05:10:00.000Z");
    expect(r.standingCaveats.join(" ")).toMatch(
      /ni un résultat favorable, ni un résultat défavorable — c'est une absence/,
    );
  });

  it("le reçu dit explicitement qu'il n'atteste pas le SHA servi pendant l'appel", () => {
    const r = receiptWith("2026-12-03T05:00:00.000Z", "2026-12-03T05:10:00.000Z");
    const text = renderReceiptText(r);
    expect(text).toMatch(/n'atteste pas le SHA servi au moment de l'appel/);
    expect(text).toMatch(/toute fusion dans/);
    expect(r.standingCaveats.join(" ")).toMatch(/déplace l'alias, l'hôte restant le même/);
  });

  it("le garde-fou accepte les nouveaux champs et refuse toujours un SHA de 64 hexadécimaux", () => {
    const r = receiptWith("2026-12-03T05:00:00.000Z", "2026-12-03T05:10:00.000Z");
    expect(auditReceiptRedaction(JSON.parse(JSON.stringify(r)))).toEqual([]);
    // Un SHA de 40 hexadécimaux est autorisé ; un curseur de 64 ne l'est pas.
    const tampered = JSON.parse(JSON.stringify(r));
    tampered.runtimeReference.sha = "a".repeat(64);
    expect(auditReceiptRedaction(tampered).length).toBeGreaterThan(0);
  });
});

/* ------------------------------------------------------------------------- */

describe("export de détail des documents — hors reçu, sur demande explicite", () => {
  const docs = [
    {
      jobId: "job_1",
      originalName: "contrat-prive.docx",
      status: "failed",
      createdAt: "2026-12-01T00:00:00Z",
      failureCode: "parse_error",
      provenance: "assistant",
      secretInterne: "ne doit pas sortir",
      texteExtrait: "corps metier prive",
    },
  ];

  it("ne collecte RIEN sans le drapeau", async () => {
    const { fetchImpl } = stubFetch([
      () => jsonResponse(resultEnvelope("textos.list_documents@1", docs)),
    ]);
    const out = await readCapability("textos.list_documents@1", opts(fetchImpl));
    expect(out.verdict).toBe("received");
    expect(out.itemCount).toBe(1);
    expect(out.documentsDetail).toBeUndefined();
    expect(JSON.stringify(out)).not.toMatch(/contrat-prive/);
  });

  it("avec le drapeau, collecte les QUATRE champs structurels et AUCUN titre", async () => {
    const { fetchImpl } = stubFetch([
      () => jsonResponse(resultEnvelope("textos.list_documents@1", docs)),
    ]);
    const out = await readCapability(
      "textos.list_documents@1",
      opts(fetchImpl, { collectDocumentsDetail: true }),
    );
    expect(out.documentsDetail).toEqual([
      {
        jobId: "job_1",
        status: "failed",
        createdAt: "2026-12-01T00:00:00Z",
        failureCode: "parse_error",
      },
    ]);
    // Le titre n'y est PAS : cet export est transmissible par construction.
    const serialized = JSON.stringify(out.documentsDetail);
    expect(serialized).not.toMatch(/contrat-prive/);
    expect(serialized).not.toMatch(/originalName/);
    expect(serialized).not.toMatch(/secretInterne/);
    expect(serialized).not.toMatch(/texteExtrait/);
    expect(serialized).not.toMatch(/provenance/);
  });

  it("les titres exigent un SECOND accord, distinct du premier", async () => {
    // Le drapeau des titres SEUL ne collecte rien : il ne contourne pas le premier.
    const a = stubFetch([() => jsonResponse(resultEnvelope("textos.list_documents@1", docs))]);
    const sansExport = await readCapability(
      "textos.list_documents@1",
      opts(a.fetchImpl, { includeDocumentTitles: true }),
    );
    expect(sansExport.documentsDetail).toBeUndefined();
    expect(JSON.stringify(sansExport)).not.toMatch(/contrat-prive/);

    // Les deux ensemble ajoutent le titre, et rien d'autre.
    const b = stubFetch([() => jsonResponse(resultEnvelope("textos.list_documents@1", docs))]);
    const avecTitres = await readCapability(
      "textos.list_documents@1",
      opts(b.fetchImpl, { collectDocumentsDetail: true, includeDocumentTitles: true }),
    );
    expect(avecTitres.documentsDetail).toEqual([
      {
        jobId: "job_1",
        status: "failed",
        createdAt: "2026-12-01T00:00:00Z",
        failureCode: "parse_error",
        originalName: "contrat-prive.docx",
      },
    ]);
    const serialized = JSON.stringify(avecTitres.documentsDetail);
    expect(serialized).not.toMatch(/secretInterne/);
    expect(serialized).not.toMatch(/texteExtrait/);
  });

  it("qualifier par ÉLIMINATION ne demande aucun titre", async () => {
    // Trois jobs, un seul en échec : il s'identifie sans titre.
    const fenetre = [
      { jobId: "job_a", originalName: "a.docx", status: "ready", createdAt: "2026-12-01T00:00:00Z" },
      {
        jobId: "job_b",
        originalName: "b.pdf",
        status: "failed",
        createdAt: "2026-12-02T00:00:00Z",
        failureCode: "parse_error",
      },
      { jobId: "job_c", originalName: "c.md", status: "ready", createdAt: "2026-12-03T00:00:00Z" },
    ];
    const { fetchImpl } = stubFetch([
      () => jsonResponse(resultEnvelope("textos.list_documents@1", fenetre)),
    ]);
    const out = await readCapability(
      "textos.list_documents@1",
      opts(fetchImpl, { collectDocumentsDetail: true }),
    );
    const rows = out.documentsDetail ?? [];
    expect(rows).toHaveLength(3);
    const enEchec = rows.filter((r) => r.status === "failed");
    expect(enEchec).toHaveLength(1);
    expect(enEchec[0].jobId).toBe("job_b");
    expect(enEchec[0].failureCode).toBe("parse_error");
    // Aucun titre n'a servi, et aucun n'est présent.
    expect(JSON.stringify(rows)).not.toMatch(/\.docx|\.pdf|\.md|originalName/);
  });

  it("le drapeau n'affecte aucune autre des cinq lectures", async () => {
    const { fetchImpl } = stubFetch([
      () =>
        jsonResponse(
          resultEnvelope("textos.list_accepted_briefs@1", { briefs: [{ id: "b", titre: "privé" }] }),
        ),
    ]);
    const out = await readCapability(
      "textos.list_accepted_briefs@1",
      opts(fetchImpl, { collectDocumentsDetail: true }),
    );
    expect(out.documentsDetail).toBeUndefined();
    expect(JSON.stringify(out)).not.toMatch(/privé/);
  });

  it("le détail n'entre JAMAIS dans le reçu, et le garde-fou le rejetterait", async () => {
    const { fetchImpl } = stubFetch([
      () => jsonResponse(resultEnvelope("textos.list_documents@1", docs)),
    ]);
    const out = await readCapability(
      "textos.list_documents@1",
      opts(fetchImpl, { collectDocumentsDetail: true }),
    );
    const receipt = buildReceipt({
      host: HOST,
      workspaceId: WORKSPACE,
      environment: {
        value: "e",
        provenance: "p",
        automaticallyVerified: false,
      },
      executor: { value: "e", provenance: "p", automaticallyVerified: false },
      runtimeReference: {
        deploymentId: "dpl_SYNTH",
        sha: "0".repeat(40),
        ref: null,
        observedAtUtc: null,
        provenance: "p",
        observedByThisClient: false,
        caveat: "c",
      },
      outcomes: [out],
      maxPagesBound: 50,
      timeoutMs: 30_000,
    });
    const serialized = JSON.stringify(receipt);
    expect(serialized).not.toMatch(/contrat-prive/);
    expect(serialized).not.toMatch(/documentsDetail/);
    expect(serialized).not.toMatch(/job_1/);
    expect(auditReceiptRedaction(JSON.parse(serialized))).toEqual([]);

    // Et si quelqu'un tentait de l'y greffer, le garde-fou refuserait.
    const tampered = JSON.parse(serialized);
    tampered.entries[0].documentsDetail = out.documentsDetail;
    const violations = auditReceiptRedaction(tampered);
    expect(violations.length).toBeGreaterThan(0);
    expect(violations.map((v) => v.reason).join(" | ")).toMatch(
      /hors allowlist : documentsDetail|clé interdite : originalName/,
    );
  });

  it("la projection écarte les entrées non tabulaires et les champs absents", () => {
    expect(projectDocumentDetail(null)).toBeNull();
    expect(projectDocumentDetail("x")).toBeNull();
    expect(projectDocumentDetail([])).toBeNull();
    expect(projectDocumentDetail({ jobId: "j" })).toEqual({ jobId: "j" });
    // Les champs structurels ne contiennent AUCUN titre.
    expect(DOCUMENT_DETAIL_FIELDS).toEqual(["jobId", "status", "createdAt", "failureCode"]);
    expect(DOCUMENT_TITLE_FIELDS).toEqual(["originalName"]);
    expect(DOCUMENT_DETAIL_FIELDS).not.toContain("originalName");
    // Et la projection par défaut écarte le titre même s'il est présent.
    expect(projectDocumentDetail({ jobId: "j", originalName: "x.docx" })).toEqual({ jobId: "j" });
    expect(projectDocumentDetail({ jobId: "j", originalName: "x.docx" }, true)).toEqual({
      jobId: "j",
      originalName: "x.docx",
    });
  });
});

/* ------------------------------------------------------------------------- */

describe("provenance de `notes` — la seule porte par laquelle de la prose pourrait entrer", () => {
  /**
   * `notes` et `value` sont des clés GÉNÉRIQUES autorisées par le garde-fou. Aujourd'hui
   * leurs chaînes viennent de tables fixes et de littéraux, et aucune n'interpole une
   * valeur de réponse — vérifié ligne à ligne en revue. Mais rien ne l'IMPOSE : un futur
   * changement qui pousserait une chaîne de réponse dans `notes` passerait l'allowlist,
   * et sous 600 caractères il passerait aussi le contrôle de longueur.
   *
   * Ce contrôle ferme la porte. Chaque champ de chaque réponse porte une SENTINELLE
   * distinctive ; aucune ne doit ressortir, ni dans les notes, ni dans le reçu.
   */
  const S = "ZZSENTINELLE";

  const reponses: readonly [string, unknown][] = [
    [
      "textos.get_opportunities@1",
      {
        scope: `${S}_scope`,
        persistedBriefs: [{ id: `${S}_brief`, titre: `${S}_titre` }],
        runOpportunities: { status: `${S}_status`, detail: `${S}_detail` },
        originSubjects: [{ id: `${S}_sujet`, label: `${S}_label` }],
      },
    ],
    [
      "textos.list_competitor_candidates@1",
      {
        items: [{ id: `${S}_concurrent`, extrait: `${S}_extrait`, ancre: `${S}_ancre` }],
        next: null,
      },
    ],
    [
      "textos.list_accepted_briefs@1",
      { briefs: [{ id: `${S}_b`, titre: `${S}_titre_brief`, corps: `${S}_corps` }] },
    ],
    [
      "textos.list_documents@1",
      [
        {
          jobId: `${S}_job`,
          originalName: `${S}_nom_fichier`,
          status: `${S}_etat`,
          createdAt: `${S}_date`,
          failureCode: `${S}_code`,
          provenance: `${S}_provenance`,
          texte: `${S}_texte_extrait`,
        },
      ],
    ],
    [
      "textos.list_github_connections@1",
      {
        connections: [{ id: `${S}_conn`, repo: `${S}_depot`, owner: `${S}_proprietaire` }],
        nextCursor: null,
        providerVerification: `${S}_verification`,
      },
    ],
  ];

  it("aucune sentinelle ne ressort dans les notes d'aucune des cinq lectures", async () => {
    for (const [capabilityId, result] of reponses) {
      const { fetchImpl } = stubFetch([() => jsonResponse(resultEnvelope(capabilityId, result))]);
      const out = await readCapability(capabilityId, opts(fetchImpl));
      expect(out.notes.join(" "), `notes de ${capabilityId}`).not.toMatch(S);
      for (const page of out.pages) {
        expect(page.notes.join(" "), `notes de page de ${capabilityId}`).not.toMatch(S);
      }
      // Ni dans le reste de ce que la lecture expose au reçu.
      expect(out.limits).not.toMatch(S);
      expect(out.permittedDiagnosis).not.toMatch(S);
      expect(out.partialReason ?? "").not.toMatch(S);
      expect(out.pages.map((p) => p.cursorState).join(" ")).not.toMatch(S);
    }
  });

  it("aucune sentinelle ne ressort d'un refus, dont le `title` libre du problème", async () => {
    const { fetchImpl } = stubFetch([
      () =>
        problemResponse(
          {
            type: "urn:textos:problem:not_found",
            title: `${S}_message_arbitraire`,
            detail: `${S}_detail_arbitraire`,
            status: 404,
            code: "not_found",
            traceId: "trace_sentinelle",
          },
          404,
        ),
    ]);
    const out = await readCapability("textos.list_documents@1", opts(fetchImpl));
    expect(out.notes.join(" ")).not.toMatch(S);
    // `title` et `detail` sont des messages libres : le client ne les conserve PAS.
    const problem = out.pages[0].problem;
    expect(JSON.stringify(out.pages.map((p) => p.problem))).not.toMatch(S);
    expect(problem).not.toHaveProperty("title");
    expect(problem).not.toHaveProperty("detail");
    // Ce qui est structuré, en revanche, est bien conservé.
    expect(problem?.code).toBe("not_found");
    expect(problem?.type).toBe("urn:textos:problem:not_found");
    expect(problem?.traceId).toBe("trace_sentinelle");
  });

  it("aucune sentinelle ne ressort dans un curseur invalide signalé", async () => {
    // Le message de curseur invalide décrit la FORME, jamais la valeur.
    const { fetchImpl } = stubFetch([
      () =>
        jsonResponse(
          resultEnvelope("textos.list_competitor_candidates@1", {
            items: [],
            next: `${S}_curseur_bidon`,
          }),
        ),
    ]);
    const out = await readCapability("textos.list_competitor_candidates@1", opts(fetchImpl));
    expect(out.completeness).toBe("partial");
    expect(out.notes.join(" ")).toMatch(/curseur invalide/);
    expect(out.notes.join(" ")).not.toMatch(S);
    expect(out.partialReason ?? "").not.toMatch(S);
  });

  it("le reçu complet des cinq lectures ne porte aucune sentinelle", async () => {
    const outcomes = [];
    for (const [capabilityId, result] of reponses) {
      const { fetchImpl } = stubFetch([() => jsonResponse(resultEnvelope(capabilityId, result))]);
      outcomes.push(await readCapability(capabilityId, opts(fetchImpl)));
    }
    const receipt = buildReceipt({
      host: HOST,
      workspaceId: WORKSPACE,
      environment: { value: "e", provenance: "p", automaticallyVerified: false },
      executor: { value: "e", provenance: "p", automaticallyVerified: false },
      runtimeReference: {
        deploymentId: "dpl_SYNTH",
        sha: "0".repeat(40),
        ref: null,
        observedAtUtc: null,
        provenance: "p",
        observedByThisClient: false,
        caveat: "c",
      },
      outcomes,
      maxPagesBound: 50,
      timeoutMs: 30_000,
    });
    expect(JSON.stringify(receipt)).not.toMatch(S);
    expect(renderReceiptText(receipt)).not.toMatch(S);
    expect(auditReceiptRedaction(JSON.parse(JSON.stringify(receipt)))).toEqual([]);
  });

  it("toutes les chaînes du reçu tiennent sous la borne, prose comprise", async () => {
    // Il n'y a AUCUNE exemption de prose : le contrôle le vérifie plutôt que de le croire.
    const { fetchImpl } = stubFetch([
      () => jsonResponse(resultEnvelope("textos.list_documents@1", [])),
    ]);
    const out = await readCapability("textos.list_documents@1", opts(fetchImpl));
    const receipt = buildReceipt({
      host: HOST,
      workspaceId: WORKSPACE,
      environment: { value: "e", provenance: "p", automaticallyVerified: false },
      executor: { value: "e", provenance: "p", automaticallyVerified: false },
      runtimeReference: {
        deploymentId: "dpl_SYNTH",
        sha: "0".repeat(40),
        ref: null,
        observedAtUtc: null,
        provenance: "p",
        observedByThisClient: false,
        caveat: "c",
      },
      outcomes: [out],
      maxPagesBound: 50,
      timeoutMs: 30_000,
    });
    const longues: string[] = [];
    const walk = (n: unknown): void => {
      if (typeof n === "string") {
        if (n.length > 600) longues.push(`${n.length} car. : ${n.slice(0, 60)}…`);
      } else if (Array.isArray(n)) n.forEach(walk);
      else if (n && typeof n === "object") Object.values(n).forEach(walk);
    };
    walk(JSON.parse(JSON.stringify(receipt)));
    expect(longues).toEqual([]);
  });
});

/* ------------------------------------------------------------------------- */

describe("cloisonnement : aucun appel privé depuis une surface publique", () => {
  function walk(dir: string, acc: string[] = []): string[] {
    for (const entry of readdirSync(dir)) {
      if (entry === "node_modules" || entry.startsWith(".")) continue;
      const full = join(dir, entry);
      if (statSync(full).isDirectory()) walk(full, acc);
      else if (/\.(ts|tsx|mjs|js|jsx)$/.test(entry)) acc.push(full);
    }
    return acc;
  }

  /**
   * Les SEULS emplacements où `textos-api` a le droit d'apparaître dans du code.
   * Tout le reste du dépôt est interdit — y compris un répertoire qui n'existe pas
   * encore.
   */
  const EMPLACEMENTS_AUTORISES = ["scripts/textos-api/", "tests/textos-api-"];

  it("AUCUN fichier de code du dépôt, hors les deux emplacements autorisés, ne mentionne textos-api", () => {
    // Ce contrôle BORNE l'ensemble au lieu d'énumérer des répertoires.
    //
    // Sa version précédente parcourait app/, components/ et lib/ — trois répertoires
    // sur les onze du dépôt. Elle ne couvrait donc ni content/, ni contracts/, ni
    // public/, ni product-manifest/, ni legal/, ni content-bundles/ — et son propre nom
    // annonçait « ni content/ » alors que sa boucle ne l'incluait pas. Un libellé qui
    // affirme plus que son code : la faute corrigée trois fois ailleurs dans ce lot.
    //
    // Surtout, elle ne protégeait que du passé : une surface publique ajoutée demain
    // dans un répertoire non énuméré aurait pu importer ce client sans faire rougir
    // quoi que ce soit. Un contrôle qui énumère les cas connus protège du passé ; un
    // contrôle qui borne un ensemble protège de l'inconnu.
    const offenders: string[] = [];
    for (const file of walk(".")) {
      const normalise = file.replace(/^\.\//, "");
      if (EMPLACEMENTS_AUTORISES.some((prefix) => normalise.startsWith(prefix))) continue;
      if (/textos-api/.test(readFileSync(file, "utf8"))) offenders.push(normalise);
    }
    expect(offenders).toEqual([]);
  });

  it("et ce contrôle parcourt bien tout le dépôt, pas trois répertoires", () => {
    // Si le parcours se réduisait un jour, l'assertion ci-dessus deviendrait vide de
    // sens sans rougir. Ce contrôle mesure la COUVERTURE du parcours lui-même.
    const parcourus = walk(".").map((f) => f.replace(/^\.\//, ""));
    const racines = new Set(parcourus.map((f) => f.split("/")[0]));
    for (const attendu of ["app", "components", "lib", "scripts", "tests"]) {
      expect(racines, `le parcours doit atteindre ${attendu}/`).toContain(attendu);
    }
    // Et il doit voir beaucoup plus de fichiers que les trois répertoires d'origine.
    expect(parcourus.length).toBeGreaterThan(50);
  });

  /** Retire commentaires de ligne et de bloc : on inspecte le CODE, pas la prose. */
  function stripComments(src: string): string {
    return src.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|\s)\/\/.*$/gm, "$1");
  }

  it("le client ne cible pas /decisions et n'écrit aucune capacité", () => {
    const code = stripComments(
      walk("scripts/textos-api")
        .map((f) => readFileSync(f, "utf8"))
        .join("\n"),
    );
    // Les mentions de /decisions et d'Idempotency-Key n'existent que dans la prose
    // des commentaires, pour dire qu'on ne s'en sert pas. Le code n'en porte aucune.
    expect(code).not.toMatch(/\/decisions/);
    expect(code).not.toMatch(/Idempotency-Key/i);
    expect(code).not.toMatch(/trustGrantId/);
    // Aucune méthode HTTP d'écriture autre que le POST d'/invoke.
    expect(code).not.toMatch(/method:\s*["'](PUT|PATCH|DELETE)["']/i);
    const posts = code.match(/method:\s*["']POST["']/g) ?? [];
    expect(posts).toHaveLength(1);
    // L'URL d'invocation est la seule construite, et elle finit par /invoke.
    expect(invokeUrl(HOST, WORKSPACE)).toBe(
      `https://${HOST}/api/v1/workspaces/${WORKSPACE}/invoke`,
    );
  });
});

/**
 * CONTRÔLE DE SORTIE — aucun identifiant interne dans les fichiers suivis.
 *
 * Ce dépôt est PUBLIC. Une version antérieure du README y a laissé un identifiant
 * d'environnement, un identifiant d'espace et un nom d'hôte de certification.
 *
 * CE CONTRÔLE CHERCHE LA FORME, JAMAIS LA VALEUR. Un test qui vérifierait l'absence de
 * l'identifiant réel en le citant pour le chercher le réintroduirait dans le dépôt
 * public — le contrôle serait lui-même la fuite. Les motifs ci-dessous décrivent donc des
 * *formes* d'identifiant, et ce fichier ne contient aucune valeur réelle.
 *
 * Il borne l'ensemble des fichiers suivis par git au lieu d'énumérer ceux que je
 * soupçonne : un contrôle qui énumère les cas connus protège du passé.
 */
describe("contrôle de sortie : aucun identifiant interne dans les fichiers suivis", () => {
  /**
   * Une valeur de FORME manifestement synthétique est tolérée partout, et nulle part
   * ailleurs : un UUID dont tous les chiffres hexadécimaux sont identiques
   * (`00000000-0000-0000-0000-000000000000`) ne désigne rien et ne peut pas désigner
   * quoi que ce soit. Seize valeurs suffisent largement aux tests.
   *
   * POURQUOI LA FORME ET NON LE CHEMIN : une première version exemptait le *répertoire*
   * de tests. Un UUID réel déposé dans un fichier de test y aurait donc passé — toute
   * une surface non bornée, exactement le défaut que ce contrôle existe pour éviter
   * ailleurs. L'exemption est resserrée, pas supprimée.
   */
  const estSynthetique = (valeur: string): boolean => {
    const chiffres = valeur.replaceAll("-", "");
    return chiffres.length > 0 && [...chiffres].every((c) => c === chiffres[0]);
  };

  /** Chaque motif décrit une FORME. Aucun n'est une valeur réelle. */
  const FORMES_INTERDITES: ReadonlyArray<{
    readonly quoi: string;
    readonly motif: RegExp;
    readonly pourquoi: string;
    /** Tolère une valeur appariée sur sa FORME, jamais sur son emplacement. */
    readonly tolere?: (valeur: string) => boolean;
  }> = [
    {
      quoi: "identifiant d'environnement",
      motif: /\benv_[0-9A-Za-z]{20,}\b/,
      pourquoi: "désigne un environnement réel et ses secrets réseau",
    },
    {
      quoi: "identifiant de déploiement",
      motif: /\bdpl_[0-9A-Za-z]{20,}\b/,
      pourquoi: "désigne un déploiement réel",
    },
    {
      quoi: "hôte de déploiement de certification",
      motif: /\btextos-git-[0-9a-z-]*\.vercel\.app\b/,
      pourquoi: "nomme une surface interne servie",
    },
    {
      quoi: "UUID d'espace",
      motif: /\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/g,
      pourquoi: "désigne un espace de travail réel",
      tolere: estSynthetique,
    },
    // AJOUTÉ le 2026-12-03 après relecture de Marc. J'avais écrit « aucune valeur de
    // jeton n'est exposée, confirmé » — or ce contrôle ne cherchait QUE des identifiants
    // d'environnement, de déploiement, d'espace et d'hôte. Il n'a jamais cherché un
    // jeton. L'affirmation dépassait donc ce que la mesure établissait, et elle penchait
    // du côté rassurant. Ces deux formes la rendent mesurable.
    //
    // Elles décrivent des VALEURS, pas des mots : la documentation de ce dépôt nomme
    // `Bearer` et `Authorization` dans son tableau de triage, et doit continuer à le
    // faire. `Bearer realm="…"` ne doit pas déclencher ; `Bearer` suivi d'une longue
    // chaîne opaque, oui. C'est la leçon du matin où mon garde-fou a rejeté ma propre
    // prose : on resserre le motif, on ne censure pas le vocabulaire.
    {
      quoi: "jeton d'API préfixé, de longueur réelle",
      motif: /\b(?:sk|pk|ghp|gho|ghs|github_pat)_[A-Za-z0-9_-]{16,}/g,
      pourquoi: "forme d'une clé d'API ou d'un jeton GitHub porteur",
    },
    {
      quoi: "valeur opaque derrière le mot Bearer",
      motif: /\bBearer\s+[A-Za-z0-9._~+/=-]{24,}/g,
      pourquoi: "forme d'un jeton porteur en clair — `Bearer realm=\"…\"` ne compte pas",
    },
    // AJOUTÉ le 2026-12-03 : le format NATIF des clés machine, gabarit fourni par F1
    // depuis le code produit, aucune valeur. C'était la troisième forme manquante, et
    // celle qui compte le plus ici — mes deux premières sont génériques.
    //
    // POURQUOI LES TROIS PARTIES ET LEURS LONGUEURS, et pas le seul préfixe : un motif
    // sur `txos_v1` seul se déclencherait sur toute documentation qui nomme le format,
    // y compris ce commentaire. Trois parties aux longueurs minimales ne se satisfont
    // pas par accident, ce qui rend le motif utilisable dans un dépôt qui parle de ses
    // propres jetons. Une garde trop large est une garde morte.
    {
      quoi: "clé machine au format natif",
      motif: /\btxos_v1\.[A-Za-z0-9_-]{12,}\.[A-Za-z0-9_-]{32,}/g,
      pourquoi: "forme complète d'une clé machine : préfixe, keyPrefix, secret",
    },
  ];

  const racine = process.cwd();
  const suivis = execFileSync("git", ["ls-files", "-z"], {
    cwd: racine,
    encoding: "utf-8",
    maxBuffer: 64 * 1024 * 1024,
  })
    .split("\0")
    .filter((chemin) => chemin.length > 0);

  /**
   * La forme native est éprouvée sur une valeur ASSEMBLÉE À L'EXÉCUTION, jamais écrite
   * en entier dans ce fichier : une valeur complète ici ferait échouer le contrôle de
   * sortie sur son propre test. C'est la même règle que « ne recrée pas la fuite dans
   * une fixture », appliquée à une valeur qui ne fuit rien mais casserait l'instrument.
   */
  it("la forme native se déclenche sur une valeur complète et sur rien d'autre", () => {
    const forme = FORMES_INTERDITES.find((f) => f.quoi === "clé machine au format natif");
    expect(forme, "la forme native doit être déclarée").toBeDefined();
    const motif = new RegExp(forme!.motif.source);

    const complete = ["txos_v1", "A".repeat(12), "B".repeat(43)].join(".");
    expect(motif.test(complete), "doit se déclencher sur la forme complète").toBe(true);

    // Ce qui NE doit pas se déclencher : la documentation qui nomme le format.
    for (const innocent of [
      "txos_v1",
      "le format natif est txos_v1.<keyPrefix>.<secret>",
      ["txos_v1", "A".repeat(12)].join("."), // deux parties seulement
      ["txos_v1", "A".repeat(11), "B".repeat(43)].join("."), // keyPrefix trop court
      ["txos_v1", "A".repeat(12), "B".repeat(31)].join("."), // secret trop court
    ]) {
      expect(motif.test(innocent), `ne doit pas se déclencher sur : ${innocent.slice(0, 40)}`).toBe(
        false,
      );
    }
  });

  it("borne tous les fichiers suivis, et il y en a", () => {
    expect(suivis.length).toBeGreaterThan(20);
  });

  it.each(FORMES_INTERDITES)("aucune occurrence : $quoi", ({ motif, pourquoi, tolere }) => {
    const global = new RegExp(motif.source, motif.flags.includes("g") ? motif.flags : `${motif.flags}g`);
    const coupables: string[] = [];
    for (const chemin of suivis) {
      let contenu: string;
      try {
        contenu = readFileSync(join(racine, chemin), "utf-8");
      } catch {
        continue; // fichier binaire ou supprimé de l'index de travail
      }
      const apparies = [...contenu.matchAll(global)].map((m) => m[0]);
      const retenus = tolere ? apparies.filter((v) => !tolere(v)) : apparies;
      if (retenus.length > 0) coupables.push(chemin);
    }
    expect(coupables, `forme interdite (${pourquoi}) dans : ${coupables.join(" ")}`).toEqual(
      [],
    );
  });
});

/**
 * PRÉCONDITION DE TRANSPORT.
 *
 * Mesuré le 2026-12-03 : le `fetch` global de Node ne passe pas par un proxy déclaré
 * dans l'environnement sans `NODE_USE_ENV_PROXY=1`, lu au démarrage du processus. Les
 * cinq lectures ont donc rendu `401` alors qu'un `curl` vers la même route, sur le même
 * hôte, à la même seconde, était authentifié. Le jeton était valide : c'est le transport
 * qui sortait du chemin où l'identification est ajoutée.
 *
 * Un `401` obtenu hors du proxy ne mesure pas l'authentification — il ne mesure rien.
 * Le client refuse donc d'écrire un reçu dans cette condition.
 */
describe("précondition de transport", () => {
  it("laisse passer quand aucun proxy n'est déclaré : il n'y a rien à contourner", () => {
    expect(transportPreconditionFailure({})).toBeNull();
  });

  it("laisse passer quand le proxy est déclaré ET emprunté", () => {
    expect(
      transportPreconditionFailure({ HTTPS_PROXY: "http://p:1", NODE_USE_ENV_PROXY: "1" }),
    ).toBeNull();
  });

  it.each([
    ["HTTPS_PROXY", { HTTPS_PROXY: "http://p:1" }],
    ["https_proxy", { https_proxy: "http://p:1" }],
  ])("REFUSE quand %s est déclaré sans NODE_USE_ENV_PROXY", (_nom, env) => {
    const echec = transportPreconditionFailure(env);
    expect(echec).not.toBeNull();
    // Le message doit nommer la cause ET dire qu'aucun reçu n'est écrit : un reçu
    // portant des refus dont la cause n'est pas nommée serait faux défavorablement.
    expect(echec).toContain("NODE_USE_ENV_PROXY");
    expect(echec).toContain("AUCUN REÇU N'EST ÉCRIT");
  });

  it("REFUSE sur une valeur autre que \"1\", sans tenter de l'interpréter", () => {
    expect(
      transportPreconditionFailure({ HTTPS_PROXY: "http://p:1", NODE_USE_ENV_PROXY: "true" }),
    ).not.toBeNull();
  });

  it("le script npm pose la variable avant le démarrage du processus", () => {
    const pkg = JSON.parse(readFileSync(join(process.cwd(), "package.json"), "utf-8")) as {
      scripts: Record<string, string>;
    };
    // Posée depuis le code, après démarrage, elle ne prend pas — vérifié par la mesure.
    expect(pkg.scripts["textos:read-five"]).toContain("NODE_USE_ENV_PROXY=1");
  });
});

/**
 * UN MODULE EXÉCUTABLE À L'IMPORT N'EST PAS IMPORTABLE.
 *
 * `read-five.ts` lançait `main()` au chargement. Importer un seul de ses exports depuis
 * un test suffisait donc à lancer les cinq lectures et à appeler `process.exit(2)` ;
 * les erreurs non gérées qui en résultaient ont fait tomber la porte de livraison du
 * dépôt ET des tests d'interface sans aucun rapport. Les dégâts d'un effet de bord ne
 * restent pas chez lui.
 *
 * Ce contrôle vérifie la PROPRIÉTÉ — importer ne fait rien — et non la présence d'une
 * garde dans le source : une garde peut être présente et fausse.
 */
describe("read-five : importable sans effet de bord", () => {
  it("l'import se termine SEUL, sans rien écrire, sans rien émettre", () => {
    // Le processus enfant tourne dans un répertoire VIDE : tout reçu que l'outil
    // écrirait y atterrirait, et l'absence de fichier est la trace la plus difficile
    // à produire par accident et la plus facile à constater.
    const bac = mkdtempSync(join(tmpdir(), "read-five-import-"));
    const module = pathToFileURL(
      join(process.cwd(), "scripts/textos-api/read-five.ts"),
    ).href;

    const res = spawnSync(
      join(process.cwd(), "node_modules/.bin/tsx"),
      ["-e", `import(${JSON.stringify(module)});`],
      {
        cwd: bac,
        encoding: "utf-8",
        timeout: 120_000,
        env: {
          ...process.env,
          // RÉSEAU INTERDIT : un appel parti se signale au lieu de réussir en silence.
          HTTPS_PROXY: "http://127.0.0.1:1",
          https_proxy: "http://127.0.0.1:1",
          NODE_USE_ENV_PROXY: "1",
        },
      },
    );

    // AUCUN `process.exit` forcé ici. Laisser l'enfant finir seul EST la moitié de la
    // démonstration : un `main()` lancé l'aurait fait attendre le délai, ou sortir en 2.
    // La version précédente de ce contrôle forçait `exit(0)` dès la fin de l'import et
    // ne lisait que la sortie standard — elle pré-emptait donc exactement ce qu'elle
    // prétendait interdire, et un effet asynchrone déjà parti lui échappait. Un
    // instrument qui ne peut pas voir ce qu'il interdit n'est pas une mesure.
    expect(res.error).toBeUndefined();
    expect(res.signal, "tué par le délai : quelque chose attendait").toBeNull();
    expect(res.status, "sortie non nulle : quelque chose s'est exécuté").toBe(0);

    // LES DEUX sorties, pas seulement la standard.
    const traces = `${res.stdout ?? ""}${res.stderr ?? ""}`;
    for (const marque of ["erreur interne", "SYNTHÈSE", "transport :", "RÉSERVES"]) {
      expect(traces, `trace d'exécution : ${marque}`).not.toContain(marque);
    }

    expect(readdirSync(bac), "un reçu a été écrit").toEqual([]);
  }, 130_000);
});

/**
 * DESTINATION D'UN EXPORT DE DÉTAIL.
 *
 * Trouvé en revue : l'export s'écrivait APRÈS le garde-fou de rédaction, sur un chemin
 * quelconque, et avec les titres il porte `originalName`. Ce dépôt est public, et
 * UN TITRE DE DOCUMENT N'A AUCUNE FORME : le contrôle de sortie, qui cherche `env_`,
 * `dpl_`, un UUID ou un hôte, ne le rattraperait jamais.
 *
 * La contrainte est MESURÉE auprès de git, pas déduite du chemin — un répertoire nommé
 * `.artifacts` n'est pas forcément ignoré, et un chemin d'apparence anodine peut l'être.
 */
describe("destination d'un export de détail", () => {
  /**
   * Trois faiblesses relevées par Marc sur la version précédente, toutes corrigées ici
   * et chacune avec son cas. Aucune fuite n'avait été observée ; c'est la garde qui
   * était fausse, pas le dépôt qui était percé.
   *
   * 1. La racine était cherchée depuis le répertoire de LANCEMENT. Une destination dans
   *    un AUTRE dépôt tombait donc hors de ma racine et passait pour « hors de tout
   *    dépôt » : la garde protégeait mon dépôt et laissait exposer celui du voisin.
   * 2. `check-ignore --no-index` déclarait ignoré un fichier DÉJÀ SUIVI listé dans
   *    `.gitignore`. Ignoré et non suivi ne sont pas la même chose, et c'est le suivi
   *    qui décide de ce qui part dans un commit.
   * 3. La garde intervenait APRÈS les lectures : les réponses métier étaient déjà en
   *    mémoire quand la destination était jugée. Un refus qui arrive après coup n'est
   *    pas une garde, c'est un regret.
   *
   * Données synthétiques seulement : on n'éprouve pas une garde avec une réponse réelle.
   */
  const sondes = (opts: {
    racines?: Record<string, string>;
    ignores?: readonly string[];
    suivis?: readonly string[];
  }) => ({
    repoRootFor: (dir: string) => opts.racines?.[dir] ?? null,
    isIgnored: (abs: string) => (opts.ignores ?? []).includes(abs),
    isTracked: (abs: string) => (opts.suivis ?? []).includes(abs),
  });

  it("hors de tout dépôt : aucune contrainte, il n'y a rien à publier par accident", () => {
    expect(exportDestinationRefusal("/tmp/detail.json", sondes({}))).toBeNull();
  });

  it("dans un dépôt, ignorée et non suivie : autorisée", () => {
    const cible = "/depot/.artifacts/detail.json";
    expect(
      exportDestinationRefusal(
        cible,
        sondes({ racines: { "/depot/.artifacts": "/depot" }, ignores: [cible] }),
      ),
    ).toBeNull();
  });

  it("dans un dépôt et NON ignorée : refusée", () => {
    const cible = "/depot/detail.json";
    const refus = exportDestinationRefusal(
      cible,
      sondes({ racines: { "/depot": "/depot" } }),
    );
    expect(refus).not.toBeNull();
    expect(refus).toContain("PAS ignorée");
    expect(refus).toContain("AUCUN FICHIER N'EST ÉCRIT");
  });

  it("FAIBLESSE 1 — une destination dans un AUTRE dépôt est refusée, pas ignorée", () => {
    // La racine est résolue depuis le répertoire de la destination, donc un dépôt
    // voisin est vu comme un dépôt. Avant, il passait pour « hors de tout dépôt ».
    const cible = "/autre-depot/detail.json";
    const refus = exportDestinationRefusal(
      cible,
      sondes({ racines: { "/autre-depot": "/autre-depot" } }),
    );
    expect(refus).not.toBeNull();
    expect(refus, "le refus doit nommer le dépôt voisin").toContain("/autre-depot");
  });

  it("FAIBLESSE 2 — un fichier DÉJÀ SUIVI est refusé MÊME s'il est ignoré", () => {
    const cible = "/depot/.artifacts/deja-suivi.json";
    const refus = exportDestinationRefusal(
      cible,
      sondes({
        racines: { "/depot/.artifacts": "/depot" },
        ignores: [cible], // git le déclare ignoré…
        suivis: [cible], // …mais il est suivi, donc il partira dans un commit
      }),
    );
    expect(refus).not.toBeNull();
    expect(refus).toContain("DÉJÀ SUIVIE");
  });

  it("le suivi est jugé AVANT l'ignorance : le refus nomme la bonne raison", () => {
    const cible = "/depot/suivi-et-non-ignore.json";
    const refus = exportDestinationRefusal(
      cible,
      sondes({ racines: { "/depot": "/depot" }, suivis: [cible] }),
    );
    expect(refus).toContain("DÉJÀ SUIVIE");
    expect(refus).not.toContain("PAS ignorée");
  });

  it("FAIBLESSE 3 — la garde est appelée avant la première lecture", () => {
    // Le contrôle porte sur l'ORDRE dans le source : la garde doit précéder la boucle
    // de lectures. Un contrôle d'ordre vaut mieux qu'une relecture, parce qu'un
    // déplacement futur de ces lignes le fera échouer.
    const src = readFileSync(join(process.cwd(), "scripts/textos-api/read-five.ts"), "utf-8");
    const garde = src.indexOf("exportDestinationRefusal(exportTarget");
    const lecture = src.indexOf("outcomes.push(await readCapability(");
    expect(garde, "appel de la garde introuvable").toBeGreaterThan(0);
    expect(lecture, "boucle de lectures introuvable").toBeGreaterThan(0);
    expect(garde, "la garde doit précéder les lectures").toBeLessThan(lecture);
  });
});

/**
 * ÉVOLUTION DU PRODUIT ≠ DÉFAUT DE CONTRAT.
 *
 * Les deux partageaient `absent_unexpected`. La prose les distinguait, le champ machine
 * non — et `state` EST consommé pour construire les notes, donc un statut ajouté par le
 * produit était annoncé comme une « ABSENCE ANORMALE à signaler ».
 */
describe("statut de run inconnu : une limite de ce client, pas un défaut du produit", () => {
  const sectionDuRun = (run: unknown): SectionCount | undefined => {
    const check = resolveCapability("textos.get_opportunities@1").checkShape({
      scope: "s",
      persistedBriefs: [],
      runOpportunities: run,
      originSubjects: [],
    });
    expect(check.ok, "la forme doit être acceptée pour que les sections existent").toBe(true);
    if (!check.ok) return undefined;
    return check.sections?.find((sec) => sec.section.includes("run"));
  };

  it("un statut hors de l'union fermée n'est plus présenté comme une anomalie", () => {
    const run = sectionDuRun({ status: "un_statut_que_le_produit_ajoutera", gaps: [] });
    expect(run?.state).toBe("unknown_to_this_client");
    expect(run?.count, "la valeur inconnue n'est PAS reportée").toBeNull();
    expect(run?.why).not.toContain("défaut à signaler");
    // Et la valeur inconnue elle-même ne ressort nulle part.
    expect(run?.why).not.toContain("un_statut_que_le_produit_ajoutera");
  });

  it("un run `ready` sans tableau `gaps` reste un défaut de contrat", () => {
    const run = sectionDuRun({ status: "ready" });
    expect(run?.state).toBe("absent_unexpected");
    expect(run?.why).toContain("défaut à signaler");
  });

  it("les deux cas ne partagent plus le même `state`", () => {
    expect(sectionDuRun({ status: "inconnu", gaps: [] })?.state).not.toBe(
      sectionDuRun({ status: "ready" })?.state,
    );
  });
});
