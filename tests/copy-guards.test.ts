/**
 * GARDES DE COPIE PAR LANGUE, et le contournement par forme Unicode.
 *
 * ─── PROVENANCE ────────────────────────────────────────────────────────────────────────────────
 * Les cas de ce fichier sont REPRIS de `tests/i18n-foundation.test.ts` de la branche
 * `site/langue-racine-et-registre-20261201` @ `cf0618da` (commits `96761e5` et `cf0618d`). Le
 * défaut, sa nuance et l'arbitrage sont de cette branche, pas de moi.
 *
 * ÉCARTÉ de sa version : les cas portant sur `siteLocaleOfPath` / `htmlLangOfPath` et sur
 * `DEFAULT_SITE_LOCALE = "fr"`. Ils vérifient une règle « la langue vient du CHEMIN, le français
 * est la racine » que la mesure de l'export contredit (voir la fiche de réconciliation). Les
 * reprendre aurait importé une classification fausse avec un correctif juste.
 * ───────────────────────────────────────────────────────────────────────────────────────────────
 */
import { describe, expect, test } from "vitest";

import { COPY_GUARDS, copyGuardHits, guardsFor, localesWithoutGuards } from "@/lib/i18n/copy-guards";
import { CONTENT_LOCALES } from "@/lib/i18n/locales";

describe("gardes de copie par langue", () => {
  test("COMPLÉTUDE : toute langue déclarée a ses motifs — sinon la CI rougit en la nommant", () => {
    expect(localesWithoutGuards(), "langue(s) déclarée(s) sans aucune garde de copie").toEqual([]);
    for (const l of CONTENT_LOCALES) {
      expect(COPY_GUARDS[l].length, `motifs pour « ${l} »`).toBeGreaterThan(0);
    }
  });

  test("chaque langue attrape l'overclaim DANS SA LANGUE", () => {
    expect(copyGuardHits("Un résultat garanti sur toutes les réponses.", "fr").map((h) => h.guardId))
      .toEqual(expect.arrayContaining(["guarantee", "exhaustive-answers"]));
    expect(copyGuardHits("Get cited automatically — the best tool.", "en").map((h) => h.guardId))
      .toEqual(expect.arrayContaining(["automatic-citation", "superlative-best"]));
  });

  test("la couverture d'une AUTRE langue est accidentelle, et c'est pire qu'une absence", () => {
    // `garantizado` est attrapé par `/garanti/i` — par accident de PRÉFIXE, pas par conception.
    expect(copyGuardHits("Resultado garantizado en todas las respuestas.", "fr").map((h) => h.guardId))
      .toContain("guarantee");
    // Mais les deux autres overclaims espagnols passent, en français comme en anglais.
    for (const phrase of ["La mejor herramienta del mercado.", "El primero en medir la presencia."]) {
      expect(copyGuardHits(phrase, "fr"), `fr aveugle à : ${phrase}`).toEqual([]);
      expect(copyGuardHits(phrase, "en"), `en aveugle à : ${phrase}`).toEqual([]);
    }
    // Une garde qui attrape PARFOIS une autre langue donne l'ILLUSION d'une protection. C'est
    // pour cela que la complétude par langue est un test, et non une relecture.
    expect([...CONTENT_LOCALES]).not.toContain("es");
  });

  test("les motifs indépendants de la langue s'appliquent à toutes", () => {
    for (const l of CONTENT_LOCALES) {
      expect(guardsFor(l).map((g) => g.id), l)
        .toEqual(expect.arrayContaining(["competitor-named", "absolute-rank"]));
    }
    expect(copyGuardHits("Mieux que Profound.", "fr").map((h) => h.guardId)).toContain("competitor-named");
    expect(copyGuardHits("Ranked nº 1 by users.", "en").map((h) => h.guardId)).toContain("absolute-rank");
  });

  test("LES ACCENTS NE CONTOURNENT PLUS UNE GARDE, dans les deux formes Unicode", () => {
    // Piège 1 — l'accent coupait la correspondance : `/garanti/i` manquait « garantía ».
    expect(copyGuardHits("Ofrecemos una garantía de resultado.", "fr").map((h) => h.guardId))
      .toContain("guarantee");

    // Piège 2, le plus grave — une lettre accentuée a DEUX formes Unicode, et une garde écrite
    // avec un accent était contournable EN SILENCE par un texte collé depuis une source décomposée.
    // Annotés `string` : sinon TypeScript compare deux types littéraux, les juge disjoints et
    // refuse la comparaison — alors que son résultat (false) EST la mesure.
    //
    // Et la forme décomposée est écrite en ÉCHAPPEMENT, pas en caractère brut : un éditeur ou un
    // outil qui normaliserait ce fichier en NFC remplacerait le caractère combinant, et le test
    // cesserait d’éprouver le cas décomposé — en silence, en restant vert. Même famille de défaut.
    const precompose: string = "R\u00e9sultat garanti";
    const decompose: string = "Re\u0301sultat garanti";
    expect(precompose === decompose, "les deux formes diffèrent bien en octets").toBe(false);
    for (const form of [precompose, decompose]) {
      expect(copyGuardHits(form, "fr").map((h) => h.guardId), JSON.stringify(form)).toContain("guarantee");
    }

    // Le repli ne casse aucun motif à échappements ASCII : `absolute-rank` porte `\s?`.
    expect(copyGuardHits("Classé n° 1 du marché.", "fr").map((h) => h.guardId)).toContain("absolute-rank");
  });

  test("le faux positif est ASSUMÉ, pas corrigé — la doctrine du site le préfère au faux négatif", () => {
    // `copy-safety-rules.spec.md` §0 : « le linter préfère un faux positif (bloquer un texte sûr)
    // à un faux négatif (laisser passer un overclaim) ». Épinglé pour qu'on ne le « corrige » pas.
    expect(copyGuardHits("La mesure ne garantit pas une citation.", "fr").map((h) => h.guardId))
      .toContain("guarantee");
    expect(copyGuardHits("TextOS mesure la présence de votre marque.", "fr")).toEqual([]);
  });
});

describe("le détecteur de langue souffrait du MÊME défaut, et il est corrigé", () => {
  test("une phrase française décomposée marque autant que précomposée", async () => {
    const { detectContentLanguage } = await import("@/lib/i18n/detect-content-language");
    const pre: string =
      "Les mesures sont très précises après chaque observation, et cette méthode ne garantit pas que les réponses soient complètes.";
    const dec: string = pre.normalize("NFD");
    expect(pre === dec, "les deux formes diffèrent bien en octets").toBe(false);
    const vp = detectContentLanguage(pre);
    const vd = detectContentLanguage(dec);
    // Avant le repli : 11 marqueurs précomposé, 9 décomposé. `très`, `précises`, `après`,
    // `méthode` échappaient. La marge tenait ICI ; elle ne tiendrait pas sur un texte court.
    expect(vd.markers.fr, "le décomposé doit marquer autant").toBe(vp.markers.fr);
    expect(vd.locale).toBe("fr");
    expect(vp.locale).toBe("fr");
  });
});
