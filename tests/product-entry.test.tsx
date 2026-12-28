import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, test } from "vitest";

import { ProductEntryCta } from "@/components/conversion/ProductEntryCta";
import { selfServeCtaGate } from "@/lib/commit-to-content/publishability";
import { FORBIDDEN_CONVERSION_PHRASES } from "@/lib/conversion/measurement-request-copy";
import { CONTENT_LOCALES } from "@/lib/i18n/locales";
import { decideProductEntry, parseProductEntryUrl, PRODUCT_ENTRY_COPY } from "@/lib/conversion/product-entry";
import { loadPinnedManifest } from "@/lib/product-manifest/manifest-schema";

const ELIGIBLE = { eligible: true };
const BASE = {
  mode: "live" as const,
  gate: ELIGIBLE,
  entryUrl: "https://app.example.test/auth/start",
  locale: "fr" as const,
  contentId: "textos-homepage",
  position: "final" as const,
};

describe("entrée self-serve — décision", () => {
  test("les trois conditions réunies : lien vers /auth/start?intent=measure avec l'attribution du site", () => {
    const decision = decideProductEntry(BASE);
    expect(decision.kind).toBe("render");
    const url = new URL((decision as { href: string }).href);
    expect(url.origin + url.pathname).toBe("https://app.example.test/auth/start");
    expect(Object.fromEntries(url.searchParams)).toEqual({
      intent: "measure",
      lang: "fr",
      source: "textos-site",
      contentId: "textos-homepage",
      ctaVariant: "product_entry",
      ctaVersion: "1",
      position: "final",
      contentRevision: "0",
    });
  });

  test("mode demo : rendu aussi (la bascule est l'URL configurée, par environnement)", () => {
    expect(decideProductEntry({ ...BASE, mode: "demo" }).kind).toBe("render");
  });

  test("chaque condition manquante suffit à ne rien rendre", () => {
    expect(decideProductEntry({ ...BASE, mode: "off" })).toEqual({ kind: "none", reason: "conversion_off" });
    expect(decideProductEntry({ ...BASE, gate: { eligible: false } })).toEqual({ kind: "none", reason: "self_serve_not_published" });
    expect(decideProductEntry({ ...BASE, entryUrl: undefined })).toEqual({ kind: "none", reason: "entry_url_missing" });
    expect(decideProductEntry({ ...BASE, entryUrl: "   " })).toEqual({ kind: "none", reason: "entry_url_missing" });
    expect(decideProductEntry({ ...BASE, entryUrl: "http://app.example.test/auth/start" })).toEqual({ kind: "none", reason: "entry_url_invalid" });
  });

  test("l'URL de passage respecte exactement le contrat", () => {
    expect(parseProductEntryUrl("https://app.example.test/auth/start")?.origin).toBe("https://app.example.test");
    for (const bad of [
      "https://app.example.test/auth/sign-in",
      "https://app.example.test/auth/start/",
      "https://app.example.test/auth/start?returnTo=/x",
      "https://app.example.test/auth/start#x",
      "https://user:pass@app.example.test/auth/start",
      "javascript:alert(1)",
      "/auth/start",
    ]) {
      expect(parseProductEntryUrl(bad), bad).toBeNull();
    }
  });
});

describe("entrée self-serve — copy et rendu", () => {
  test("la copy ne promet rien d'interdit", () => {
    const text = Object.values(PRODUCT_ENTRY_COPY).join(" ").toLowerCase();
    for (const phrase of FORBIDDEN_CONVERSION_PHRASES) expect(text).not.toContain(phrase);
    for (const fake of ["sign up", "start for free", "try it now", "coming soon", "open textos"]) expect(text).not.toContain(fake);
  });

  test("`none` ne rend rien ; `render` rend un seul lien, vers la décision", () => {
    expect(renderToStaticMarkup(<ProductEntryCta locale="fr" decision={{ kind: "none", reason: "entry_url_missing" }} />)).toBe("");
    const decision = decideProductEntry(BASE);
    const html = renderToStaticMarkup(<ProductEntryCta locale="fr" decision={decision} />);
    expect(html).toContain("data-product-entry");
    expect((html.match(/<a /g) ?? []).length).toBe(1);
    expect(html).toContain(`href="${(decision as { href: string }).href.replace(/&/g, "&amp;")}"`);
  });
});

describe("entrée self-serve — état réel du site", () => {
  // ─── CE CAS DISAIT L'INVERSE JUSQU'AU 21/12, ET LE CHANGEMENT EST LE PLUS LOURD DU CANDIDAT ───
  //
  // Il affirmait « la porte est fermée », et c'était vrai du manifeste d'août : les trois capacités
  // exigées y étaient ABSENTES. Le manifeste du 19/12 les porte, toutes trois
  // `public_marketable` sur `homepage|faq` :
  //
  //   self-serve-onboarding        ABSENTE  →  public_marketable · homepage|faq
  //   authenticated-product-entry  ABSENTE  →  public_marketable · homepage|faq
  //   ui-measurement-launch        ABSENTE  →  public_marketable · homepage|faq
  //
  // L'en-tête de `lib/conversion/product-entry.ts` dit de cette condition : « C'est la décision de
  // publication de Marc, côté produit ; le site ne peut pas la prendre à sa place. » **Le produit
  // l'a prise.** Actualiser le manifeste épinglé ouvre donc la première des trois conditions de
  // l'entrée commerciale, et ce n'est pas un effet de bord anodin d'un import de vocabulaire.
  //
  // CE QUI NE CHANGE PAS, et c'est le cas suivant qui l'atteste : rien de nouveau n'est SERVI. La
  // deuxième condition — `PRODUCT_ENTRY_URL` — n'est pas configurée, donc aucune entrée ne rend.
  // Mais la nature de ce qui protège la vitrine a changé : elle était protégée par la déclaration
  // du produit, elle ne l'est plus que par une variable d'environnement non posée.
  test("le manifeste épinglé publie le self-serve depuis l'import du 19/12 : la porte produit est OUVERTE", () => {
    const gate = selfServeCtaGate(loadPinnedManifest(process.cwd()));
    expect(gate.eligible, "la porte produit s'est refermée : le manifeste a-t-il changé ?").toBe(true);
    expect(gate.missingCapabilities, "une capacité self-serve a cessé d'être publiable").toEqual([]);
  });

  const HOME_HTML = path.resolve("out/index.html");
  test.skipIf(!existsSync(HOME_HTML))(
    "et RIEN n'est servi pour autant : sans `PRODUCT_ENTRY_URL`, aucune entrée ne rend",
    () => {
      // Le témoin qui compte vraiment. Si ce cas rougit sans que `PRODUCT_ENTRY_URL` ait été posée
      // délibérément, une entrée commerciale vient d'apparaître sur la vitrine sans décision.
      if (process.env.CONVERSION_MODE === "sign_in") {
        // Posée délibérément pour la CONNEXION : l'entrée libre, elle, ne rend toujours pas.
        expect(readFileSync(HOME_HTML, "utf8")).not.toContain("intent=measure");
        return;
      }
      expect(process.env.PRODUCT_ENTRY_URL ?? "", "PRODUCT_ENTRY_URL est posée dans cette construction").toBe("");
      expect(readFileSync(HOME_HTML, "utf8")).not.toContain("data-product-entry");
    },
  );
});
