import { describe, expect, test } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import { assessDelivery, assessRuntime, deliveryEnvironment, DELIVERY_PRODUCT_ENTRY_URL, type ModeReceipt } from "../scripts/delivery-certification";
import { revisionDepuisSha, revisionServie } from "../lib/config/version-opaque";

const source = { sha: "a".repeat(40), tree: "b".repeat(40) };
function receipt(mode: "editorial" | "production", conversion: "off" | "demo"): ModeReceipt {
  return { ...source, mode, conversion, workspace: `/isolated/${mode}-${conversion}`, fresh: true,
    environment: { vercelEnv: mode === "production" ? "production" : "preview", preview: mode === "editorial" },
    steps: ["install", mode === "production" ? "verify:production" : "verify:a3r", "source-integrity"].map(name => ({ name, exit: 0 })) };
}
const all = () => [receipt("editorial", "off"), receipt("production", "off"), receipt("editorial", "demo"), receipt("production", "demo")];

describe("delivery is cumulative, source-pinned and isolated", () => {
  test("DECISIVE: all-green editorial certifications alone are REFUSED", () => {
    const editorial = [receipt("editorial", "off"), receipt("editorial", "demo")];
    expect(editorial.every(r => r.steps.every(s => s.exit === 0))).toBe(true);
    const result = assessDelivery(source, ["off", "demo"], editorial);
    expect(result.result).toBe("fail");
    expect(result.failures).toContain("missing_or_duplicate:production:off");
    expect(result.failures).toContain("missing_or_duplicate:production:demo");
  });
  test("both modes, both conversions, same source and distinct fresh builds pass", () => {
    expect(assessDelivery(source, ["off", "demo"], all()).result).toBe("pass");
  });
  test("a failed Production step cannot be compensated by editorial success", () => {
    const runs = all(); runs[1].steps[1].exit = 1;
    expect(assessDelivery(source, ["off", "demo"], runs).result).toBe("fail");
  });
  test.each(["sha", "tree"] as const)("a different %s is refused", key => {
    const runs = all(); runs[1][key] = "c".repeat(40);
    expect(assessDelivery(source, ["off", "demo"], runs).result).toBe("fail");
  });
  test("reused workspace is refused", () => {
    const runs = all(); runs[1].workspace = runs[0].workspace;
    expect(assessDelivery(source, ["off", "demo"], runs).result).toBe("fail");
  });
  test("stale output is refused", () => {
    const runs = all(); runs[1].fresh = false;
    expect(assessDelivery(source, ["off", "demo"], runs).result).toBe("fail");
  });
  test("preview posing as Production is refused", () => {
    const runs = all(); runs[1].environment = runs[0].environment;
    expect(assessDelivery(source, ["off", "demo"], runs).result).toBe("fail");
  });
  test("duplicate or missing profiles are refused", () => {
    expect(assessDelivery(source, ["off", "demo"], all().slice(1)).result).toBe("fail");
    expect(assessDelivery(source, ["off", "demo"], [...all(), receipt("production", "off")]).result).toBe("fail");
  });
  test("missing source integrity proof is refused", () => {
    const runs = all(); runs[1].steps.pop();
    expect(assessDelivery(source, ["off", "demo"], runs).result).toBe("fail");
  });
  test("no profiles cannot yield vacuous PASS", () => {
    expect(assessDelivery(source, [], []).result).toBe("fail");
  });
  test("Production deletes an inherited preview authorisation", () => {
    const env: NodeJS.ProcessEnv = { NODE_ENV: "test", VERCEL_ENV: "preview", CONTENT_PREVIEW_MODE: "true" };
    const actual = deliveryEnvironment(env, "production", "off");
    expect(actual.VERCEL_ENV).toBe("production");
    expect(actual.NODE_ENV).toBe("production");
    expect(actual).not.toHaveProperty("CONTENT_PREVIEW_MODE");
    expect(env.CONTENT_PREVIEW_MODE).toBe("true");
  });
});

// RUNTIME OF THE RECEIPT.
//
// These guards exist because the receipt recorded `node` and compared it to nothing: it could say
// PASS without saying "on a runtime other than production's". Both branches are exercised, because
// a guard whose false branch has never been seen is a guard that has not been measured.
describe("the receipt states the runtime it was produced on", () => {
  test("a matching major is no divergence", () => {
    expect(assessRuntime("24\n", "v24.22.3")).toEqual({ nodeExpected: "24", nodeMatch: true });
  });

  test("DECISIVE: a differing major is recorded as a divergence, and the expectation is carried", () => {
    // The failing half. Without it, a guard stuck on `true` would look identical from the outside.
    expect(assessRuntime("24\n", "v22.23.5")).toEqual({ nodeExpected: "24", nodeMatch: false });
  });

  test("no reference is not a divergence: absence claims nothing", () => {
    // An absent or empty .nvmrc must not manufacture a gap against a version nobody declared.
    expect(assessRuntime(null, "v22.23.5")).toEqual({ nodeExpected: null, nodeMatch: true });
    expect(assessRuntime("  \n", "v22.23.5")).toEqual({ nodeExpected: null, nodeMatch: true });
  });

  test("the comparison is on the major alone, and a non-major reference declares a divergence", () => {
    expect(assessRuntime("24", "v24.0.0").nodeMatch).toBe(true);
    expect(assessRuntime("24", "v24.99.99").nodeMatch).toBe(true);
    // Pinned deliberately: `lts/*` names no major this comparison can satisfy, so it reads as a gap
    // rather than silently passing. Changing that is a decision, not a detail.
    expect(assessRuntime("lts/*", "v24.22.3")).toEqual({ nodeExpected: "lts/*", nodeMatch: false });
  });

  test("DECISIVE: every runtime this repo declares agrees with .nvmrc", () => {
    // Compares SETS, not the two jobs that exist today: a third job added later with another
    // version fails here instead of quietly certifying on a runtime production does not run.
    const expected = readFileSync(path.join(process.cwd(), ".nvmrc"), "utf8").trim();
    expect(expected).toMatch(/^\d+$/);

    const workflow = readFileSync(path.join(process.cwd(), ".github", "workflows", "ci.yml"), "utf8");
    const declared = [...workflow.matchAll(/^\s*node-version:\s*"?([^"\s]+)"?\s*$/gm)].map(m => m[1]);
    expect(declared.length).toBeGreaterThan(0);
    for (const value of declared) expect(value, `CI pins Node ${value} while .nvmrc says ${expected}`).toBe(expected);

    const engines = JSON.parse(readFileSync(path.join(process.cwd(), "package.json"), "utf8")).engines?.node;
    expect(engines, "package.json must declare engines.node").toBeTruthy();
    expect(engines).toBe(`>=${expected}`);
  });

  test("the gate cannot stop recording the runtime without failing here", () => {
    // Structural lock, in the spirit of tests/ci-contract.test.ts: a perfectly correct field that
    // the writer no longer spreads into the receipt protects nothing, and its removal is silent.
    const runner = readFileSync(path.join(process.cwd(), "scripts/verify-delivery.ts"), "utf8");
    expect(runner).toContain("assessRuntime(");
    expect(runner).toContain("...runtime");
    expect(runner).toContain('path.join(root, ".nvmrc")');
  });
});

test("l'entrée produit vient du mode contrôlé, jamais du terminal de l'opérateur", () => {
  for (const PRODUCT_ENTRY_URL of [undefined, "https://ailleurs.invalid/auth/start"]) {
    const base = { NODE_ENV: "test", PRODUCT_ENTRY_URL } as NodeJS.ProcessEnv;
    for (const mode of ["editorial", "production"] as const) {
      expect(deliveryEnvironment(base, mode, "sign_in").PRODUCT_ENTRY_URL).toBe(DELIVERY_PRODUCT_ENTRY_URL);
      expect(deliveryEnvironment(base, mode, "off").PRODUCT_ENTRY_URL).toBeUndefined();
    }
  }
});

test("la version affichée vient du SHA contrôlé : terminal vierge ou périmé, même résultat", () => {
  for (const VERCEL_GIT_COMMIT_SHA of [undefined, "c".repeat(40)]) {
    const env = deliveryEnvironment({ NODE_ENV: "test", VERCEL_GIT_COMMIT_SHA } as NodeJS.ProcessEnv, "production", "sign_in", source.sha);
    expect(revisionServie(env)).toBe(revisionDepuisSha(source.sha));
  }
  expect(readFileSync(path.join(process.cwd(), "scripts/verify-delivery.ts"), "utf-8")).toContain("deliveryEnvironment(process.env, mode, conversion, source.sha)");
});
