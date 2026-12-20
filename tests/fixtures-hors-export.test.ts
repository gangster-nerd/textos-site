// LES FIXTURES DE CONFORMITÉ NE SONT PLUS EXPORTÉES — décision de Marc du 20/12/2026.
//
// CE QUE CETTE GARDE MESURE, et pourquoi elle porte sur l'EXPORT et non sur la source. Une
// assertion sur `generateStaticParams` lirait du code ; seul l'export dit ce qu'un visiteur peut
// atteindre. La question du 08/12 — « si ces pages n'ont pas à être publiques, le geste juste est
// de ne pas les exporter » — se vérifie sur `out/`, pas sur une intention déclarée.
//
// CE QUE LE RETRAIT DES PAGES GUÉRIT. Mesuré en ligne le 19/12 sur la production servie, les
// trois répondaient HTTP 200 avec :
//   - `quality-ledger:quality-ledger-rates-v1`, un identifiant interne, en texte visible ;
//   - « 84% panel completeness », un taux de complétude de panel ;
//   - « 0.42 authority-presence rate (dispersion 0.05) » ;
//   - le mot « draft », sur un document dont `publicationStatus` vaut `draft` ;
//   - un JSON-LD complet : auteur, `datePublished`, `dateModified`.
// Aucune directive `noindex` ne guérit cela : la directive règle l'indexation, pas la lecture.
//
// POURQUOI LA ROUTE A ÉTÉ SUPPRIMÉE ET NON NEUTRALISÉE. J'ai d'abord fait renvoyer un tableau
// vide à `generateStaticParams()`, pour garder la route câblée. LA CONSTRUCTION A REFUSÉ :
//     Page "/reference-preview/[slug]" is missing "generateStaticParams()" so it cannot be
//     used with "output: export" config.
// Next ne distingue pas « aucun paramètre » de « pas de fonction ». Sous `output: "export"`, une
// route dynamique qui ne produit aucune page n'est pas une route vide : c'est une erreur de
// construction. « Cesser d'exporter » voulait donc dire « retirer la route », et c'est le
// constructeur qui l'a tranché, pas moi.
//
// ÉPREUVE DE RETRAIT, à refaire si on touche à ceci. Rétablir
// `app/(en)/reference-preview/[slug]/page.tsx` depuis `5e25246`, puis reconstruire : les
// assertions ci-dessous doivent rougir, et l'export repasser de 28 à 31 pages.
// MESURÉ LE 20/12, par différence sur la liste des pages exportées : 31 → 28, et les trois
// fichiers retirés sont exactement les trois fixtures, aucun autre.
//
// CE QU'ELLE NE DIT PAS. Elle ne dit rien des fixtures elles-mêmes, qui restent le banc de
// conformité SURFACE_PASS et continuent d'être rendues par `tests/a2-reference-surface.test.tsx`
// et par les instantanés de `scripts/a2-render-snapshots.ts`. Elle ne dit rien du slug : un
// insight légitime du corpus porte le même, et l'assertion la plus large l'avait pris pour une
// fixture. Elle dit une seule chose : rien n'est servi sous le chemin de la route.

import { existsSync, readdirSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { listPreviewSlugs } from "@/lib/content-surface-engine/site-integration";

const OUT = path.join(process.cwd(), "out");
const ROUTE = path.join(OUT, "reference-preview");

describe("les fixtures de conformité ne sont pas servies", () => {
  // Témoin de non-vacuité : sans export, cette garde ne mesure rien et doit le dire, au lieu de
  // passer au vert sur un répertoire absent pour la mauvaise raison.
  function exigeUnExport(): void {
    expect(
      existsSync(OUT),
      "out/ est absent : cette garde porte sur l'EXPORT et n'a RIEN mesuré. Construire d'abord (`pnpm build`).",
    ).toBe(true);
    expect(
      readdirSync(OUT).some((f) => f.endsWith(".html")),
      "out/ ne contient aucune page : l'export a échoué, la garde n'a rien mesuré.",
    ).toBe(true);
  }

  it("le catalogue nomme toujours trois fixtures — sinon la garde surveille le vide", () => {
    expect(listPreviewSlugs()).toHaveLength(3);
  });

  it("aucun répertoire reference-preview dans l'export", () => {
    exigeUnExport();
    expect(
      existsSync(ROUTE),
      "out/reference-preview existe : les fixtures de conformité sont de nouveau servies.",
    ).toBe(false);
  });

  // L'ASSERTION PORTE SUR LE CHEMIN DE LA ROUTE, PAS SUR LE SLUG — et c'est une correction,
  // pas une précaution. La première version interdisait qu'AUCUNE page de l'export ne porte le
  // slug d'une fixture. Elle a rougi en mode aperçu, et pour la mauvaise raison :
  // `content/managed-corpus/no-affirmation-without-evidence.json` est un insight LÉGITIME qui
  // porte le même slug qu'une fixture, exporté en `insights/no-affirmation-without-evidence.html`.
  // Une garde ainsi écrite aurait bloqué une page que la décision de Marc ne vise pas.
  it("aucune page de l'export ne vit sous le chemin de la route", () => {
    exigeUnExport();
    const sousLaRoute = readdirSync(OUT, { recursive: true })
      .map(String)
      .filter((f) => f.endsWith(".html"))
      .filter((f) => f.split(path.sep)[0] === "reference-preview");
    expect(sousLaRoute, `pages servies sous la route : ${sousLaRoute.join(", ")}`).toEqual([]);
  });
});
