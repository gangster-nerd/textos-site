import { existsSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { describe, expect, test } from "vitest";

import { documentSansReferencesInternes } from "@/lib/content-surface-engine/site-integration/ctc-review";

/**
 * Garde : aucune référence interne n'atteint l'EXPORT.
 *
 * ## Pourquoi cette garde a changé de source le 04/12/2026
 *
 * Sa première version dérivait ses jetons du paquet brut reçu — `content-document.json` et les cinq
 * autres. C'était la bonne forme contre le défaut d'alors : une liste de soupçons écrite à la main
 * n'avait vu que trois des cinq titres internes.
 *
 * Mais ces six fichiers bruts étaient commités dans ce dépôt **public**, ce qui était le défaut plus
 * grave. Ils en sont retirés ; la page lit une projection. La garde ne peut donc plus dériver ses
 * jetons d'eux, et les dériver de la projection ne prouverait rien : la projection est précisément
 * ce dont on a ôté les références.
 *
 * Elle mesure donc l'export DIRECTEMENT, par classes plutôt que par jetons connus : aucune suite
 * hexadécimale, aucun nom de dépôt privé dans la page rendue. **Ça ne dépend plus d'un fichier qui
 * ne doit pas exister**, et ça attrape aussi ce qu'un paquet futur apporterait sans que personne
 * l'ait prévu.
 *
 * L'exception des actifs publics est posée au disque, jamais déclarée : voir
 * `tests/ctc-runs-no-internal-reference.test.ts`, qui applique la même règle aux fichiers suivis.
 */

const EXPORT = path.join(process.cwd(), "out");
const PAGE = "reference-preview/how-an-ai-content-tool-should-read-your-sources.html";

function exigeExport(): void {
  if (!existsSync(EXPORT)) {
    throw new Error(
      "Cette garantie porte sur l'EXPORT STATIQUE et out/ est absent : elle n'a RIEN mesuré. " +
        "Lancez `pnpm verify:a3r`, qui construit avant de mesurer. Un test ignoré n'est pas une preuve.",
    );
  }
}

/**
 * Retire d'un contenu les chemins qui désignent un fichier RÉELLEMENT SERVI — sous `public/` ou
 * produit par la construction sous `out/` (polices, feuilles de style, fragments de script, dont
 * les noms portent des empreintes de contenu). Dans les deux cas la question est posée au disque :
 * ce chemin désigne-t-il un fichier que le visiteur peut déjà télécharger ? Une liste de préfixes
 * autorisés — `/_next/`, `/diagrams/` — protégerait les cas d'aujourd'hui et laisserait passer un
 * répertoire d'actifs ajouté demain.
 */
function contenuPrive(contenu: string): string {
  let reste = contenu;
  for (const m of contenu.matchAll(/["'(]([/][\w./-]+)["')]/g)) {
    const rel = m[1].replace(/^\//, "");
    const servi =
      existsSync(path.join(process.cwd(), "public", rel)) || existsSync(path.join(EXPORT, rel));
    if (servi) reste = reste.split(m[1]).join("");
  }
  return reste;
}

/** Le texte rendu de la page, sans les scripts ni la charge RSC. */
function pageRendue(): string {
  const brut = readFileSync(path.join(EXPORT, PAGE), "utf8");
  return brut.replace(/<script\b[\s\S]*?<\/script>/g, "");
}

describe("paquet CTC : aucune référence interne dans l'export", () => {
  test("l'instrument voit une empreinte de chaque largeur — sinon il ne prouve rien", () => {
    for (const jeton of ["a".repeat(40), "b".repeat(64), "7fb96fe"]) {
      expect(`x ${jeton} y`.match(/[0-9a-f]{7,}/g), `largeur ${jeton.length} invisible`).not.toBeNull();
    }
    // Et l'exemption ne blanchit que ce que le disque confirme.
    expect(contenuPrive('"/diagrams/ctc/aucun-fichier-ici-deadbeef99.svg"').match(/[0-9a-f]{7,}/g)).not.toBeNull();
  });

  test("la page de revue ne rend aucune empreinte ni nom de dépôt privé", () => {
    exigeExport();
    const prive = contenuPrive(pageRendue());
    const hex = prive.match(/[0-9a-f]{7,}/g) ?? [];
    expect(hex, `empreintes rendues : ${hex.slice(0, 8).join(", ")}`).toEqual([]);
    expect(prive.includes("textos-v0"), "la page nomme le dépôt privé").toBe(false);
  });

  test("aucune page de l'export ne nomme le dépôt privé", () => {
    exigeExport();
    const fautives: string[] = [];
    const parcours = (d: string): void => {
      for (const e of readdirSync(d, { withFileTypes: true })) {
        const p = path.join(d, e.name);
        if (e.isDirectory()) { if (e.name !== "_next") parcours(p); }
        else if (e.name.endsWith(".html") || e.name.endsWith(".txt")) {
          if (readFileSync(p, "utf8").includes("textos-v0")) fautives.push(path.relative(EXPORT, p));
        }
      }
    };
    parcours(EXPORT);
    expect(fautives, `pages nommant le dépôt privé :\n${fautives.join("\n")}`).toEqual([]);
  });

  test("le titre retenu reste DIT — la citation n'est pas effacée", () => {
    exigeExport();
    const n = (pageRendue().match(/Title withheld from this page/g) ?? []).length;
    // Cinq sources, rendues dans le corps ET dans la section des sources.
    expect(n, "les étiquettes de retrait ont disparu de la page").toBeGreaterThanOrEqual(5);
  });

  test("la réception refuse de construire si elle n'a retiré aucun titre", () => {
    const projection = JSON.parse(
      readFileSync(
        path.join(process.cwd(), "textos/runs/ctc-reading-cited-sources/projection.json"),
        "utf8",
      ),
    ) as { document: { body: { kind: string }[] } };
    const doc = projection.document;
    const sansSource = { ...doc, body: doc.body.filter((b) => b.kind !== "source") };

    type Doc = Parameters<typeof documentSansReferencesInternes>[0];
    expect(() => documentSansReferencesInternes(sansSource as Doc)).toThrow(/aucun titre de source retiré/);
    // Témoin positif : la MÊME fonction accepte le document réel.
    expect(() => documentSansReferencesInternes(doc as Doc)).not.toThrow();
  });
});
