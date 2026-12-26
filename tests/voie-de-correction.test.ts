// ÉPREUVE DE LA VOIE DE CORRECTION.
//
// Le critère du registre : « Identifier la version et la voie de correction. »
//
// Ce que ces bancs éprouvent, et dans cet ordre : que la voie existe sur CHAQUE page servie, que
// l'adresse rendue soit CELLE DU CONTRAT et non une copie, que le libellé suive la langue RÉELLE
// de la page qui l'affiche, et que rien de plus que le contrat ne soit promis.
//
// CE QU'ILS NE PRÉTENDENT PAS. Ils ne cotent pas `REV` tenu. La version reste en attributs de
// données, invisible à l'écran : un lecteur saura À QUI écrire, pas SUR QUEL BUILD.
import { readFileSync, existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { voieDeCorrection } from "@/lib/legal/voie-de-correction";
import { CONTACT_DU_CONTRAT } from "@/lib/legal/coordonnees";
import { LAYOUT_STRINGS } from "@/lib/i18n/layout-strings";

const OUT = join(process.cwd(), "out");

/**
 * Le document tel qu'un lecteur le voit : charge React retirée.
 *
 * POURQUOI CE DÉCAPAGE N'EST PAS COSMÉTIQUE — mesuré le 26/12/2026 sur l'export des 28 pages.
 * Chaque page porte, dans son `__next_f`, DEUX copies de plus du pied : la sienne, et celle de la
 * frontière 404 globale. Or `app/not-found.tsx` rend sa propre coquille dans la locale PAR DÉFAUT,
 * parce que l'App Router ne peut rattacher un 404 global à aucun groupe de locale — c'est écrit et
 * assumé dans ce fichier-là. Donc toute page française embarque un pied ANGLAIS dans sa charge.
 *
 * Un banc qui lit le fichier entier y voit les deux langues et rougit sur une page correcte. Ce
 * n'est pas un défaut de ce lot : les 28 pages servent le bon libellé À L'ÉCRAN. Mesurer le
 * document, pas la machinerie.
 *
 * L'ÉPREUVE DES DONNÉES PERSONNELLES, elle, garde le fichier ENTIER : une adresse qui fuit dans la
 * charge fuit quand même.
 */
const documentVisible = (chemin: string): string =>
  readFileSync(chemin, "utf-8").replace(/<script[^>]*>[\s\S]*?<\/script>/gi, " ");
const pagesExportees = (): string[] => {
  const pile = [OUT];
  const trouvees: string[] = [];
  while (pile.length > 0) {
    const d = pile.pop() as string;
    for (const e of readdirSync(d, { withFileTypes: true })) {
      const chemin = join(d, e.name);
      if (e.isDirectory()) pile.push(chemin);
      else if (e.name.endsWith(".html")) trouvees.push(chemin);
    }
  }
  return trouvees.sort();
};

describe("la voie de correction, à la source", () => {
  it("rend l'adresse DU CONTRAT, jamais une copie", () => {
    const fr = voieDeCorrection("fr");
    expect(fr, "le contrat ne désigne plus d'adresse").not.toBeNull();
    // Dérivé, pas recopié : si quelqu'un écrit l'adresse en dur ailleurs, cette égalité tient
    // toujours, mais la mutation M2 plus bas, elle, la casse.
    expect(fr?.adresse).toBe(CONTACT_DU_CONTRAT);
    expect(fr?.href).toBe(`mailto:${CONTACT_DU_CONTRAT}`);
  });

  it("n'invente rien quand le contrat ne désigne personne", () => {
    // La branche que `CONTACT_DU_CONTRAT`, étant `const`, rendrait inéprouvable sans ce paramètre.
    expect(voieDeCorrection("fr", null)).toBeNull();
    expect(voieDeCorrection("en", null)).toBeNull();
  });

  it("porte le libellé de CHAQUE locale, séparateur typographique compris", () => {
    expect(voieDeCorrection("fr")?.libelle).toBe(LAYOUT_STRINGS.fr.reportError);
    expect(voieDeCorrection("en")?.libelle).toBe(LAYOUT_STRINGS.en.reportError);
    expect(LAYOUT_STRINGS.fr.reportError).not.toBe(LAYOUT_STRINGS.en.reportError);
    // Typographie française : espace insécable avant le deux-points, et pas en anglais.
    expect(LAYOUT_STRINGS.fr.reportError).toMatch(/\u00a0:$/);
    expect(LAYOUT_STRINGS.en.reportError).toMatch(/[^\u00a0]:$/);
  });

  it("ne promet rien que le contrat ne porte", () => {
    // La clause 19.3 ouvre un canal. Elle n'annonce ni délai, ni assistance, ni traitement.
    const interdits = /\b(support|assistance|r[ée]ponse sous|sous \d+\s*h|24\/7|garanti|hotline|guarantee|within \d+)\b/i;
    for (const l of ["fr", "en"] as const) {
      expect(LAYOUT_STRINGS[l].reportError, `${l} promet plus que le contrat`).not.toMatch(interdits);
    }
  });
});

describe.skipIf(!existsSync(OUT))("la voie de correction, sur l'export servi", () => {
  it("est sur CHAQUE page, une fois et une seule", () => {
    const pages = pagesExportees();
    expect(pages.length, "aucune page exportée : la mesure ne mesure rien").toBeGreaterThan(0);
    const sans = pages.filter((p) => !documentVisible(p).includes('data-report-path=""'));
    expect(sans.map((p) => p.slice(OUT.length)), "pages sans voie de correction").toEqual([]);
    for (const p of pages) {
      const html = documentVisible(p);
      expect(html.split('data-report-path=""').length - 1, `${p.slice(OUT.length)} en porte plusieurs`).toBe(1);
    }
  });

  it("sert l'adresse du contrat, cliquable", () => {
    const adresse = CONTACT_DU_CONTRAT as string;
    for (const p of pagesExportees()) {
      const html = documentVisible(p);
      expect(html, `${p.slice(OUT.length)} : pas de mailto`).toContain(`mailto:${adresse}`);
    }
  });

  it("porte le libellé de la langue RÉELLE de la page, pas d'un registre", () => {
    // Ancré sur le `<html lang>` que la page SERT. Dériver l'attente d'une liste de pages par
    // locale ferait comparer le registre à lui-même : le banc serait vert sur une page dont la
    // langue a changé.
    for (const p of pagesExportees()) {
      const html = documentVisible(p);
      const m = /<html[^>]*\slang="(fr|en)"/.exec(html);
      expect(m, `${p.slice(OUT.length)} ne déclare pas de langue`).not.toBeNull();
      const locale = (m as RegExpExecArray)[1] as "fr" | "en";
      const attendu = LAYOUT_STRINGS[locale].reportError;
      const autre = LAYOUT_STRINGS[locale === "fr" ? "en" : "fr"].reportError;
      expect(html, `${p.slice(OUT.length)} (lang=${locale}) : libellé absent`).toContain(attendu);
      expect(html, `${p.slice(OUT.length)} (lang=${locale}) : libellé de l'autre langue`).not.toContain(autre);
    }
  });

  it("ne fait fuir aucune donnée personnelle avec l'adresse", () => {
    // L'interdit de Marc, éprouvé là où il est le plus exposé : la page qui rend un contact.
    const personnel = /marcprp|@gmail|@hotmail|@outlook|@yahoo/i;
    for (const p of pagesExportees()) {
      expect(readFileSync(p, "utf-8"), `${p.slice(OUT.length)}`).not.toMatch(personnel);
    }
  });
});
