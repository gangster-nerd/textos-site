import { describe, expect, test } from "vitest";

import { CONTENT_LOCALES, contentLocaleDuTag, isContentLocale } from "@/lib/i18n/locales";

/**
 * `contentLocaleDuTag` lit l'axe LANGUE d'une étiquette BCP 47. Ce test existe surtout pour
 * verrouiller la limite doctrinale : la fonction projette, elle n'ouvre rien.
 */
describe("contentLocaleDuTag — projeter n'est pas ouvrir une locale", () => {
  test("une étiquette à région rend la langue qu'elle DÉCLARE déjà", () => {
    expect(contentLocaleDuTag("en-US")).toBe("en");
    expect(contentLocaleDuTag("fr-CA")).toBe("fr");
    expect(contentLocaleDuTag("EN-us")).toBe("en");
    expect(contentLocaleDuTag("  fr-BE  ")).toBe("fr");
  });

  test("une étiquette sans région passe inchangée", () => {
    for (const locale of CONTENT_LOCALES) expect(contentLocaleDuTag(locale)).toBe(locale);
  });

  test("LA PORTE RESTE FERMÉE : une langue hors table ne devient pas publiable", () => {
    // C'est l'assertion qui compte. Si un jour elle tombe, c'est qu'une locale s'est ouverte sans
    // décision — exactement ce que `CONTENT_LOCALES` interdit.
    for (const tag of ["es", "es-ES", "de-DE", "pt-BR", "it", "zz-ZZ"]) {
      expect(contentLocaleDuTag(tag), `${tag} ne doit ouvrir aucune locale`).toBeNull();
    }
  });

  test("ce qui n'est pas une étiquette ne rend rien", () => {
    for (const valeur of ["", "   ", "*", "-", "-fr", null, undefined, 42, {}, ["fr"]]) {
      expect(contentLocaleDuTag(valeur)).toBeNull();
    }
  });

  test("témoin : la projection est STRICTEMENT plus permissive que la table, et rien de plus", () => {
    // Tout ce qu'`isContentLocale` accepte, la projection l'accepte.
    for (const locale of CONTENT_LOCALES) {
      expect(isContentLocale(locale)).toBe(true);
      expect(contentLocaleDuTag(locale)).toBe(locale);
    }
    // Et tout ce que la projection rend est DANS la table — jamais une valeur inventée.
    for (const tag of ["en-US", "fr-CA", "en", "fr", "es-ES", "de", ""]) {
      const r = contentLocaleDuTag(tag);
      if (r !== null) expect(CONTENT_LOCALES).toContain(r);
    }
  });
});
