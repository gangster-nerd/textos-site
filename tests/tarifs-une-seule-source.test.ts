import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import type { Offre } from "../lib/config/tarifs";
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

// ───────────────────────────────────────────────────────────────────────────────────────────────
// E. LE TABLEAU §1 DE L'ANNEXE, LU COMME UN TABLEAU
//
// CE QUI N'ALLAIT PAS, mesuré le 23/12/2026. Ce groupe ancrait DEUX chaînes par `toContain` sur la
// prose — `suiviParMois` et `contenusLivres` — et laissait libre `espacesDeMesure`. Or c'est
// `espacesDeMesure` qui est SERVI : les deux autres ne sortent sur aucune page. La garde vérifiait
// ce qui ne sort pas et laissait passer ce qui sort.
//
// Personne n'a fauté : « 1 », « 3 », « 10 » sont trop génériques pour qu'un `toContain` sur de la
// prose veuille dire quoi que ce soit — n'importe quel « 1 » de n'importe quelle phrase l'aurait
// satisfait. Le défaut n'est pas dans le choix des champs, il est dans l'INSTRUMENT.
//
// CE QUI LE REMPLACE. Le tableau §1 est lu COMME un tableau : son en-tête donne les quatre offres
// dans leur ordre, chaque ligne donne un libellé et quatre cellules. Chaque champ de `OFFRES` est
// alors comparé à SA cellule, désignée par le nom de l'offre et le libellé de la ligne. Un « 1 »
// ne peut plus être satisfait par le « 1 » d'une autre ligne, ni d'une autre colonne.
//
// LE SENS INVERSE EST TENU AUSSI : une ligne que l'annexe ajouterait et que `OFFRES` ne porterait
// pas fait rougir. Une surface qui tairait un quota parce qu'il est nouveau est le défaut que ce
// dépôt corrige ailleurs ; ici il devient visible.

/** Une cellule du tableau §1, nettoyée de l'emphase Markdown. */
function cellule(brut: string): string {
  return brut.replace(/\*\*/g, "").replace(/\s+/g, " ").trim();
}

interface TableauAnnexe {
  /** Les offres, dans l'ordre des colonnes. */
  readonly offres: readonly string[];
  /** Libellé de ligne → cellule, par nom d'offre. */
  readonly lignes: ReadonlyMap<string, ReadonlyMap<string, string>>;
}

/**
 * Le tableau de la section « 1. Les offres principales », et lui seul : l'annexe en porte
 * plusieurs (options, recharges, moteurs, versions), et prendre « le premier tableau du
 * document » serait un ancrage qui se déplace au premier ajout de section.
 */
function tableauDesOffres(): TableauAnnexe {
  const debut = ANNEXE.indexOf("## 1. Les offres principales");
  expect(debut, "la section « 1. Les offres principales » n'existe plus dans l'annexe").toBeGreaterThan(-1);
  const suite = ANNEXE.indexOf("\n## ", debut + 1);
  const section = ANNEXE.slice(debut, suite === -1 ? undefined : suite);

  const brutes = section
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l.startsWith("|"));
  expect(brutes.length, "aucun tableau dans la section 1 de l'annexe").toBeGreaterThan(3);

  const cellulesDe = (l: string): string[] => l.split("|").slice(1, -1).map(cellule);

  const offres = cellulesDe(brutes[0]).slice(1);
  const lignes = new Map<string, Map<string, string>>();
  // brutes[1] est le séparateur `|---|---|…`
  for (const brute of brutes.slice(2)) {
    const cells = cellulesDe(brute);
    const libelle = cells[0];
    const parOffre = new Map<string, string>();
    offres.forEach((nom, i) => parOffre.set(nom, cells[i + 1] ?? ""));
    lignes.set(libelle, parOffre);
  }
  return { offres, lignes };
}

const TABLEAU = tableauDesOffres();

/** Libellé de ligne de l'annexe → champ de `OFFRES` qui doit le porter. */
const CHAMPS: ReadonlyArray<readonly [string, (o: Offre) => string]> = [
  ["Suivi, par mois", (o) => o.suiviParMois],
  ["Contenus livrés", (o) => o.contenusLivres],
  ["Espaces de mesure", (o) => o.espacesDeMesure],
  ["Clés API actives", (o) => o.clesApiActives],
  ["Réobservation planifiée", (o) => o.reobservation],
];

describe("E. l'instrument lit vraiment le tableau §1", () => {
  it("y trouve les quatre offres, dans l'ordre de la donnée", () => {
    expect(TABLEAU.offres).toEqual(OFFRES.map((o) => o.nom));
  });

  it("y trouve une ligne par libellé attendu, et la ligne des prix", () => {
    for (const [libelle] of CHAMPS) {
      expect(TABLEAU.lignes.has(libelle), `ligne absente du tableau §1 : « ${libelle} »`).toBe(true);
    }
    expect(TABLEAU.lignes.has("Prix mensuel")).toBe(true);
  });

  it("sait reconnaître une cellule quand on lui en donne une", () => {
    expect(TABLEAU.lignes.get("Clés API actives")?.get("Agence")).toBe("25");
    expect(TABLEAU.lignes.get("Réobservation planifiée")?.get("Découverte")).toBe(
      "une photo tous les 15 jours",
    );
  });
});

describe("E bis. chaque quota de la donnée est SA cellule de l'annexe", () => {
  for (const offre of OFFRES) {
    for (const [libelle, lire] of CHAMPS) {
      it(`${offre.nom} — ${libelle}`, () => {
        expect(
          lire(offre),
          `« ${libelle} » de ${offre.nom} ne vaut pas ce que le tableau §1 de l'annexe écrit dans ` +
            `cette cellule. La donnée doit suivre l'annexe, jamais l'inverse.`,
        ).toBe(TABLEAU.lignes.get(libelle)?.get(offre.nom));
      });
    }
  }
});

describe("E ter. aucune ligne de l'annexe n'est tue par la donnée", () => {
  it("chaque ligne du tableau §1 est portée par un champ de `OFFRES`", () => {
    // « Prix mensuel » est porté par `prixMensuel` et vérifié par les groupes B, C et D, qui lisent
    // les montants en euros ; il n'entre pas dans `CHAMPS`, qui ne porte que des chaînes.
    const portees = new Set<string>([...CHAMPS.map(([l]) => l), "Prix mensuel"]);
    const tues = [...TABLEAU.lignes.keys()].filter((l) => l !== "" && !portees.has(l));
    expect(
      tues,
      `L'annexe porte une ou des lignes que \`lib/config/tarifs.ts\` ne déclare pas : ` +
        `${tues.join(", ")}. Ajouter le champ, l'ancrer dans \`CHAMPS\`, et décider où il se sert.`,
    ).toEqual([]);
  });
});
