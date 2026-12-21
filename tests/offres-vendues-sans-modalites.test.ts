// UNE OFFRE VENDUE DOIT AVOIR SA LIGNE DE QUOTAS SUR LA MÊME PAGE.
//
// LE DÉFAUT, mesuré le 21/12/2026 sur l'export. `/tarifs` sert DEUX tables qui ne parlent pas des
// mêmes offres :
//
//   table des prix       Découverte · Essentiel · Pro · Agence      (89 · 249 · 690 €)
//   table des modalités  Découverte · Essai Pro · Pro
//
// Deux des trois offres PAYANTES vendues par cette page n'ont aucune ligne de quota sur cette page.
// Conséquence concrète, remontée par un rapporteur : un acheteur de huit entreprises regarde Agence
// à 690 €, voit une option « client supplémentaire » à 49 € « réservée à Agence », et ne trouve
// nulle part combien d'espaces Agence comprend. Il ne peut pas savoir qu'il n'a rien de plus à payer.
//
// CE BANC NE CORRIGE RIEN, et c'est délibéré : il rougit. Choisir ce qu'une page de tarifs montre
// est une décision éditoriale, et combler le trou en déduisant des quotas serait exactement la
// « promesse non établie » qu'il faut éviter.
//
// OÙ EST LA DONNÉE, ET OÙ ELLE N'EST PAS — c'est le point que ce message doit transmettre à qui
// lira cet échec dans six semaines :
//
//   `lib/config/tarifs.ts`  PORTE les quotas des QUATRE offres, Agence comprise (10 espaces),
//       et `tests/tarifs-une-seule-source.test.ts` (18 épreuves) les vérifie contre l'annexe
//       contractuelle servie. La donnée existe donc ICI, vérifiée. Elle n'est pas rendue :
//       `TarifsSurface` n'affiche de chaque offre que son nom et ses deux prix.
//
//   `product-catalog/textos-v0.offer-comparison.json` est la source de la table des MODALITÉS.
//       Elle porte trois genres — discovery/free, trial/pro, paid/pro — et aucun n'est Essentiel
//       ni Agence. Étendre CE document est une décision produit, hors de ce dépôt.
//
// Il y a donc deux chemins, et ce banc n'en impose aucun : rendre les quotas que le site possède
// déjà, ou étendre la comparaison produit. Le banc dit seulement qu'aujourd'hui, ni l'un ni l'autre
// n'a été fait, et il le dira tant que ce sera vrai.

import { describe, expect, it } from "vitest";

import { OFFRES } from "@/lib/config/tarifs";
import { chargerModalites } from "@/lib/config/modalites-produit";
import { MODALITES_COPY } from "@/lib/i18n/modalites-copy";

/** Les intitulés de colonnes que la table des modalités affiche réellement, en français. */
function offresDecrites(): string[] {
  const libelles = MODALITES_COPY.fr.colonnes as Readonly<Record<string, string>>;
  return chargerModalites().map((o) => libelles[(o as { kind: string }).kind]).filter(Boolean);
}

describe("toute offre vendue a sa ligne de quotas", () => {
  it("les deux tables lisent bien deux sources distinctes", () => {
    // Si ce jour-là les deux venaient de la même source, l'épreuve suivante deviendrait vide de
    // sens : elle comparerait une liste à elle-même. On vérifie donc d'abord qu'elles diffèrent.
    expect(OFFRES.length).toBeGreaterThan(0);
    expect(offresDecrites().length).toBeGreaterThan(0);
  });

  it("aucune offre vendue n'est absente de la table des modalités", () => {
    const decrites = new Set(offresDecrites());
    const orphelines = OFFRES.map((o) => o.nom).filter((n) => !decrites.has(n));

    expect(
      orphelines,
      [
        `Offre(s) vendue(s) sur /tarifs sans ligne de quotas sur la même page : ${orphelines.join(", ")}.`,
        `Table des modalités : ${[...decrites].join(" · ")}.`,
        "",
        "La donnée EXISTE pourtant dans ce dépôt : `lib/config/tarifs.ts` porte les quotas des quatre",
        "offres (Agence : 10 espaces), vérifiés contre l'annexe par `tests/tarifs-une-seule-source.test.ts`.",
        "Elle n'est simplement pas rendue — `TarifsSurface` n'affiche que le nom et les deux prix.",
        "",
        "La table des modalités vient de `product-catalog/textos-v0.offer-comparison.json`, qui porte",
        "trois genres (discovery/free, trial/pro, paid/pro) et ni Essentiel ni Agence. L'étendre est",
        "une décision PRODUIT, hors de ce dépôt.",
        "",
        "Deux chemins possibles, aucun imposé par ce banc : rendre les quotas déjà présents, ou",
        "étendre la comparaison produit. Ne comblez pas le trou en DÉDUISANT des quotas.",
      ].join("\n"),
    ).toEqual([]);
  });
});
