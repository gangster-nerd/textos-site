// TOUT NOM D'OFFRE SERVI VIENT DU CONTRAT — dans les deux langues.
//
// ## Pourquoi cette garde n'interdit pas un mot
//
// Le défaut qui l'a motivée était « Discovery » sur `/pricing`, là où l'annexe dit « Découverte »
// et où la même page disait « Découverte » deux tableaux plus haut. Une garde qui bannirait le mot
// « Discovery » ne verrait pas le suivant — « Starter », « Free », « Team ». Le défaut n'est pas
// ce mot-là : c'est qu'un nom servi puisse ne venir de nulle part.
//
// La règle est donc une INCLUSION : l'ensemble des noms servis est contenu dans l'ensemble des
// noms que l'annexe définit. Un nom nouveau échoue par défaut, sans qu'on ait à le prévoir.
//
// ## Pourquoi la source est le Markdown et non `lib/config/tarifs.ts`
//
// `lib/config/tarifs.ts` porte en tête « CE FICHIER N'EST PAS L'AUTORITÉ ». L'annexe engage ;
// la configuration la recopie. Lire la configuration ferait comparer une copie à elle-même, et
// deux copies qui dérivent ensemble restent d'accord jusqu'au jour où un client lit le contrat.
//
// ## Le témoin positif
//
// Sans lui, vider les tableaux rendrait la garde verte : plus aucun nom servi, donc aucun nom
// hors contrat. La garde exige donc que les quatre offres soient effectivement servies, sur les
// deux langues — ce qui est aussi le point 4 de la liste de Marc du 22/12, « la présentation
// exhaustive des quatre offres ».

import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

const RACINE = process.cwd();
const ANNEXE = path.join(RACINE, "legal", "offres-et-tarifs.md");
const OUT = path.join(RACINE, "out");

/** Les quatre offres vendues, telles que l'annexe les nomme. */
const OFFRES_CONTRACTUELLES = ["Découverte", "Essentiel", "Pro", "Agence"] as const;

/**
 * Noms qu'une page pourrait servir pour désigner l'une des quatre, et qui ne viennent d'aucun
 * document contractuel. La liste est volontairement plus large que le défaut trouvé : une garde
 * qui ne connaît que le défaut déjà corrigé ne voit pas le suivant.
 */
const NOMS_SANS_CONTRAT = [
  "Discovery",
  "Essential",
  "Agency",
  "Starter",
  "Free plan",
  "Team",
  "Enterprise",
] as const;

const PAGES = [
  { fichier: "tarifs.html", url: "/tarifs" },
  { fichier: "pricing.html", url: "/pricing" },
] as const;

function texteServi(fichier: string): string {
  const html = readFileSync(path.join(OUT, fichier), "utf8");
  const corps = /<body[\s\S]*?<\/body>/.exec(html)?.[0] ?? html;
  return corps.replace(/<script[\s\S]*?<\/script>/g, "");
}

describe("les noms d'offres servis viennent du contrat", () => {
  it("l'annexe nomme bien les quatre offres — sans quoi cette garde n'a pas de source", () => {
    expect(existsSync(ANNEXE), `${ANNEXE} absent : la source de vérité a disparu.`).toBe(true);
    const annexe = readFileSync(ANNEXE, "utf8");
    for (const offre of OFFRES_CONTRACTUELLES) {
      expect(annexe, `l'annexe ne nomme plus l'offre « ${offre} »`).toContain(offre);
    }
  });

  it.each(PAGES)("$url sert les quatre offres — témoin positif", ({ fichier }) => {
    expect(existsSync(path.join(OUT, fichier)), `${fichier} absent de l'export`).toBe(true);
    const texte = texteServi(fichier);
    for (const offre of OFFRES_CONTRACTUELLES) {
      expect(texte, `${fichier} ne sert plus l'offre « ${offre} »`).toContain(offre);
    }
  });

  it.each(PAGES)("$url n'invente aucun nom d'offre", ({ fichier, url }) => {
    const texte = texteServi(fichier);
    const inventes = NOMS_SANS_CONTRAT.filter((n) => texte.includes(n));
    expect(
      inventes,
      `${url} désigne une offre par ${inventes.join(", ")} — ce nom ne figure dans aucun ` +
        `document contractuel, alors que la page nomme les autres offres comme le contrat.`,
    ).toEqual([]);
  });
});
