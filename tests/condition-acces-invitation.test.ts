// LA CONDITION D'ACCÈS EST ANNONCÉE AVANT LE CLIC, DANS LES DEUX LANGUES.
//
// L'ÉCART QUE CE BANC FERME, mesuré le 23/12/2026 : la vitrine portait trois appels à l'action
// inconditionnels et zéro occurrence de « invitation » ; au clic suivant, le produit répondait que
// l'accès est sur invitation. Un prospect lisait une promesse de mesure et apprenait à l'écran
// d'après qu'il ne pouvait pas entrer.
//
// CE BANC NE DEMANDE PAS QUE LA PHRASE SOIT TOUJOURS LÀ. Il demande qu'elle soit là EXACTEMENT
// quand une entrée produit est servie — c'est-à-dire quand une promesse est faite. En
// `CONVERSION_MODE=off` aucune entrée n'est rendue : aucune promesse, donc aucune condition à
// annoncer, et exiger la phrase y serait exiger du bruit.
//
// IL LIT L'ARTEFACT SERVI, jamais la configuration : seul l'export dit ce que le lecteur reçoit.

import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import {
  ACCES_PRODUIT_SUR_INVITATION,
  PRODUCT_ACCESS_CONDITION,
  conditionAccesProduit,
} from "@/lib/conversion/product-entry";
import { CONTENT_LOCALES } from "@/lib/i18n/locales";

const SITE_ROOT = new URL("..", import.meta.url).pathname;

/** Les pages d'accueil des deux langues, et leur locale déclarée. */
const PAGES = [
  { slug: "index", locale: "fr" as const },
  { slug: "en", locale: "en" as const },
];

function html(slug: string): string | null {
  const f = path.join(SITE_ROOT, "out", `${slug}.html`);
  return existsSync(f) ? readFileSync(f, "utf8").replace(/\s+/g, " ") : null;
}

describe("A. la déclaration se tient toute seule", () => {
  it("chaque langue porte une phrase, et aucune n'est vide", () => {
    for (const l of CONTENT_LOCALES) {
      expect(PRODUCT_ACCESS_CONDITION[l].length, `phrase vide pour ${l}`).toBeGreaterThan(20);
    }
  });

  it("porte fermée → la phrase ; porte ouverte → rien du tout", () => {
    // Les deux branches, éprouvées sans dépendre de l'état du jour. Une garde qui ne peut rougir
    // que dans un état qu'on n'a pas encore décidé n'est pas une garde.
    const resoudre = (ferme: boolean, l: (typeof CONTENT_LOCALES)[number]) =>
      ferme ? PRODUCT_ACCESS_CONDITION[l] : null;
    for (const l of CONTENT_LOCALES) {
      expect(resoudre(true, l)).toBe(PRODUCT_ACCESS_CONDITION[l]);
      expect(resoudre(false, l), "porte ouverte : aucune phrase d'attente ne subsiste").toBeNull();
      expect(conditionAccesProduit(l)).toBe(resoudre(ACCES_PRODUIT_SUR_INVITATION, l));
    }
  });

  it("elle dit le présent, et ne promet aucune date", () => {
    // « TRANSITOIRE » EST À ÉCRIRE COMME TEL (décision de Marc). Une phrase qui laisserait croire
    // que TextOS est fermé par nature serait fausse dans l'autre sens.
    expect(PRODUCT_ACCESS_CONDITION.fr).toMatch(/aujourd|pour l'instant|actuellement/i);
    expect(PRODUCT_ACCESS_CONDITION.en).toMatch(/for now|today|currently|at present/i);

    const dates = /\b(bientôt|prochainement|soon|janvier|février|mars|20\d\d|dans \d+ (jours|semaines|mois))\b/i;
    for (const l of CONTENT_LOCALES) {
      expect(
        dates.test(PRODUCT_ACCESS_CONDITION[l]),
        `la phrase ${l} promet une échéance : personne n'en a décidé`,
      ).toBe(false);
    }
  });

  it("ses apostrophes sont typographiques, comme le reste des pages", () => {
    // DÉFAUT QUE J'AVAIS INTRODUIT, trouvé par un rapporteur. Mesuré sur l'export : la page
    // d'accueil portait 38 `\u2019` et exactement 3 `'` — les trois dans ma phrase. Une phrase
    // servie à côté de trente-huit autres ne doit pas être la seule à changer de jeu de signes.
    for (const l of CONTENT_LOCALES) {
      expect(
        PRODUCT_ACCESS_CONDITION[l].includes("'"),
        `la phrase ${l} porte une apostrophe droite : employer \u2019`,
      ).toBe(false);
    }
  });

  it("elle nomme ce qui est RÉELLEMENT fermé, et non l'accès en général", () => {
    // Ma première version disait « l'accès à TextOS s'ouvre sur invitation ». Vérifié dans le
    // produit : la porte ferme LA CRÉATION LIBRE D'ORGANISATION, pas la connexion — un lien de
    // connexion part et est livré à une adresse quelconque. Annoncer plus large que le réel est
    // une faute commerciale autant qu'une faute de mesure.
    expect(PRODUCT_ACCESS_CONDITION.fr).toMatch(/cr[ée]ation/i);
    expect(PRODUCT_ACCESS_CONDITION.en).toMatch(/creating|creation/i);
    for (const l of CONTENT_LOCALES) {
      expect(
        /\b(l'acc[èe]s à TextOS|access to TextOS) (s'ouvre|is opened)\b/i.test(PRODUCT_ACCESS_CONDITION[l]),
        `la phrase ${l} annonce une restriction sur l'ACCÈS, plus large que celle qui s'applique`,
      ).toBe(false);
    }
  });

  it("elle n'invente aucun dispositif que le produit n'applique pas", () => {
    // « liste d'attente », « sur demande », « accès anticipé » sont des mécanismes DIFFÉRENTS de
    // l'invitation. Les écrire promettrait un comportement de réception que rien ne tient.
    const inventes = /\b(liste d'attente|waitlist|waiting list|sur demande|on request|accès anticipé|early access|beta)\b/i;
    for (const l of CONTENT_LOCALES) {
      expect(inventes.test(PRODUCT_ACCESS_CONDITION[l]), `dispositif inventé dans ${l}`).toBe(false);
    }
  });
});

describe.each(PAGES)("B. ce que la page /$slug sert", ({ slug, locale }) => {
  const page = html(slug);

  it("l'export existe — sinon ce banc ne mesure rien", () => {
    expect(page, `lancer \`pnpm build\` avant la suite : ce banc lit out/${slug}.html`).not.toBeNull();
  });

  it("une entrée produit servie s'accompagne de sa condition, AVANT elle", () => {
    const h = page ?? "";
    // LE MARQUEUR EST CELUI DE L'ENTRÉE, PAS DU CONTENEUR — corrigé le 23/12 par la porte.
    //
    // Ma première version lisait `data-hero-actions`. Le profil `editorial:demo` l'a refusée, et
    // il avait raison : ce bloc est rendu AUSSI quand seule la mesure assistée existe. Mesuré sur
    // son export — `data-hero-actions` 2, `data-product-entry` 0, « Lancer une mesure » 0,
    // « Demander une mesure » 4. Mon banc concluait « une entrée est servie » depuis un conteneur
    // qui ne le disait pas.
    //
    // La mesure assistée est une AUTRE porte : elle se demande, elle ne s'ouvre pas sur
    // invitation. Lui coller cette condition serait écrire une restriction qui ne la régit pas.
    //
    // ET SON NOM N'EST PAS UN PRÉFIXE DE L'AUTRE. Nommé d'abord `data-product-entry-hero`, il
    // faisait tomber `indexOf("data-product-entry")` sur le lien du haut au lieu du bloc — une
    // recherche qui trouve LA MAUVAISE chose ne se signale jamais.
    const entree = h.indexOf("data-entry-hero");
    const bloc = h.indexOf("data-product-entry");
    const phrase = conditionAccesProduit(locale);

    if (entree === -1 && bloc === -1) {
      // Aucune promesse servie : aucune condition à annoncer. C'est l'état de `CONVERSION_MODE=off`.
      expect(h.includes("data-access-condition"), "condition servie sans aucune entrée produit").toBe(false);
      return;
    }

    if (phrase === null) {
      // Porte déclarée OUVERTE : aucune restriction ne subsiste, ni son marqueur ni sa phrase.
      expect(h, `condition encore servie sur /${slug} porte ouverte`).not.toContain("data-access-condition");
      expect(h).not.toContain(PRODUCT_ACCESS_CONDITION[locale]);
      return;
    }
    expect(h, `la condition n'est pas servie sur /${slug}`).toContain(phrase as string);

    if (entree !== -1) {
      const avant = h.lastIndexOf("data-access-condition", entree);
      expect(
        avant,
        `sur /${slug}, aucune condition ne précède les actions du haut de page : elle serait lue ` +
          "APRÈS le clic qu'elle éclaire, ce qui est exactement le défaut corrigé.",
      ).toBeGreaterThan(-1);
    }

    if (bloc !== -1) {
      // LA CONDITION DU BLOC EST CELLE DU BLOC — pas celle du haut de page, qui le précède de
      // toute façon. Sans ce découpage, retirer la phrase À L'INTÉRIEUR du bloc laisserait le banc
      // vert : il retrouverait celle du haut, à des milliers de caractères de là. Même forme que
      // le découpage par table sur `/tarifs`, et trouvée de la même façon : en regardant le servi.
      const fin = h.indexOf("</aside>", bloc);
      const corps = h.slice(bloc, fin === -1 ? undefined : fin);
      const condDansBloc = corps.indexOf("data-access-condition");
      const lien = corps.indexOf("content-cta__action");
      expect(
        condDansBloc,
        `sur /${slug}, le bloc d'entrée ne porte pas sa propre condition`,
      ).toBeGreaterThan(-1);
      expect(
        lien,
        `sur /${slug}, le bloc d'entrée ne porte pas son lien : ce banc ne mesure plus rien`,
      ).toBeGreaterThan(-1);
      expect(
        condDansBloc < lien,
        `sur /${slug}, la condition du bloc est servie APRÈS son lien`,
      ).toBe(true);
    }
  });

  it("la phrase de l'autre langue n'y figure pas", () => {
    const autre = locale === "fr" ? PRODUCT_ACCESS_CONDITION.en : PRODUCT_ACCESS_CONDITION.fr;
    expect(page ?? "", `la phrase de l'autre langue est servie sur /${slug}`).not.toContain(autre);
  });
});
