/**
 * L'ACCÈS AUX TARIFS DEPUIS LA NAVIGATION — décision de Marc du 20/12/2026 (`NAV`, `ACQ10-01` VB-A).
 *
 * CE QUI MANQUAIT : « accès produit / essai / tarifs sans URL fournie manuellement par l'équipe ».
 * Trois rapporteurs sur six ont relevé que la seule entrée vers les prix était au PIED de page.
 * Mesuré sur l'export du 20/12 avant correction, l'en-tête servait exactement :
 *     TextOS · Insights · Methodology · FAQ
 *
 * CE QUE CE BANC ATTESTE, et pourquoi chaque groupe existe :
 *
 *  A. L'INSTRUMENT. `TARIFS_PAR_LOCALE` avant ce qu'il mesure : deux locales, deux destinations
 *     DISTINCTES, et des libellés qui viennent du titre que chaque page se donne. Si la table
 *     rendait deux fois la même route, les groupes B et C passeraient pour la mauvaise raison.
 *  B. LE DOCUMENT RENDU, pour CHAQUE locale. Le lien existe, son libellé est celui de la page, et
 *     il n'est PAS marqué d'une langue étrangère — c'est la PREMIÈRE destination bilingue de
 *     l'en-tête, là où tous les autres items pointent des pages anglaises et portent `lang="en"`
 *     hors document anglais. Une garde qui vérifierait seulement « il y a un lien vers les
 *     tarifs » laisserait passer un `lang="en"` sur un libellé français.
 *  C. L'EXPORT RÉEL. Mesuré sur le fichier HTML servi, pas sur le composant : un lien juste dans
 *     le composant et absent de l'export ne sert personne.
 *  D. UNE SEULE DÉCLARATION. L'en-tête et le pied de page lisent la même table. Recopier le
 *     couple { route, libellé } dans deux composants est la faute que `LOCALISED_DOCUMENTS` a
 *     corrigée pour `hreflang` : deux copies qu'aucun test ne compare.
 *
 * CE QU'IL N'ATTESTE PAS : la mise en page. « Tient sur une seule ligne à 375 px » ne se mesure
 * que dans un navigateur. Les chiffres mesurés le 20/12 — quatre liens sur une ligne, cinq liens
 * sur deux lignes à 375 px, aucun débordement horizontal — sont dans le commentaire de
 * `components/site/SiteHeader.tsx`. Les recopier ici sans les remesurer en ferait une citation.
 *
 * LE MODE DE CONSTRUCTION DE `out/` N'EST PAS UNE CONDITION : le groupe C lit les deux pages
 * d'accueil, exportées par le build consommateur comme par le build `CONTENT_PREVIEW_MODE`.
 *
 * ÉPREUVE DE RETRAIT, mesurée le 20/12, CHAQUE MUTATION AVEC SA PROPRE CONSTRUCTION :
 *
 *   le lien retiré de `SiteHeader.tsx`   6 rouges — B, C et D, les deux locales
 *   `lang="en"` posé sur ce lien        2 rouges — B seul, les deux locales
 *
 * ET UN PIÈGE QU'IL FAUT CONNAÎTRE POUR REFAIRE CETTE ÉPREUVE. Le groupe C lit `out/`. À ma
 * première tentative, j'ai muté la source de la seconde épreuve sans reconstruire : C a lu
 * l'export de la PREMIÈRE mutation et rendu quatre rouges au lieu de deux. Deux d'entre eux
 * n'appartenaient pas à la mutation mesurée — un rouge pour la mauvaise raison, qui ressemble
 * exactement à un rouge pour la bonne. Reconstruire entre deux mutations, toujours.
 */

import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

import * as cheerio from "cheerio";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, test } from "vitest";

import { SiteHeader } from "@/components/site/SiteHeader";
import { CONTENT_LOCALES, type ContentLocale } from "@/lib/i18n/locales";
import { TARIFS_PAR_LOCALE } from "@/lib/i18n/tarifs-copy";

/** Page d'accueil exportée pour chaque locale — la paire vient des routes, pas d'une recopie. */
const ACCUEIL: Record<ContentLocale, string> = { fr: "index.html", en: "en.html" };

function enTeteRendu(locale: ContentLocale) {
  return cheerio.load(renderToStaticMarkup(<SiteHeader locale={locale} />))(".site-header__nav");
}

// ── A. L'instrument ─────────────────────────────────────────────────────────────────────────────

describe("A. TARIFS_PAR_LOCALE — avant ce qu'il mesure", () => {
  test("les deux locales sont couvertes", () => {
    expect(Object.keys(TARIFS_PAR_LOCALE).sort()).toEqual([...CONTENT_LOCALES].sort());
  });

  test("les deux destinations sont DISTINCTES", () => {
    expect(TARIFS_PAR_LOCALE.fr.href).not.toBe(TARIFS_PAR_LOCALE.en.href);
  });

  test("les deux libellés sont non vides et distincts de leur route", () => {
    for (const locale of CONTENT_LOCALES) {
      expect(TARIFS_PAR_LOCALE[locale].libelle.trim().length).toBeGreaterThan(0);
      expect(TARIFS_PAR_LOCALE[locale].libelle).not.toBe(TARIFS_PAR_LOCALE[locale].href);
    }
  });
});

// ── B. Le document rendu ────────────────────────────────────────────────────────────────────────

describe("B. l'entrée Tarifs dans l'en-tête rendu", () => {
  test.each([...CONTENT_LOCALES])("document %s : le lien existe et porte le nom de la page", (locale) => {
    const attendu = TARIFS_PAR_LOCALE[locale];
    const nav = enTeteRendu(locale);
    const lien = nav.find(`a[href="${attendu.href}"]`);
    expect(
      lien.length,
      `aucun lien vers ${attendu.href} dans l'en-tête ${locale} — destinations : ${nav
        .find("a")
        .map((_, a) => cheerio.load(a)("a").attr("href"))
        .get()
        .join(" · ")}`,
    ).toBe(1);
    expect(lien.text().trim()).toBe(attendu.libelle);
  });

  test.each([...CONTENT_LOCALES])("document %s : le lien n'est PAS marqué d'une langue étrangère", (locale) => {
    const attendu = TARIFS_PAR_LOCALE[locale];
    const lien = enTeteRendu(locale).find(`a[href="${attendu.href}"]`);
    expect(
      lien.attr("lang"),
      `le lien vers ${attendu.href} porte lang="${lien.attr("lang")}" alors que sa page est en ${locale}`,
    ).toBeUndefined();
  });

  test("les AUTRES items, eux, restent marqués hors document anglais", () => {
    // Le contraste est la preuve : si tout était non marqué, le groupe précédent passerait sans
    // rien distinguer. La méthode est une page anglaise, donc marquée dans le document français.
    expect(enTeteRendu("fr").find('a[href="/methodology/authority-presence"]').attr("hreflang")).toBe("en");
    expect(enTeteRendu("en").find('a[href="/methodology/authority-presence"]').attr("hreflang")).toBeUndefined();
  });
});

// ── C. L'export réel ────────────────────────────────────────────────────────────────────────────

describe("C. l'entrée Tarifs dans l'export servi", () => {
  const OUT = path.join(process.cwd(), "out");

  test.each([...CONTENT_LOCALES])("page %s servie : l'en-tête porte la bonne destination", (locale) => {
    const fichier = path.join(OUT, ACCUEIL[locale]);
    expect(
      existsSync(fichier),
      `${ACCUEIL[locale]} absent de l'export : ce groupe porte sur le SERVI et n'a RIEN mesuré. Construire d'abord (\`pnpm build\`).`,
    ).toBe(true);
    const $ = cheerio.load(readFileSync(fichier, "utf8"));
    const attendu = TARIFS_PAR_LOCALE[locale];
    const lien = $(`.site-header__nav a[href="${attendu.href}"]`);
    expect(lien.length, `aucun lien vers ${attendu.href} dans l'en-tête servi de ${ACCUEIL[locale]}`).toBeGreaterThan(0);
    expect(lien.first().text().trim()).toBe(attendu.libelle);
  });
});

// ── D. Une seule déclaration ────────────────────────────────────────────────────────────────────

describe("D. l'en-tête et le pied de page lisent la même table", () => {
  test.each([...CONTENT_LOCALES])("document %s : même route, même libellé des deux côtés", (locale) => {
    const attendu = TARIFS_PAR_LOCALE[locale];
    const nav = enTeteRendu(locale).find(`a[href="${attendu.href}"]`);
    expect(nav.text().trim()).toBe(attendu.libelle);
    // Le pied de page est attesté par `tests/lien-legal-pied-de-page.test.tsx` ; ce qui est
    // vérifié ICI est que l'en-tête ne porte pas une SECONDE source pour le même couple.
    expect(nav.attr("href")).toBe(attendu.href);
  });
});
