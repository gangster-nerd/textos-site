// La négociation est la partie où l'on se trompe.
//
// Trois pièges, tous repris de `textos-v0:src/lib/i18n/request-locale.ts` (tronc
// cert/textos-v1-e2e-20261023 @ b4508864) : la région n'est pas la langue, `*` n'est pas une
// préférence, et une absence de verdict n'est pas un repli. Chaque piège a son test, et chacun
// vérifie AUSSI le cas qui passe — une garde dont on n'a vu qu'une branche n'est pas mesurée.

import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, test } from "vitest";

import { negotiateContentLocale, suggestionFor } from "@/lib/i18n/negotiate";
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

// LA DÉCISION d'afficher une suggestion.
//
// Elle vivait dans le composant, et une mutation l'a prise en défaut : retirer le test « la langue
// préférée est déjà celle de la page » ne faisait rougir AUCUN des six cas de l'attestation
// navigateur, parce que `alternatesFor` ne renvoie jamais la locale courante — le second test
// suffisait sur un montage juste. Le premier protège du montage FAUTIF, qu'aucun des six
// n'exerçait. Une décision mesurée seulement par ses effets n'est mesurée que pour les cas qu'on a
// pensé à monter.
describe("la décision d'afficher une suggestion", () => {
  test("elle propose la contrepartie quand la langue préférée diffère et existe", () => {
    expect(suggestionFor({ pageLocale: "fr", currentUrl: "/", declared: ["en-GB"] })).toEqual({ locale: "en", url: "/en" });
    expect(suggestionFor({ pageLocale: "en", currentUrl: "/en", declared: ["fr-CA"] })).toEqual({ locale: "fr", url: "/" });
  });

  test("rien quand la page est DÉJÀ dans la langue préférée", () => {
    expect(suggestionFor({ pageLocale: "fr", currentUrl: "/", declared: ["fr-FR"] })).toBeNull();
    expect(suggestionFor({ pageLocale: "en", currentUrl: "/en", declared: ["en-US"] })).toBeNull();
  });

  test("DÉCISIF : un montage FAUTIF ne propose pas la page qu'on lit déjà", () => {
    // `/` est française. La déclarer anglaise ferait trouver une contrepartie `en` et proposerait
    // `/en` à un anglophone en lui disant que « cette page » existe en anglais — alors qu'il la
    // lit. C'est le seul cas que le test « préférée === page » attrape, et aucun montage du site
    // ne l'exerce : il est ici parce qu'une protection qu'on ne mesure pas n'en est pas une.
    expect(suggestionFor({ pageLocale: "en", currentUrl: "/", declared: ["en-GB"] })).toBeNull();
    expect(suggestionFor({ pageLocale: "fr", currentUrl: "/en", declared: ["fr-FR"] })).toBeNull();
  });

  test("rien quand la page n'a AUCUNE contrepartie, même pour le bon navigateur", () => {
    expect(suggestionFor({ pageLocale: "fr", currentUrl: "/legal", declared: ["en-GB"] })).toBeNull();
    expect(suggestionFor({ pageLocale: "fr", currentUrl: "/inexistante", declared: ["en-GB"] })).toBeNull();
  });

  test("rien quand aucune langue publiée n'est annoncée — pas de repli déguisé", () => {
    expect(suggestionFor({ pageLocale: "fr", currentUrl: "/", declared: ["de-DE", "es-ES"] })).toBeNull();
    expect(suggestionFor({ pageLocale: "fr", currentUrl: "/", declared: ["*"] })).toBeNull();
    expect(suggestionFor({ pageLocale: "fr", currentUrl: "/", declared: null })).toBeNull();
  });
});
