// Mentions légales et pied de page — SITE-RC0-CORE.
//
// Deux invariants : `/privacy` ne peut jamais afficher un champ inventé (adresse, contact,
// sous-traitant) quand `conversionConfig.legalNotice` est absent ; et le pied de page pointe vers
// une route qui existe réellement dans le repo, comme le fait déjà `SiteHeader`.

import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

import { describe, expect, test } from "vitest";

import { routeExists, routeGroups } from "@/lib/site/route-source";

const ROOT = process.cwd();

describe("/privacy — jamais de donnée inventée", () => {
  const privacyPage = path.join(ROOT, "app", "(fr)", "privacy", "page.tsx");
  const src = readFileSync(privacyPage, "utf8");

  test("la page existe et est statique", () => {
    expect(existsSync(privacyPage)).toBe(true);
    expect(src).toContain('export const dynamic = "force-static"');
  });

  test("elle lit conversionConfig.legalNotice, ne code aucune adresse en dur", () => {
    expect(src).toContain("conversionConfig");
    expect(src).toContain("legalNotice");
    // Aucune valeur de démonstration issue des tests ne doit fuiter dans la page réelle.
    expect(src).not.toContain("Nom légal");
    expect(src).not.toContain("Adresse professionnelle");
  });

  test("l'état non publié est honnête, pas silencieux", () => {
    expect(src).toContain("unpublished");
    expect(src).not.toMatch(/legalNotice\s*!\s*\./);
  });
});

describe("pied de page public — routes réelles seulement", () => {
  const footer = path.join(ROOT, "components", "site", "SiteFooter.tsx");
  const src = readFileSync(footer, "utf8");

  test("le composant existe et est monté par le layout racine", () => {
    expect(existsSync(footer)).toBe(true);
    // Depuis les layouts racines multiples (un par langue), le pied est monté par la coquille
    // PARTAGÉE, pour que les layouts ne divergent pas. On vérifie donc les deux maillons : la
    // coquille le monte, et chaque layout racine utilise la coquille.
    const shell = readFileSync(path.join(ROOT, "components", "site", "RootShell.tsx"), "utf8");
    expect(shell).toContain("SiteFooter");
    for (const group of routeGroups(path.join(ROOT, "app"))) {
      const layout = readFileSync(path.join(ROOT, "app", group, "layout.tsx"), "utf8");
      expect(layout, `${group}/layout.tsx doit utiliser la coquille`).toContain("RootShell");
    }
  });

  test("chaque lien du pied de page correspond à une route exportée", () => {
    const hrefs = [...src.matchAll(/href="([^"]+)"/g)].map((m) => m[1]);
    expect(hrefs.length).toBeGreaterThan(0);
    for (const href of hrefs) {
      const segments = href.split("/").filter(Boolean);
      // Résolution agnostique du GROUPE de routes : `app/(fr)/privacy/page.tsx` sert `/privacy`,
      // le groupe n'apparaissant pas dans l'URL. Couvre aussi la route dynamique `[slug]`.
      expect(
        routeExists(path.join(ROOT, "app"), segments),
        `${href} → aucune route source, ni statique ni [slug], hors groupe ou dans un groupe`
      ).toBe(true);
    }
  });

  test("aucun affordance self-serve ou newsletter dans le pied de page", () => {
    const lower = src.toLowerCase();
    for (const forbidden of ["sign up", "log in", "login", "subscribe", "start now", "run now"]) {
      expect(lower, `interdit dans le footer : ${forbidden}`).not.toContain(forbidden);
    }
  });
});
