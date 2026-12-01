/**
 * FONDATION MULTILINGUE — le registre de langues, et les gardes de copie par langue.
 *
 * Ce que ces tests protègent, et pourquoi ils existent avant toute traduction : seize fichiers de
 * `tests/` protègent la copie publique contre l'overclaim par motifs littéraux FRANÇAIS ou ANGLAIS.
 * Une page espagnole les franchirait tous — `garantizado`, `mejor`, `primero` ne correspondent à
 * aucun. Publier une langue de plus en l'état, c'est publier de la copie commerciale sans garde.
 *
 * Le test de complétude ci-dessous rend cela impossible en silence : déclarer une langue dans
 * `SITE_LOCALES` sans écrire ses motifs fait ROUGIR la CI, en nommant la langue.
 */
import { describe, expect, test } from "vitest";

import {
  DEFAULT_SITE_LOCALE,
  SITE_LOCALES,
  htmlLangOfPath,
  isSiteLocale,
  siteLocaleOfPath,
} from "@/lib/i18n/locales";
import { COPY_GUARDS, copyGuardHits, guardsFor, localesWithoutGuards } from "@/lib/i18n/copy-guards";

describe("registre des langues du site", () => {
  test("la liste déclarée est celle que le site sert, et rien n'y entre par déduction", () => {
    expect([...SITE_LOCALES]).toEqual(["fr", "en"]);
    expect(DEFAULT_SITE_LOCALE).toBe("fr");
    for (const l of SITE_LOCALES) expect(isSiteLocale(l)).toBe(true);
    // `es` n'est PAS déclaré : son ajout est une décision produit et de publication, pas un réglage.
    for (const refused of ["es", "de", "pt", "FR", "fr-FR", ""]) {
      expect(isSiteLocale(refused), refused).toBe(false);
    }
  });

  test("la langue vient du chemin, et d'un seul endroit", () => {
    expect(siteLocaleOfPath("/")).toBe("fr");
    expect(siteLocaleOfPath("/insights")).toBe("fr");
    expect(siteLocaleOfPath("/faq/mesure")).toBe("fr");
    expect(siteLocaleOfPath("/en")).toBe("en");
    expect(siteLocaleOfPath("/en/")).toBe("en");
    // Un premier segment inconnu décrit le site RÉEL : `/insights` est une page française, pas une
    // page dans une langue « insights ». Ce n'est pas un repli, c'est la règle d'aujourd'hui.
    expect(siteLocaleOfPath("/zz/quoi")).toBe("fr");
    expect(htmlLangOfPath("/en/anything")).toBe("en");
  });

  test("aucune négociation serveur n'est possible, et le module n'en suppose aucune", () => {
    // INV-1 (static-first) + output: "export" ⇒ pas de middleware, donc ni Accept-Language ni
    // headers(). Toute fonction du registre est PURE : elle ne prend que le chemin.
    expect(siteLocaleOfPath.length).toBe(1);
    expect(htmlLangOfPath.length).toBe(1);
  });
});

describe("gardes de copie par langue", () => {
  test("COMPLÉTUDE : toute langue déclarée a ses motifs interdits — sinon la CI rougit en la nommant", () => {
    expect(localesWithoutGuards(), "langue(s) déclarée(s) sans aucune garde de copie").toEqual([]);
    for (const l of SITE_LOCALES) {
      expect(COPY_GUARDS[l].length, `motifs pour « ${l} »`).toBeGreaterThan(0);
    }
  });

  test("chaque langue attrape l'overclaim DANS SA LANGUE", () => {
    expect(copyGuardHits("Un résultat garanti sur toutes les réponses.", "fr").map((h) => h.guardId))
      .toEqual(expect.arrayContaining(["guarantee", "exhaustive-answers"]));
    expect(copyGuardHits("Get cited automatically — the best tool.", "en").map((h) => h.guardId))
      .toEqual(expect.arrayContaining(["automatic-citation", "superlative-best"]));
  });

  test("LE DÉFAUT MESURÉ LE 01/12, et sa nuance : la couverture d'une autre langue est ACCIDENTELLE", () => {
    // Formulation d'abord écrite trop large, puis corrigée par ce test même : « un overclaim
    // espagnol passe toutes les gardes » est FAUX. Ce qui est vrai est plus intéressant.

    // (a) `garantizado` EST attrapé par la garde française `/garanti/i` — par accident de PRÉFIXE,
    //     pas par conception. Personne n'a écrit cette garde pour l'espagnol.
    expect(copyGuardHits("Resultado garantizado en todas las respuestas.", "fr").map((h) => h.guardId))
      .toContain("guarantee");

    // (b) L'accident couvre AUSSI les formes accentuées depuis que les deux côtés de la
    //     comparaison replient les accents — « garantía » est attrapé. Avant cette correction, il
    //     ne l'était pas : la couverture dépendait de l'accentuation, donc du hasard typographique.
    //     Elle reste ACCIDENTELLE et ne dispense d'aucune garde espagnole.
    expect(copyGuardHits("Ofrecemos una garantía de resultado.", "fr").map((h) => h.guardId))
      .toContain("guarantee");

    // (c) Les deux autres overclaims passent, en français comme en anglais.
    for (const phrase of ["La mejor herramienta del mercado.", "El primero en medir la presencia."]) {
      expect(copyGuardHits(phrase, "fr"), `fr aveugle à : ${phrase}`).toEqual([]);
      expect(copyGuardHits(phrase, "en"), `en aveugle à : ${phrase}`).toEqual([]);
    }

    // Ce qu'il faut retenir, et qui est pire qu'une absence : une garde qui attrape parfois une
    // autre langue donne l'ILLUSION d'une protection, sans en être une. C'est précisément pour cela
    // que la complétude par langue est un test, et non une relecture.
    expect([...SITE_LOCALES]).not.toContain("es");
  });

  test("les motifs indépendants de la langue s'appliquent à toutes", () => {
    for (const l of SITE_LOCALES) {
      const ids = guardsFor(l).map((g) => g.id);
      expect(ids, l).toEqual(expect.arrayContaining(["competitor-named", "absolute-rank"]));
    }
    expect(copyGuardHits("Mieux que Profound.", "fr").map((h) => h.guardId)).toContain("competitor-named");
    expect(copyGuardHits("Ranked nº 1 by users.", "en").map((h) => h.guardId)).toContain("absolute-rank");
  });

  test("LES ACCENTS NE CONTOURNENT PLUS UNE GARDE, dans les deux formes Unicode", () => {
    // Piège 1 — l'accent coupait la correspondance. `/garanti/i` manquait « garantía ».
    expect(copyGuardHits("Ofrecemos una garantía de resultado.", "fr").map((h) => h.guardId))
      .toContain("guarantee");

    // Piège 2, le plus grave : une lettre accentuée a DEUX formes Unicode, et une garde écrite avec
    // un accent était contournable en silence par un texte collé depuis une source décomposée.
    const precompose = "Résultat garanti";
    const decompose = "Re\u0301sultat garanti";
    expect(precompose === decompose, "les deux formes diffèrent bien en octets").toBe(false);
    for (const form of [precompose, decompose]) {
      expect(copyGuardHits(form, "fr").map((h) => h.guardId), JSON.stringify(form)).toContain("guarantee");
    }

    // Et le repli ne casse aucun motif à échappements ASCII : `absolute-rank` porte `\s?`.
    expect(copyGuardHits("Classé n° 1 du marché.", "fr").map((h) => h.guardId)).toContain("absolute-rank");
    expect(copyGuardHits("Ranked nº 1 by users.", "en").map((h) => h.guardId)).toContain("absolute-rank");
  });

  test("le faux positif est ASSUMÉ, pas corrigé — la doctrine du site le préfère au faux négatif", () => {
    // Replier élargit les correspondances. `copy-safety-rules.spec.md` §0 tranche : « le linter
    // préfère un faux positif (bloquer un texte sûr) à un faux négatif (laisser passer un
    // overclaim) ». Ce test épingle ce choix pour qu'on ne le « corrige » pas par inadvertance.
    expect(copyGuardHits("La mesure ne garantit pas une citation.", "fr").map((h) => h.guardId))
      .toContain("guarantee");
  });

  test("une copie conforme ne déclenche rien, et l'absence de déclenchement ne vaut pas publiable", () => {
    expect(copyGuardHits("TextOS mesure la présence de votre marque dans les réponses des assistants. La mesure ne garantit pas une citation.", "fr")
      .filter((h) => h.guardId !== "guarantee")).toEqual([]);
    // « ne garantit pas » contient « garanti » : le faux positif est ASSUMÉ par la doctrine du site,
    // qui préfère bloquer un texte sûr à laisser passer un overclaim (copy-safety-rules §0). C'est à
    // la surface appelante d'exempter la nuance obligatoire, comme `accueil-fr.test.ts` le fait déjà.
    expect(copyGuardHits("TextOS mesure la présence de votre marque.", "fr")).toEqual([]);
  });
});
