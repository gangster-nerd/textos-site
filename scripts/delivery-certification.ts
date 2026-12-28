import { existsSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { load } from "cheerio";

export type DeliveryMode = "editorial" | "production";
export type Conversion = "off" | "sign_in" | "entry" | "demo";
export interface SourceIdentity { sha: string; tree: string }
export interface ModeReceipt extends SourceIdentity {
  mode: DeliveryMode;
  conversion: Conversion;
  workspace: string;
  fresh: boolean;
  environment: { vercelEnv: string; preview: boolean };
  steps: { name: string; exit: number }[];
}

export interface RuntimeAssessment { nodeExpected: string | null; nodeMatch: boolean }

/**
 * RECEIPT RUNTIME — ported, not reinvented.
 *
 * Source: textos-v0:scripts/ops/local-ci.sh lines 74-82, trunk cert/textos-v1-e2e-20261023 @
 * b4508864, read 2026-12-03. Same semantics: `.nvmrc` is the reference, the comparison is on the
 * MAJOR alone, and an absent reference yields no divergence. Ported here as a pure function
 * because this repo's receipt is written in TypeScript by verify-delivery.ts, where textos-v0's is
 * written by the shell: the mechanism transposes, its location does not.
 *
 * WHY THIS FIELD EXISTS. The receipt already recorded `node` without ever comparing it to
 * anything, so a receipt could say "PASS" without saying "on a runtime other than production's".
 * Measured 2026-12-03: the site's Vercel project runs 24.x, a lane container's non-interactive
 * shell takes Node 22, and CI pinned 22 explicitly — the divergence was unannounced because there
 * was no reference to compare against.
 *
 * WHY IT IS NOT BLOCKING. A lane cannot change its container's Node from the repo. Failing here
 * would stop all measurement on a condition no lane can fix, and measuring while knowing the
 * condition beats not measuring. The divergence is made visible and recorded, never turned into an
 * outage. CI is the one runtime the repo DOES control, which is why it is aligned rather than left
 * to declare a permanent gap.
 *
 * Comparing the MAJOR alone is deliberate: `.nvmrc` at `24` and Vercel at `24.x` name a version
 * line, not a patch. A reference this repo does not express as a bare major (`lts/*`) matches no
 * major and therefore declares a divergence — textos-v0 behaves the same way, and a test pins it so
 * it stays a choice rather than becoming a surprise.
 */
export function assessRuntime(nvmrc: string | null, version: string): RuntimeAssessment {
  const nodeExpected = nvmrc === null ? null : nvmrc.replace(/\s/g, "") || null;
  const major = version.replace(/^v/, "").split(".")[0];
  return { nodeExpected, nodeMatch: nodeExpected === null || major === nodeExpected };
}

/** L'entrée produit de la vitrine en production. À changer ici, avec le réglage de l'hébergeur, quand elle change. */
export const DELIVERY_PRODUCT_ENTRY_URL = "https://textos-cert.vercel.app/auth/start";

export function deliveryEnvironment(base: NodeJS.ProcessEnv, mode: DeliveryMode, conversion: Conversion, sha?: string): NodeJS.ProcessEnv {
  const env: NodeJS.ProcessEnv = { ...base, ...(mode === "production" ? { NODE_ENV: "production" as const } : {}),
    CONVERSION_MODE: conversion, NEXT_TELEMETRY_DISABLED: "1" };
  delete env.CONTENT_PREVIEW_MODE;
  env.VERCEL_ENV = mode === "production" ? "production" : "preview";
  if (mode === "editorial") env.CONTENT_PREVIEW_MODE = "true";
  // Le verdict ne dépend pas du terminal : fermé, aucune entrée ; ouvert, l'entrée réellement publiée.
  if (conversion === "off") delete env.PRODUCT_ENTRY_URL;
  else env.PRODUCT_ENTRY_URL = DELIVERY_PRODUCT_ENTRY_URL;
  // La version affichée est celle du SHA contrôlé, pas celle qu'un terminal aurait gardée.
  if (sha !== undefined) env.VERCEL_GIT_COMMIT_SHA = sha;
  return env;
}

/** A green editorial run alone can never certify delivery. */
export function assessDelivery(source: SourceIdentity, conversions: readonly Conversion[], receipts: readonly ModeReceipt[]) {
  const failures: string[] = [];
  if (!/^[a-f0-9]{40}$/.test(source.sha) || !/^[a-f0-9]{40}$/.test(source.tree)) failures.push("invalid_source");
  const required = conversions.flatMap(c => ["editorial", "production"].map(m => `${m}:${c}`));
  if (!required.length || new Set(required).size !== required.length || conversions.some(c => c !== "off" && c !== "sign_in" && c !== "entry" && c !== "demo")) failures.push("invalid_profiles");
  if (receipts.length !== required.length) failures.push("missing_or_extra_profile");
  const workspaces = new Set<string>();
  for (const key of required) {
    const matches = receipts.filter(r => `${r.mode}:${r.conversion}` === key);
    if (matches.length !== 1) { failures.push(`missing_or_duplicate:${key}`); continue; }
    const r = matches[0];
    if (r.sha !== source.sha || r.tree !== source.tree) failures.push(`source_mismatch:${key}`);
    if (!r.fresh || !r.workspace || workspaces.has(path.resolve(r.workspace))) failures.push(`not_isolated:${key}`);
    workspaces.add(path.resolve(r.workspace));
    const production = r.mode === "production";
    if (r.environment.vercelEnv !== (production ? "production" : "preview") || r.environment.preview !== !production)
      failures.push(`wrong_environment:${key}`);
    const expected = ["install", production ? "verify:production" : "verify:a3r", "source-integrity"];
    if (r.steps.length !== expected.length || r.steps.some((s, i) => s.name !== expected[i] || s.exit !== 0))
      failures.push(`failed_steps:${key}`);
  }
  return { result: failures.length ? "fail" as const : "pass" as const, failures, required };
}

export interface ProductionInsight { documentId: string; slug: string; status: string; title: string }

/** Inspect the exported bytes, independently of the route's visibility decisions. */
export function verifyProductionExport(root: string, entries: readonly ProductionInsight[]) {
  const out = path.join(root, "out");
  const index = load(readFileSync(path.join(out, "insights.html"), "utf8"));
  const published = entries.filter(e => e.status === "published");
  const privateEntries = entries.filter(e => e.status !== "published");
  const reject = (reason: string): never => { throw new Error(`production_export: ${reason}`); };
  const articleLinks = index('main a[href^="/insights/"]').toArray().map(e => index(e).attr("href"));
  if (!published.length) {
    const empty = index('[data-empty-state="insights"]');
    if (empty.length !== 1 || !empty.text().includes("No articles are currently published")) reject("missing_empty_state");
    if (articleLinks.length || index("main .lede").text().includes("Every article")) reject("empty_surface_promises_articles");
  } else if (index('[data-empty-state="insights"]').length) reject("false_empty_state");
  for (const e of published) {
    if (!articleLinks.includes(`/insights/${e.slug}`) || !existsSync(path.join(out, "insights", `${e.slug}.html`)))
      reject(`missing_published:${e.slug}`);
  }
  const inspect = (dir: string) => {
    for (const f of readdirSync(dir, { withFileTypes: true })) {
      const file = path.join(dir, f.name);
      if (f.isDirectory()) { inspect(file); continue; }
      if (!/\.(html|rsc|txt|xml)$/.test(f.name)) continue;
      const bytes = readFileSync(file, "utf8");
      for (const e of privateEntries) {
        // Titles are not identities: a separately published reference fixture can
        // share one with a managed draft. IDs and private routes are forbidden
        // everywhere; draft titles must also stay off the Insights surfaces.
        const insightsSurface = path.relative(out, file) === "insights.html"
          || path.relative(out, file) === "insights.rsc"
          || path.relative(out, file) === "insights.txt"
          || path.relative(out, file).startsWith(`insights${path.sep}`);
        if (bytes.includes(`/insights/${e.slug}`) || bytes.includes(e.documentId)
          || (insightsSurface && bytes.includes(e.title))) reject(`private_insight_leaked:${e.slug}`);
      }
      if (bytes.includes('data-role="draft-badge"') || bytes.includes('data-role="topic-hub-draft-badge"')) reject("draft_badge_leaked");
    }
  };
  inspect(out);
  for (const e of privateEntries) {
    if (["html", "rsc", "txt"].some(ext => existsSync(path.join(out, "insights", `${e.slug}.${ext}`))))
      reject(`private_route_exported:${e.slug}`);
  }
  const manifest = JSON.parse(readFileSync(path.join(out, "content-attribution-manifest.json"), "utf8"));
  for (const e of privateEntries) if (JSON.stringify(manifest).includes(`/insights/${e.slug}`)) reject(`private_attribution:${e.slug}`);
  return { published: published.length, hidden: privateEntries.length, empty: published.length === 0 };
}
