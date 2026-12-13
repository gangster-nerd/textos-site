import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import {
  MOIS_FACTURES_PAR_AN,
  OFFRES,
  OPTION_CLIENT_SUPPLEMENTAIRE,
  RECHARGES,
  prixAnnuel,
} from "../lib/config/tarifs";

// UNE SEULE SOURCE DE PRIX DANS CE DÉPÔT.
//
// Deux surfaces publient les mêmes montants : l'annexe contractuelle, rendue VERBATIM depuis
// `legal/offres-et-tarifs.md`, et la page de présentation, construite depuis `lib/config/tarifs.ts`.
// Deux surfaces qui portent le même fait divergent — c'est la classe de défaut fermée les
// 08 et 12/12/2026 sur l'indexabilité, et elle vaut ici autant.
//
// Cette garde compare, elle ne dérive pas. L'annexe ne peut pas être calculée : son propre
// en-tête l'exige — « un document qui engage ne doit pas pouvoir différer selon le moment où il
// est lu ». C'est donc la DONNÉE qui doit suivre l'annexe, et cette garde rougit sinon.
//
// Et l'autorité de référence n'est NI l'une NI l'autre : c'est le catalogue codé du produit
// (`AGENTS.md` F4). Si les deux surfaces s'accordent et divergent du catalogue, cette garde
// restera verte — elle ne peut pas voir l'autre dépôt. C'est une limite, elle est écrite, et
// `lib/config/tarifs.ts` dit quoi faire dans ce cas : signaler, pas réconcilier.

const ANNEXE = readFileSync("legal/offres-et-tarifs.md", "utf-8");

/**
 * L'annexe pour y chercher une PHRASE : espaces normalisés et emphase retirée.
 *
 * Le Markdown coupe ses lignes à 100 colonnes, donc une phrase du document rendu n'existe pas
 * telle quelle dans le fichier — `**dix mois facturés pour douze mois de\nservice**` est écrit
 * sur deux lignes. Chercher la phrase rendue dans la source la fait manquer, et la garde rougit
 * pour une raison de mise en forme au lieu d'un fait. Mesuré en l'écrivant.
 */
const ANNEXE_PROSE = ANNEXE.replace(/\*\*/g, "").replace(/\s+/g, " ");

/** Les montants en euros que l'annexe ÉCRIT, dans son ordre d'apparition. */
function montantsDeLAnnexe(): number[] {
  return [...ANNEXE.matchAll(/\*\*(\d[\d   ]*)\s*€\*\*/g)].map((m) =>
    Number(m[1].replace(/[  \s]/g, "")),
  );
}

describe("A. l'instrument lit vraiment l'annexe", () => {
  it("trouve le document contractuel", () => {
    expect(ANNEXE.length).toBeGreaterThan(2000);
    expect(ANNEXE).toContain("Annexe « Offres et tarifs »");
  });

  it("y trouve des montants en gras", () => {
    // Témoin d'anti-vacuité : sans lui, un changement de mise en forme rendrait la garde
    // silencieusement verte sur zéro montant comparé.
    expect(montantsDeLAnnexe().length).toBeGreaterThanOrEqual(7);
  });

  it("sait reconnaître un montant quand on lui en donne un", () => {
    expect([...`| **89 €** |`.matchAll(/\*\*(\d[\d   ]*)\s*€\*\*/g)].length).toBe(1);
  });
});

describe("B. chaque prix de la donnée est écrit dans l'annexe", () => {
  for (const offre of OFFRES) {
    if (offre.prixMensuel === null) continue;
    it(`${offre.nom} — ${offre.prixMensuel} € par mois`, () => {
      expect(
        montantsDeLAnnexe(),
        `le prix mensuel de ${offre.nom} ne figure pas dans l'annexe contractuelle : la page de ` +
          `présentation annoncerait un montant que le contrat ne porte pas.`,
      ).toContain(offre.prixMensuel);
    });
  }

  for (const recharge of RECHARGES) {
    it(`recharge ${recharge.nom} — ${recharge.prix} €`, () => {
      expect(montantsDeLAnnexe()).toContain(recharge.prix);
    });
  }

  it(`option client supplémentaire — ${OPTION_CLIENT_SUPPLEMENTAIRE.prixMensuel} € et ${OPTION_CLIENT_SUPPLEMENTAIRE.prixAnnuel} €`, () => {
    const m = montantsDeLAnnexe();
    expect(m).toContain(OPTION_CLIENT_SUPPLEMENTAIRE.prixMensuel);
    expect(m).toContain(OPTION_CLIENT_SUPPLEMENTAIRE.prixAnnuel);
  });
});

describe("C. la donnée n'invente aucun montant que l'annexe ne porte pas", () => {
  it("tout montant de la donnée figure dans l'annexe", () => {
    const annexe = new Set(montantsDeLAnnexe());
    const donnee = [
      ...OFFRES.map((o) => o.prixMensuel),
      ...RECHARGES.map((r) => r.prix),
      OPTION_CLIENT_SUPPLEMENTAIRE.prixMensuel,
      OPTION_CLIENT_SUPPLEMENTAIRE.prixAnnuel,
    ].filter((v): v is number => v !== null);
    const inventes = donnee.filter((v) => !annexe.has(v));
    expect(inventes, `montants absents de l'annexe : ${inventes.join(", ")}`).toEqual([]);
  });
});

describe("D. le facteur annuel est celui que l'annexe énonce, et elle le démontre", () => {
  it("l'annexe énonce « dix mois facturés pour douze mois de service »", () => {
    expect(ANNEXE_PROSE).toContain("dix mois facturés pour douze mois de service");
  });

  it("l'option du contrat démontre le facteur avec ses propres chiffres", () => {
    // 49 € par mois, 490 € par an : le facteur n'est pas supposé, il est écrit deux fois.
    expect(
      OPTION_CLIENT_SUPPLEMENTAIRE.prixMensuel * MOIS_FACTURES_PAR_AN,
      "le facteur dérivé ne reproduit pas le seul prix annuel que l'annexe écrit : alors la " +
        "dérivation des prix annuels des offres n'est pas fondée sur le contrat.",
    ).toBe(OPTION_CLIENT_SUPPLEMENTAIRE.prixAnnuel);
  });

  it("les prix annuels dérivés suivent ce facteur, et l'offre gratuite n'en a pas", () => {
    for (const offre of OFFRES) {
      const annuel = prixAnnuel(offre);
      if (offre.prixMensuel === null) expect(annuel).toBeNull();
      else expect(annuel).toBe(offre.prixMensuel * MOIS_FACTURES_PAR_AN);
    }
  });
});

describe("E. les quotas de la donnée sont ceux de l'annexe", () => {
  for (const offre of OFFRES) {
    it(`${offre.nom} — suivi et contenus`, () => {
      expect(ANNEXE_PROSE).toContain(offre.suiviParMois);
      expect(ANNEXE_PROSE).toContain(offre.contenusLivres);
    });
  }
});
