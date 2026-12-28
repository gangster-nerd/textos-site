// Mentions légales et pied de page — SITE-RC0-CORE.
//
// Deux invariants : `/privacy` ne peut jamais afficher un champ inventé (adresse, contact,
// sous-traitant) quand `conversionConfig.legalNotice` est absent ; et le pied de page pointe vers
// une route qui existe réellement dans le repo, comme le fait déjà `SiteHeader`.

import { FAQ_PAR_LOCALE } from "@/lib/i18n/faq-achat";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, test } from "vitest";

import { SiteDocument } from "@/components/site/SiteDocument";
import { LAYOUT_STRINGS } from "@/lib/i18n/layout-strings";
import { CONTENT_LOCALES } from "@/lib/i18n/locales";
import { resolvePageFile } from "@/lib/routes/page-file";

const ROOT = process.cwd();

/**
 * Chemin ABSOLU du fichier d'une route, résolu dans son groupe de locale. Lève si la route
 * n'existe plus : un `path.join` en dur renverrait un ENOENT muet sur le changement de groupe.
 */
function requirePageFile(segments: readonly string[]): string {
  const file = resolvePageFile(ROOT, segments);
  if (file === null) throw new Error(`route introuvable dans tout groupe de locale : /${segments.join("/")}`);
  return file;
}


describe("/privacy — jamais de donnée inventée", () => {
  const privacyPage = requirePageFile(["privacy"]);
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

  // Il y a désormais UNE racine documentaire PAR LOCALE (`app/(fr)/layout.tsx`,
  // `app/(en)/layout.tsx`) : `app/layout.tsx` n'existe plus, Next.js l'interdit au-dessus de
  // plusieurs racines. Chercher `SiteFooter` dans le texte d'un layout ne prouverait d'ailleurs
  // rien du montage — on vérifie donc sur le DOCUMENT RENDU, pour chaque racine.
  test("le composant existe et est monté par chaque racine documentaire", () => {
    expect(existsSync(footer)).toBe(true);
    for (const locale of CONTENT_LOCALES) {
      const markup = renderToStaticMarkup(
        <SiteDocument locale={locale}>
          <p />
        </SiteDocument>,
      );
      expect(markup, locale).toContain('class="site-footer"');
      expect(markup, locale).toContain(LAYOUT_STRINGS[locale].legalNavLabel);
    }
  });

  test("chaque lien du pied de page correspond à une route exportée", () => {
    // La FAQ a une adresse par langue depuis le 28/12 : elle vient de sa table, pas d'un littéral.
    const hrefs = [
      ...[...src.matchAll(/(?:href="|lien\(")(\/[^"]*)"/g)].map((m) => m[1]),
      ...Object.values(FAQ_PAR_LOCALE),
    ];
    expect(hrefs.length).toBeGreaterThan(4);
    for (const href of hrefs) {
      const segments = href.split("/").filter(Boolean);
      // Route statique directe (ex. /privacy, /faq)…
      const staticFile = resolvePageFile(ROOT, segments);
      // …ou route dynamique dont le dernier segment est le slug (ex. /methodology/[slug]).
      const dynamicFile = resolvePageFile(ROOT, [...segments.slice(0, -1), "[slug]"]);
      expect(
        staticFile !== null || dynamicFile !== null,
        `${href} → aucune route réelle dans aucun groupe de locale`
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
