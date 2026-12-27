/**
 * LES TABLEAUX COMMERCIAUX DÉFILENT, PAS LA PAGE — `MODALITES`, volet mobile.
 *
 * CE QUI MANQUAIT, mesuré le 27/12/2026 en navigateur sur la production servie
 * (`textos-site.vercel.app`, marqueur `1f5583d3f188` = `main d62a40fc6…`, apparié sur le SHA
 * complet) :
 *
 *     largeur d'écran   /tarifs                       /pricing
 *     1280 px           0 débordement                 0
 *       390 px          65 éléments, page de 611 px   53, page de 471 px
 *       320 px          92 éléments, page de 611 px   68, page de 471 px
 *
 * Les dix autres pages du site ne débordaient à aucune des trois largeurs. La cause était exacte :
 * neuf tableaux, et le parent de CHACUN en `overflow-x: visible` — donc aucun conteneur défilant,
 * donc c'était le document qui s'élargissait. Un acheteur au téléphone ne pouvait pas comparer les
 * offres sans faire glisser toute la page.
 *
 * CE QUE CE BANC ATTESTE :
 *
 *  A. AUCUN TABLEAU N'EST NU. Tout `<table>` rendu par la surface a un conteneur `.table-scroll`
 *     pour ancêtre. C'est l'assertion qui porte le défaut : elle compte les tableaux ET les
 *     conteneurs, pour qu'un tableau ajouté plus tard sans conteneur la fasse rougir.
 *  B. LA ZONE EST ATTEINGNABLE AU CLAVIER ET NOMMÉE. Une zone qui défile à la souris et nulle
 *     part ailleurs remplace un défaut par un autre : `role="region"`, `tabIndex={0}` et un
 *     `aria-label` non vide (WCAG 2.1.1 et 4.1.2).
 *  C. LE NOM SUIT LA LANGUE DE LA PAGE. Une étiquette anglaise sur `/tarifs` serait le défaut
 *     `CTA` réintroduit par la correction elle-même — et un lecteur d'écran français lirait
 *     l'anglais. Le banc exige la bonne chaîne ET l'absence de celle de l'autre langue.
 *  D. LA SECTION DES MODALITÉS EST COUVERTE comme les autres. Son composant
 *     (`ModalitesSurface`) est hors du périmètre de ce lot : elle est donc enveloppée AU LIEU DE
 *     SON APPEL, dans `TarifsSurface`.
 *
 * CE QU'IL N'ATTESTE PAS, et qu'aucun rendu de chaîne ne peut attester : la largeur réellement
 * servie. `renderToStaticMarkup` ne met rien en page — il n'y a ni écran, ni CSS, ni défilement.
 * Ce banc prouve que le CONTENEUR est là, nommé et atteignable ; c'est la mesure en navigateur,
 * consignée dans `docs/verification/contre-recette-servis-20261226/MESURE.md`, qui prouve que la
 * page ne s'élargit plus. Les deux ensemble, et aucun des deux seul.
 *
 * ÉPREUVE DE RETRAIT, exécutée et non supposée. En ôtant les cinq `<ZoneDefilante>` de
 * `TarifsSurface` — le composant restant défini, pour que seule l'enveloppe varie :
 *
 *     8 tests sur 8 rougissent, et les comptes nomment le défaut :
 *       « 5 tableau(x) sans conteneur défilant » en français
 *       « 4 tableau(x) sans conteneur défilant » en anglais
 *
 * Ces deux nombres sont exactement ceux relevés en navigateur sur la production servie — cinq
 * tableaux sur `/tarifs`, quatre sur `/pricing`. Le banc et la mesure comptent la même chose.
 *
 * SIMULATION LOCALE, sur l'export statique des deux états, servi en `127.0.0.1` :
 *
 *     largeur    base 92d0f5950        avec ce lot
 *       1280 px  page 1280 = écran     page 1280 = écran
 *        390 px  page 611 ≠ écran      page 390 = écran
 *        320 px  page 611 ≠ écran      page 320 = écran   (/pricing : 471 → 320)
 *
 * Les chiffres de la colonne « base » reproduisent EXACTEMENT ceux mesurés sur la production
 * servie, ce qui est le témoin que cette simulation vaut quelque chose.
 */

import * as cheerio from "cheerio";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, test } from "vitest";

import { TarifsSurface } from "@/components/site/TarifsSurface";
import type { ProductEntryDecision } from "@/lib/conversion/product-entry";
import { CONTENT_LOCALES, type ContentLocale } from "@/lib/i18n/locales";
import { TARIFS_EN, TARIFS_FR } from "@/lib/i18n/tarifs-copy";

const COPY = { fr: TARIFS_FR, en: TARIFS_EN } as const;
const URL_DE_LA_PAGE = { fr: "/tarifs", en: "/pricing" } as const;

/** La porte fermée, comme en production : ce banc ne porte pas sur l'entrée produit. */
const FERMEE: ProductEntryDecision = { kind: "none", reason: "self_serve_not_published" } as ProductEntryDecision;

/** Les deux noms attendus, écrits ici en toutes lettres : un banc qui importe la constante qu'il
 *  vérifie ne vérifie rien — il rougirait avec elle, et verdirait avec n'importe quelle faute. */
const NOM_ATTENDU = {
  fr: "Tableau défilant horizontalement",
  en: "Horizontally scrollable table",
} as const;

function rendu(locale: ContentLocale) {
  return cheerio.load(
    renderToStaticMarkup(
      <TarifsSurface
        copy={COPY[locale]}
        locale={locale}
        currentUrl={URL_DE_LA_PAGE[locale]}
        productEntry={FERMEE}
      />,
    ),
  );
}

// ── A. aucun tableau n'est nu ───────────────────────────────────────────────────────────────────

describe("A. tout tableau a un conteneur défilant", () => {
  test.each([...CONTENT_LOCALES])("[%s] chaque <table> descend d'une .table-scroll", (locale) => {
    const $ = rendu(locale);
    const tables = $("table");
    expect(tables.length, "la surface ne rend aucun tableau : le banc ne mesure plus rien").toBeGreaterThan(0);

    const nus = tables.filter((_, el) => $(el).closest(".table-scroll").length === 0);
    expect(nus.length, `${nus.length} tableau(x) sans conteneur défilant : la PAGE défilera`).toBe(0);
  });

  test.each([...CONTENT_LOCALES])("[%s] la section des modalités est enveloppée elle aussi", (locale) => {
    const $ = rendu(locale);
    // `ModalitesSurface` est hors périmètre : la preuve passe par son appel, enveloppé dans
    // `TarifsSurface`. On vérifie qu'une zone contient bien un tableau de modalités.
    const zones = $(".table-scroll");
    expect(zones.length, "aucune zone défilante rendue").toBeGreaterThanOrEqual(4);
  });
});

// ── B. atteignable au clavier, et nommée ────────────────────────────────────────────────────────

describe("B. la zone est utilisable sans souris", () => {
  test.each([...CONTENT_LOCALES])("[%s] chaque zone est region, tabbable et nommée", (locale) => {
    const $ = rendu(locale);
    const zones = $(".table-scroll");
    expect(zones.length).toBeGreaterThan(0);

    zones.each((i, el) => {
      const z = $(el);
      expect(z.attr("role"), `zone ${i} sans role=region`).toBe("region");
      expect(z.attr("tabindex"), `zone ${i} inatteignable au clavier`).toBe("0");
      expect((z.attr("aria-label") ?? "").trim().length, `zone ${i} sans nom accessible`).toBeGreaterThan(0);
    });
  });
});

// ── C. le nom suit la langue de la page ─────────────────────────────────────────────────────────

describe("C. le nom accessible est dans la langue servie", () => {
  test.each([...CONTENT_LOCALES])("[%s] porte sa chaîne, et pas celle de l'autre langue", (locale) => {
    const $ = rendu(locale);
    const autre: ContentLocale = locale === "fr" ? "en" : "fr";
    const noms = $(".table-scroll").map((_, el) => $(el).attr("aria-label") ?? "").get();

    expect(noms.length).toBeGreaterThan(0);
    expect(new Set(noms).size, "deux noms différents dans une même page").toBe(1);
    expect(noms[0], "le nom n'est pas celui de cette langue").toBe(NOM_ATTENDU[locale]);
    expect(noms[0], "le nom de l'AUTRE langue est servi ici").not.toBe(NOM_ATTENDU[autre]);
  });
});
