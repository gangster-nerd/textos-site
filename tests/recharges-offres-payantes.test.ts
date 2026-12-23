// LES RECHARGES DISENT À QUELLES OFFRES ELLES SONT RÉSERVÉES.
//
// L'annexe contractuelle §5, verbatim :
//
//   « Les recharges sont réservées aux offres payantes. Elles ne sont pas proposées à l'offre
//     Découverte. »
//
// La page de tarifs servait les trois recharges avec leur prix et leur validité, et ne disait pas
// cette phrase. Un prospect sur Découverte y lisait qu'il peut recharger 1 000 unités de suivi
// pour 39 € — il ne le peut pas, ni sur la vitrine ni dans le produit
// (`ADD_ON_ELIGIBILITY` : `essentiel | pro | agence`).
//
// ## Ce que ce banc tient, et pourquoi chaque étage est nécessaire
//
//   A. l'annexe porte toujours la phrase        — sinon la restriction ne vient de nulle part
//   B. la page NOMME les offres éligibles        — sur les deux langues
//   C. Découverte n'y est PAS                    — c'est l'exclusion que l'annexe énonce
//   D. la liste est celle des offres PAYANTES    — ni plus, ni moins
//
// D est le moins évident : sans lui, écrire « Essentiel » seul passerait B et C tout en privant
// deux offres payantes de ce qu'elles ont le droit d'acheter. Une restriction trop large est une
// faute aussi, elle est simplement moins visible qu'une promesse trop large.

import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { OFFRES, OFFRES_PAYANTES } from "@/lib/config/tarifs";

const RACINE = process.cwd();
const ANNEXE = path.join(RACINE, "legal", "offres-et-tarifs.md");
const OUT = path.join(RACINE, "out");

const PAGES = [
  { fichier: "tarifs.html", url: "/tarifs", entete: "Réservé à" },
  { fichier: "pricing.html", url: "/pricing", entete: "Available for" },
] as const;

/** La ligne d'une recharge dans le tableau servi, cellules à plat. */
function ligneRecharge(fichier: string, nom: string): string[] {
  const html = readFileSync(path.join(OUT, fichier), "utf8");
  for (const table of html.match(/<table[\s\S]*?<\/table>/g) ?? []) {
    if (!table.includes("Pack Conquête")) continue;
    for (const tr of table.match(/<tr[^>]*>[\s\S]*?<\/tr>/g) ?? []) {
      const cellules = [...tr.matchAll(/<t[hd][^>]*>([\s\S]*?)<\/t[hd]>/g)].map((m) =>
        m[1].replace(/<[^>]+>/g, "").replace(/&nbsp;/g, " ").trim(),
      );
      if (cellules[0] === nom) return cellules;
    }
  }
  return [];
}

describe("A. la restriction vient bien du contrat", () => {
  it("l'annexe porte la phrase qui réserve les recharges", () => {
    expect(existsSync(ANNEXE)).toBe(true);
    const annexe = readFileSync(ANNEXE, "utf8");
    expect(annexe).toContain("réservées aux offres payantes");
    expect(annexe).toContain("ne sont pas proposées à l'offre Découverte");
  });
});

describe("B/C/D. la page le dit, dans les deux langues", () => {
  it.each(PAGES)("$url porte la colonne « $entete » DANS LE TABLEAU DES RECHARGES", ({ fichier, entete, url }) => {
    // CE CAS A ÉCHOUÉ SON ÉPREUVE DE RETRAIT, et la faute est la mienne : il lisait
    // `html.toContain(entete)` sur le DOCUMENT ENTIER. Or « Réservé à » y figure DEUX fois —
    // le tableau des options la porte déjà pour le client supplémentaire. Retirer la colonne du
    // tableau des recharges laissait donc le test vert, puisque l'autre occurrence suffisait.
    //
    // Un test dont la portée est plus large que son énoncé mesure autre chose que ce qu'il dit.
    // Il lit maintenant le tableau qui contient « Pack Conquête », et lui seul.
    const html = readFileSync(path.join(OUT, fichier), "utf8");
    const tableRecharges = (html.match(/<table[\s\S]*?<\/table>/g) ?? []).find((t) =>
      t.includes("Pack Conquête"),
    );
    expect(tableRecharges, `${url} : tableau des recharges introuvable`).toBeDefined();
    expect(tableRecharges).toContain(entete);
  });

  it.each(PAGES)("$url nomme les offres éligibles sur CHAQUE recharge", ({ fichier, url }) => {
    for (const nom of ["Suivi", "Contenus", "Pack Conquête"]) {
      const cellules = ligneRecharge(fichier, nom);
      expect(cellules.length, `${url} : ligne « ${nom} » introuvable`).toBeGreaterThan(0);
      const derniere = cellules[cellules.length - 1];
      for (const offre of OFFRES_PAYANTES) {
        expect(derniere, `${url} · ${nom} : « ${offre} » manque`).toContain(offre);
      }
    }
  });

  it.each(PAGES)("$url n'offre PAS les recharges à Découverte", ({ fichier, url }) => {
    const gratuites = OFFRES.filter((o) => o.prixMensuel === null).map((o) => o.nom);
    expect(gratuites.length, "aucune offre gratuite : le test ne mesure plus l'exclusion").toBe(1);
    for (const nom of ["Suivi", "Contenus", "Pack Conquête"]) {
      const cellules = ligneRecharge(fichier, nom);
      const derniere = cellules[cellules.length - 1];
      for (const gratuite of gratuites) {
        expect(
          derniere,
          `${url} · ${nom} : « ${gratuite} » est annoncée éligible alors que l'annexe l'exclut`,
        ).not.toContain(gratuite);
      }
    }
  });

  it("la liste dérivée est exactement celle des offres payantes", () => {
    // Sans ce cas, `OFFRES_PAYANTES` pourrait être écrite à la main et rester vraie aujourd'hui.
    const attendu = OFFRES.filter((o) => o.prixMensuel !== null).map((o) => o.nom);
    expect([...OFFRES_PAYANTES]).toEqual(attendu);
    expect(OFFRES_PAYANTES.length, "aucune offre payante : la colonne ne dirait plus rien").toBeGreaterThan(0);
  });
});
