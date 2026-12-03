// AUCUNE DONNÉE PERSONNELLE DANS LES PAGES LÉGALES, NI DANS CE QUI EST SERVI.
//
// Consigne de Marc, et c'est la deuxième fois dans la journée qu'une de ses données atteint ce
// dépôt. Cette garde existe pour qu'il n'y ait pas de troisième fois.
//
// ## Elle ne contient aucune donnée personnelle, et c'est une exigence de sa conception
//
// Les motifs sont construits par FORME — la forme d'une adresse de courriel, la forme d'un code
// postal — jamais par la chaîne cherchée. Écrire la valeur dans le test la publierait dans le dépôt
// public exactement comme le fichier qu'elle contrôle : un contrôle qui expose ce qu'il protège ne
// protège rien. La valeur de preuve est le COMPTE.
//
// ## Elle couvre le fichier ET le rendu
//
// `app/legal/cgv/page.tsx` lit `legal/cgv.md` à la construction, et l'export statique fige le
// résultat dans `out/`. Une correction du markdown qui laisserait l'ancienne valeur dans l'export
// n'aurait rien corrigé — c'est la raison d'être de la seconde moitié de ce fichier.

import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, test } from "vitest";

const RACINE = process.cwd();
const LEGAL = path.join(RACINE, "legal");
const OUT = path.join(RACINE, "out");

/** Forme d'une adresse de courriel. Construite, jamais une valeur. */
const COURRIEL = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;
/** Forme d'un code postal français : cinq chiffres isolés. */
const CODE_POSTAL = /(?<!\d)\d{5}(?!\d)/g;

/**
 * Domaines réservés à la documentation (RFC 2606). Une adresse d'exemple dans un document légal
 * est licite ; une adresse réelle ne l'est pas. L'allowlist porte sur le DOMAINE, pour qu'aucune
 * adresse ne soit jamais écrite ici.
 */
const DOMAINES_AUTORISES = ["example.com", "example.org", "example.net", "invalid"];

function fichiersDe(racine: string, extensions: readonly string[]): string[] {
  if (!existsSync(racine)) return [];
  return readdirSync(racine).flatMap((entree) => {
    const complet = path.join(racine, entree);
    if (statSync(complet).isDirectory()) return fichiersDe(complet, extensions);
    return extensions.some((e) => complet.endsWith(e)) ? [complet] : [];
  });
}

function courrielsNonAutorises(contenu: string): string[] {
  return (contenu.match(COURRIEL) ?? []).filter((adresse) => {
    const domaine = adresse.slice(adresse.indexOf("@") + 1).toLowerCase();
    return !DOMAINES_AUTORISES.some((autorise) => domaine === autorise || domaine.endsWith(`.${autorise}`));
  });
}

describe("les pages légales ne portent aucun moyen de contact personnel", () => {
  const fichiers = fichiersDe(LEGAL, [".md", ".mdx", ".txt", ".html"]);

  test("legal/ contient bien des documents — sinon cette garde ne garde rien", () => {
    expect(fichiers.length).toBeGreaterThan(0);
  });

  test("DÉCISIF : aucune adresse de courriel hors domaines réservés à la documentation", () => {
    for (const fichier of fichiers) {
      const trouvees = courrielsNonAutorises(readFileSync(fichier, "utf8"));
      // Le message donne le COMPTE et le fichier, jamais l'adresse.
      expect(
        trouvees.length,
        `${path.relative(RACINE, fichier)} : ${trouvees.length} adresse(s) de courriel non réservée(s)`,
      ).toBe(0);
    }
  });

  test("le code postal restant est EXACTEMENT celui d'une décision en attente", () => {
    // PIN, pas approbation. Une seule séquence de cinq chiffres subsiste dans `legal/` : le code
    // postal de la clause d'identification de l'Éditeur. Retirer un moyen de contact d'une page
    // légale est une DÉCISION DE PUBLICATION, qui appartient à Marc et non à cette garde — donc
    // elle ne l'efface pas et ne prétend pas que tout est propre.
    //
    // Ce que le pin fait quand même : il refuse toute adresse SUPPLÉMENTAIRE, et il force la mise
    // à jour de ce test le jour où la décision est rendue. Un `toBeLessThanOrEqual` accepterait le
    // statu quo en silence ; `toBe` oblige à revenir ici.
    const total = fichiers.reduce(
      (somme, fichier) => somme + (readFileSync(fichier, "utf8").match(CODE_POSTAL) ?? []).length,
      0,
    );
    expect(total, `séquences de 5 chiffres dans legal/ : ${total}`).toBe(1);
  });
});

describe("ce qui est SERVI n'en porte pas davantage", () => {
  // Convention de tests/a2r-exact-render-parity.test.ts:7 — si `out/` manque, le test ÉCHOUE
  // explicitement. Une garantie sur le rendu qui s'ignore faute de construction ne garantit rien,
  // et c'est la faute que ce dépôt a corrigée trois fois aujourd'hui.
  function exigeExport(): void {
    if (!existsSync(OUT)) {
      throw new Error(
        "Cette garantie porte sur l'EXPORT et out/ est absent : elle n'a RIEN mesuré. " +
          "Lancez `pnpm verify:a3r`, qui construit avant de mesurer.",
      );
    }
  }

  test("DÉCISIF : aucune adresse de courriel non réservée dans l'export", () => {
    exigeExport();
    const pages = fichiersDe(OUT, [".html", ".txt", ".json"]);
    expect(pages.length).toBeGreaterThan(0);
    const porteurs: string[] = [];
    for (const page of pages) {
      const trouvees = courrielsNonAutorises(readFileSync(page, "utf8"));
      if (trouvees.length > 0) porteurs.push(`${path.relative(OUT, page)} (${trouvees.length})`);
    }
    expect(porteurs, `fichiers exportés portant une adresse non réservée : ${porteurs.join(", ")}`).toEqual([]);
  });
});
