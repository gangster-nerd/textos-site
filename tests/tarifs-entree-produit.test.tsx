/**
 * L'ENTRÉE PRODUIT DEPUIS LES PAGES DE TARIFS — décision de Marc du 20/12/2026 (`ACQ10-07`).
 *
 * CE QUI MANQUAIT : « chemin effectif vers l'essai », dont le volet vitrine est la porte depuis les
 * tarifs. Mesuré sur l'export avant correction, `/tarifs` servait ZÉRO `<button>` et trois liens :
 * « Aller au contenu », le sélecteur de langue, et le lien vers l'annexe. Six profils sur six.
 *
 * CE QUE CE BANC ATTESTE, et pourquoi il ne ressemble pas aux autres :
 *
 *  A. LA PORTE RESTE FERMÉE AUJOURD'HUI, et c'est le comportement juste. `selfServeCtaGate` refuse
 *     par `self_serve_not_published` sur le manifeste épinglé par `main`. La page sert donc
 *     toujours zéro bouton. Un banc qui exigerait un bouton rougirait sur une décision produit que
 *     la vitrine ne peut pas prendre.
 *  B. LA PORTE EXISTE, et se prouve en forçant la décision. C'est la seule façon de distinguer
 *     « la page n'a pas d'entrée » de « la page a une entrée que le produit refuse d'ouvrir » —
 *     et c'est exactement l'écart que ce lot comble.
 *  C. LA DÉCISION EST REÇUE, JAMAIS PRISE PAR LA SURFACE. Avec `none`, rien n'est rendu : ni
 *     bouton grisé, ni « bientôt ».
 *  D. LA LANGUE SUIT LA PAGE. Une entrée anglaise sur `/tarifs` serait le défaut `CTA` réintroduit
 *     par la porte même qui vient de le corriger.
 *
 * CE QU'IL N'ATTESTE PAS, ET QUI EST `ACQ10-02` : le transport de l'offre, du montant, de la
 * périodicité et de la devise jusqu'à un checkout. Le contrat `entry-handoff@1` ne porte qu'une
 * intention fermée et son attribution. L'étendre est une décision de contrat entre deux dépôts.
 *
 * ÉPREUVE DE RETRAIT, mesurée le 20/12 — et elle a corrigé ce que j'avais écrit AVANT de la faire.
 * Retirer `<ProductEntryCta>` de `TarifsSurface` donne :
 *
 *   5 rouges   B (deux locales) · C · D « le libellé est celui de cette locale » (deux locales)
 *   3 verts    A (deux locales) · D « la page française ne porte PAS le libellé anglais »
 *
 * J'avais annoncé « B et D rougissent, A et C restent verts ». C rougit aussi, et c'est juste :
 * sans entrée, deux décisions opposées rendent la MÊME page, donc la surface n'a plus d'avis à
 * ne pas avoir.
 *
 * ET UNE FAIBLESSE QUE CETTE ÉPREUVE RÉVÈLE, laissée telle quelle et nommée : le témoin de
 * contraste de D passe au VERT quand l'entrée disparaît, parce qu'une page sans entrée ne contient
 * évidemment pas le libellé anglais. Il ne protège donc que contre une entrée PRÉSENTE et mal
 * localisée — ce qui est son objet — mais il ne faut pas le lire comme un témoin de présence.
 * C'est B qui tient la présence, et les deux ensemble couvrent le cas.
 */

import * as cheerio from "cheerio";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, test } from "vitest";

import { TarifsSurface } from "@/components/site/TarifsSurface";
import { PRODUCT_ENTRY_COPY, type ProductEntryDecision } from "@/lib/conversion/product-entry";
import { CONTENT_LOCALES, type ContentLocale } from "@/lib/i18n/locales";
import { TARIFS_EN, TARIFS_FR } from "@/lib/i18n/tarifs-copy";

const COPY = { fr: TARIFS_FR, en: TARIFS_EN } as const;

// `currentUrl` n'est PAS le sujet de ce banc : il alimente le sélecteur de langue, attesté ailleurs.
// Il est donné ici en littéral plutôt que lu dans une table, pour que ce banc ne dépende que de ce
// que ce lot touche. La table partagée `TARIFS_PAR_LOCALE` arrive par le lot `NAV`, et le jour où
// les deux sont fusionnés, c'est elle qu'il faudra lire ici.
const URL_DE_LA_PAGE = { fr: "/tarifs", en: "/pricing" } as const;

const OUVERTE: ProductEntryDecision = {
  kind: "render",
  href: "https://app.epreuve.invalid/auth/start?intent=measure",
} as ProductEntryDecision;

const FERMEE: ProductEntryDecision = { kind: "none", reason: "self_serve_not_published" } as ProductEntryDecision;

function rendu(locale: ContentLocale, decision: ProductEntryDecision) {
  return cheerio.load(
    renderToStaticMarkup(
      <TarifsSurface
        copy={COPY[locale]}
        locale={locale}
        currentUrl={URL_DE_LA_PAGE[locale]}
        productEntry={decision}
      />,
    ),
  );
}

// ── A. la porte reste fermée aujourd'hui ────────────────────────────────────────────────────────

describe("A. décision refusée : la page ne propose rien", () => {
  test.each([...CONTENT_LOCALES])("[%s] aucun bouton, aucune entrée produit", (locale) => {
    const $ = rendu(locale, FERMEE);
    expect($("[data-product-entry]").length, "une entrée est rendue malgré un refus").toBe(0);
    expect($("button").length, "un bouton est rendu malgré un refus").toBe(0);
  });
});

// ── B. la porte existe ──────────────────────────────────────────────────────────────────────────

describe("B. décision accordée : la porte est là", () => {
  test.each([...CONTENT_LOCALES])("[%s] l'entrée est rendue, une seule fois, vers la décision", (locale) => {
    const $ = rendu(locale, OUVERTE);
    const entree = $("[data-product-entry]");
    expect(entree.length, "aucune entrée rendue alors que la décision l'accorde").toBe(1);
    const liens = entree.find("a");
    expect(liens.length, "l'entrée doit porter exactement un lien").toBe(1);
    expect(liens.attr("href")).toBe((OUVERTE as { href: string }).href);
  });
});

// ── C. la décision est reçue, pas prise ─────────────────────────────────────────────────────────

describe("C. la surface ne décide rien", () => {
  test("deux décisions opposées, deux rendus — la page n'a pas d'avis propre", () => {
    const ouvert = rendu("fr", OUVERTE).html();
    const ferme = rendu("fr", FERMEE).html();
    expect(ouvert).not.toBe(ferme);
    // La décision fermée ne montre jamais l'entrée libre, quel que soit le mode de la construction.
    expect(ferme).not.toContain("intent=measure");
    expect(ferme).not.toContain("data-product-entry");
    if (process.env.CONVERSION_MODE !== "sign_in") expect(ferme).not.toContain("auth/start");
  });
});

// ── D. la langue suit la page ───────────────────────────────────────────────────────────────────

describe("D. l'entrée parle la langue de la page", () => {
  test.each([...CONTENT_LOCALES])("[%s] le libellé est celui de cette locale", (locale) => {
    const $ = rendu(locale, OUVERTE);
    const texte = $("[data-product-entry]").text();
    expect(texte).toContain(PRODUCT_ENTRY_COPY[locale].primaryLabel);
  });

  test("et la page française ne porte PAS le libellé anglais", () => {
    // Le contraste est la preuve : sans lui, une entrée toujours anglaise passerait le cas ci-dessus
    // pour `en` et ne serait jamais prise en défaut pour `fr`.
    const fr = rendu("fr", OUVERTE)("[data-product-entry]").text();
    expect(fr).not.toContain(PRODUCT_ENTRY_COPY.en.primaryLabel);
  });
});
