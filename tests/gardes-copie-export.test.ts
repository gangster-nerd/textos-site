/**
 * LES GARDES DE COPIE, APPLIQUÉES À LA COPIE SERVIE — le sujet qui manquait.
 *
 * LE DÉFAUT QUE CE BANC CORRIGE, mesuré le 20/12/2026.
 *
 * `lib/i18n/copy-guards.ts` déclarait les motifs d'overclaim par langue, avec le repli des accents,
 * la table de complétude et l'arbitrage faux positif / faux négatif. Son seul consommateur était son
 * propre banc, qui l'appliquait à des chaînes ÉCRITES DANS LE BANC :
 *
 *     copyGuardHits("Un résultat garanti sur toutes les réponses.", "fr")
 *
 * Autrement dit, la déclaration n'avait AUCUN SUJET. Elle démontrait que la fonction marche, jamais
 * que le site la respecte. Pendant ce temps `tests/accueil-fr.test.ts` recopiait six motifs à la
 * main et les appliquait au TEXTE SOURCE d'un seul fichier.
 *
 * DEUX CONSÉQUENCES, MESURÉES, PAS SUPPOSÉES :
 *
 *  1. LA DIVERGENCE. La copie manuelle portait `/n°\s?1/i` ; la déclaration porte
 *     `/n°\s?1|nº\s?1|no\.\s?1|#\s?1/i`. « nº 1 » (ordinal masculin U+00BA), « no. 1 » et « #1 »
 *     passaient. La copie manuelle ne repliait pas les accents, donc `/toutes les réponses/i` était
 *     contournable par un texte collé en forme décomposée.
 *
 *  2. LE SUJET TROP ÉTROIT. La garde lisait `app/(fr)/page.tsx` et lui seul. Huit chaînes servies
 *     sur l'accueil français viennent d'ailleurs — trois de `lib/i18n/layout-strings.ts`, cinq de
 *     `lib/i18n/fr-homepage.ts`, dont les libellés des capacités, qui sont de la copie commerciale :
 *     « Mesure de la présence d'autorité », « Part de citation directe »… Un superlatif écrit là
 *     était servi sans être vu.
 *
 * ───────────────────────────────────────────────────────────────────────────────────────────────
 * POURQUOI LES DEUX ACCUEILS, ET PAS TOUT L'EXPORT.
 *
 * Sonde du 20/12/2026, gardes déclarées appliquées au texte visible des 42 pages exportées :
 *
 *     pages touchées        21 sur 42
 *     superlative-first     12   « the first step », « the first sentence »…
 *     client-outcome        11   « revenue » dans une explication
 *     guarantee              9   « does not guarantee », et la garantie LÉGALE des CGV
 *     competitor-named       1   un article nommant quatre outils du marché
 *
 * Presque tout cela est licite : un article éditorial explique, une annexe contractuelle doit parler
 * de garantie légale. Une garde qui rougit sur la moitié des pages pour des emplois légitimes se
 * fait désarmer, et une garde désarmée est pire qu'absente. **Le périmètre des surfaces régies est
 * une décision éditoriale, et elle n'est pas prise.** Ce banc ne la prend pas : il couvre les deux
 * surfaces dont la copie est COMMERCIALE par construction et dont le périmètre n'est pas discutable,
 * les deux accueils. Le reste est un dossier pour Marc, pas une garde que je me donne le droit
 * d'écrire.
 *
 * Le hit `competitor-named` est à part : il est servi, indexé, et la règle déclarée l'interdit. Il
 * est porté au dossier et pas tranché ici.
 *
 * ÉPREUVE DE RETRAIT, mesurée : « nº 1 » injecté dans `lib/i18n/fr-homepage.ts` — un fichier que
 * l'ancienne garde ne lisait pas, avec un caractère que son motif ne portait pas — puis export
 * reconstruit. Ce banc rougit en nommant la garde et le texte ; l'ancienne liste recopiée passait.
 */

import { readFileSync } from "node:fs";
import path from "node:path";

import { describe, expect, test } from "vitest";

import { copyGuardReport, REQUIRED_NUANCES } from "@/lib/i18n/copy-guards";
import type { ContentLocale } from "@/lib/i18n/locales";

const RACINE = path.join(process.cwd(), "out");

/** Le texte VISIBLE : ni script, ni style, ni balise. C'est ce qu'un lecteur et un moteur lisent. */
function texteVisible(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&#x27;|&apos;/g, "'")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&[a-z]+;|&#\d+;/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

const ACCUEILS: readonly { readonly fichier: string; readonly locale: ContentLocale }[] = [
  { fichier: "index.html", locale: "fr" },
  { fichier: "en.html", locale: "en" },
];

describe("A. l'instrument, avant ce qu'il mesure", () => {
  test("les deux accueils sont exportés et portent de la copie — sinon ce banc ne mesure rien", () => {
    for (const { fichier } of ACCUEILS) {
      const texte = texteVisible(readFileSync(path.join(RACINE, fichier), "utf8"));
      expect(texte.length, `${fichier} : texte visible`).toBeGreaterThan(800);
    }
  });

  test("le banc lit la copie que l'ancienne garde NE POUVAIT PAS lire", () => {
    // La preuve que le sujet s'est élargi, et non seulement déplacé : ces libellés viennent de
    // `lib/i18n/fr-homepage.ts`, jamais ouvert par la garde au niveau de la source. S'ils cessaient
    // d'être servis, ce cas rougit — et le banc cesserait d'attester l'élargissement.
    const texte = texteVisible(readFileSync(path.join(RACINE, "index.html"), "utf8"));
    const source = readFileSync(path.join(process.cwd(), "app", "(fr)", "page.tsx"), "utf8");
    const horsSource = [
      "Mesure de la présence d'autorité",
      "Part de citation directe",
      "Part de mention indirecte",
    ];
    for (const libelle of horsSource) {
      expect(texte, `« ${libelle} » n'est plus servi sur l'accueil`).toContain(libelle);
      expect(source, `« ${libelle} » est désormais dans la source : ce cas ne prouve plus rien`).not.toContain(libelle);
    }
  });
});

describe("B. la copie servie des deux accueils respecte la déclaration unique", () => {
  for (const { fichier, locale } of ACCUEILS) {
    test(`${fichier} [${locale}] n'enfreint aucune garde et porte ses nuances obligatoires`, () => {
      const texte = texteVisible(readFileSync(path.join(RACINE, fichier), "utf8"));
      const { hits, missingNuances } = copyGuardReport(texte, locale);
      expect(
        hits.map((h) => `${h.guardId} : « ${h.matched} » — ${h.reason}`),
        `${fichier} sert une copie qu'aucune mesure n'étaye`,
      ).toEqual([]);
      expect(
        missingNuances.map((n) => `${n.phrase} — ${n.why}`),
        `${fichier} a perdu une nuance obligatoire : la garde correspondante ne protège plus rien`,
      ).toEqual([]);
    });
  }

  test("chaque langue servie a au moins une nuance obligatoire déclarée", () => {
    // Sans ce cas, retirer `REQUIRED_NUANCES` d'une langue rendrait le cas ci-dessus vert et muet.
    for (const { fichier, locale } of ACCUEILS) {
      expect((REQUIRED_NUANCES[locale] ?? []).length, `${fichier} [${locale}]`).toBeGreaterThan(0);
    }
  });
});
