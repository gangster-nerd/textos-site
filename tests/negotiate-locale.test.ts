// La négociation est la partie où l'on se trompe.
//
// Trois pièges, tous repris de `textos-v0:src/lib/i18n/request-locale.ts` (tronc
// cert/textos-v1-e2e-20261023 @ b4508864) : la région n'est pas la langue, `*` n'est pas une
// préférence, et une absence de verdict n'est pas un repli. Chaque piège a son test, et chacun
// vérifie AUSSI le cas qui passe — une garde dont on n'a vu qu'une branche n'est pas mesurée.

import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, test } from "vitest";

import { negotiateContentLocale } from "@/lib/i18n/negotiate";
import { CONTENT_LOCALES } from "@/lib/i18n/locales";

/**
 * Le CODE d'un fichier, commentaires retirés.
 *
 * Sans ça, ces gardes mesurent de la prose : la première version a échoué parce que le composant
 * DOCUMENTE qu'il n'emploie pas `localStorage`, et une recherche de sous-chaîne ne distingue pas
 * un commentaire d'un appel. C'est le même défaut qu'une heuristique lexicale qui compte les mots
 * d'un commentaire français comme du contenu : l'instrument doit être vérifié avant la chose
 * mesurée. Le retrait est approximatif — il ne tient pas compte des chaînes contenant `//` — ce
 * qui est sans effet ici et nommé plutôt que tu.
 */
function codeSansCommentaires(relative: string): string {
  const source = readFileSync(path.join(process.cwd(), relative), "utf8");
  return source.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/[^\n]*/g, "");
}

describe("négociation de la langue publiée", () => {
  test("l'ordre EST la préférence : la première langue publiée annoncée gagne", () => {
    expect(negotiateContentLocale(["en", "fr"])).toBe("en");
    expect(negotiateContentLocale(["fr", "en"])).toBe("fr");
  });

  test("DÉCISIF : la RÉGION n'est pas la langue — `en-GB` est de l'anglais", () => {
    // Refuser `en-GB` parce que la région diffère servirait du français à un Britannique.
    for (const tag of ["en-GB", "en-US", "EN-us", "en-150"]) {
      expect(negotiateContentLocale([tag]), tag).toBe("en");
    }
    for (const tag of ["fr-CA", "fr-BE", "FR-fr"]) {
      expect(negotiateContentLocale([tag]), tag).toBe("fr");
    }
  });

  test("DÉCISIF : une langue non publiée est SAUTÉE, pas convertie en repli", () => {
    // `de` n'est pas publié : on continue la liste au lieu de rendre la locale par défaut.
    expect(negotiateContentLocale(["de", "en"])).toBe("en");
    expect(negotiateContentLocale(["es-419", "de-AT", "fr-CA"])).toBe("fr");
    // Aucune langue publiée annoncée : pas de verdict. C'est `null`, jamais une locale choisie
    // par défaut — le repli appartient à l'appelant, qui sait ce qu'il sert déjà.
    expect(negotiateContentLocale(["de", "es", "it"])).toBeNull();
  });

  test("DÉCISIF : `*` n'est pas une préférence", () => {
    // `*` dit « n'importe laquelle ». En déduire une langue serait inventer un choix.
    expect(negotiateContentLocale(["*"])).toBeNull();
    expect(negotiateContentLocale(["*", "en"])).toBeNull();
    // Mais une préférence réelle ANNONCÉE AVANT `*` compte.
    expect(negotiateContentLocale(["en", "*"])).toBe("en");
  });

  test("une entrée absente, vide ou mal formée ne produit aucun verdict", () => {
    expect(negotiateContentLocale(null)).toBeNull();
    expect(negotiateContentLocale(undefined)).toBeNull();
    expect(negotiateContentLocale([])).toBeNull();
    expect(negotiateContentLocale(["", "   "])).toBeNull();
    expect(negotiateContentLocale([null as unknown as string, "en"])).toBe("en");
  });

  test("toute locale publiée est négociable — compare des ENSEMBLES, pas deux cas connus", () => {
    // Une troisième locale ajoutée à CONTENT_LOCALES sans être négociable échoue ici.
    for (const locale of CONTENT_LOCALES) {
      expect(negotiateContentLocale([locale]), locale).toBe(locale);
      expect(negotiateContentLocale([`${locale}-ZZ`]), `${locale}-ZZ`).toBe(locale);
    }
  });
});

describe("la suggestion ne mémorise rien", () => {
  test("DÉCISIF : aucun stockage, parce que /privacy l'affirme publiquement", () => {
    // `/privacy` dit, mot pour mot sur l'export : « no data is collected outside the
    // measurement-request form ». Mémoriser un rejet contredirait cette phrase. Même garde que
    // tests/measurement-request.test.ts:227 et tests/landing-attribution.test.ts:68.
    const source = codeSansCommentaires("components/site/LanguageSuggestion.tsx");
    for (const forbidden of ["localStorage", "sessionStorage", "document.cookie", "fetch(", "XMLHttpRequest"]) {
      expect(source, `LanguageSuggestion ne doit pas employer ${forbidden}`).not.toContain(forbidden);
    }
  });

  test("DÉCISIF : elle ne redirige pas — aucune écriture de location, aucun router.push", () => {
    const source = codeSansCommentaires("components/site/LanguageSuggestion.tsx");
    for (const forbidden of ["location.replace", "location.assign", "location.href =", "router.push", "router.replace", "redirect("]) {
      expect(source, `LanguageSuggestion ne doit pas rediriger (${forbidden})`).not.toContain(forbidden);
    }
  });
});
