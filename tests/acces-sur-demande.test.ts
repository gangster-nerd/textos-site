// ACCÈS SUR DEMANDE — la connexion est servie, la création ne l'est pas. `NAV`, `CTA`, `ACQ10-02`.
import { afterEach, describe, expect, test, vi } from "vitest";

const contexte = async (mode: string) => {
  vi.resetModules();
  vi.stubEnv("CONVERSION_MODE", mode);
  vi.stubEnv("PRODUCT_ENTRY_URL", "https://produit.invalid/auth/start");
  return import("@/lib/conversion/product-entry-context");
};
afterEach(() => vi.unstubAllEnvs());

describe("mode sign_in", () => {
  test("se connecter existe, « essayer » n'existe pas", async () => {
    const c = await contexte("sign_in");
    const connexion = c.productSignInForHeader();
    expect(connexion.kind === "render" && connexion.href).toContain("intent=sign_in");
    expect(c.productEntryForHomepage()).toEqual({ kind: "none", reason: "entry_on_request" });
    expect(c.accessOnRequest()).toBe(true);
  });

  test("les trois offres à prix mènent à la connexion avec leur nom", async () => {
    const offres = (await contexte("sign_in")).offersForExistingAccounts();
    expect(offres.map((o) => o.id)).toEqual(["essentiel", "pro", "agence"]);
    for (const o of offres) expect(new URL(o.href).searchParams.get("offre")).toBe(o.id);
  });

  test("TÉMOIN — en off, rien n'est servi : l'état publié ne change pas sans réglage", async () => {
    const c = await contexte("off");
    expect(c.productSignInForHeader().kind).toBe("none");
    expect(c.offersForExistingAccounts()).toEqual([]);
    expect(c.accessOnRequest()).toBe(false);
  });
});

test("ACQ10-09 — le lien Insights suit les articles publiés", async () => {
  vi.resetModules();
  const { insightsMontrable, entreesVisibles } = await import("@/lib/content/insights-visibles");
  const { destinationsPubliques } = await import("@/lib/i18n/destinations-publiques");
  expect(destinationsPubliques("en").some((d) => d.href === "/insights")).toBe(entreesVisibles().length > 0);
  expect(insightsMontrable()).toBe(entreesVisibles().length > 0);
});
