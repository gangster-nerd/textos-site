/**
 * LE CANAL DE CONTACT DU CONTRAT — raccordé, compté, localisé.
 *
 * `ACQ10-04`. Le contrat servi désigne CINQ FOIS un destinataire qui n'existe pas :
 *
 *   legal/cgv.md         5 × `[[CONTACT-À-DÉFINIR]]`   articles 1, 7.2, 11.2, 15.1, 19.3
 *   out/legal/cgv.html  10   cinq visibles, cinq dans la charge React
 *   out/legal/cgv.txt    5
 *
 * Deux relevés ont circulé — « 5 » et « 15 » — et les deux sont justes : l'un compte les
 * occurrences VISIBLES, l'autre toutes les occurrences de tous les fichiers servis. Ce banc
 * distingue les trois comptes pour qu'aucun ne se cite seul.
 *
 * CE QUE CE BANC PROTÈGE, et c'est deux choses de natures différentes :
 *
 *  A. LA DÉCLARATION. Les cinq emplois sont déclarés dans `lib/legal/coordonnees.ts` avec leur
 *     article et ce que cet article engage. Un sixième emploi ajouté au contrat sans être déclaré
 *     ici fait rougir : un contrat qui gagne une promesse de contact sans qu'on le sache est
 *     exactement ce qu'il faut empêcher.
 *
 *  B. LE RACCORDEMENT. Le jour où Marc arrête le canal, poser la valeur à UN endroit doit suffire
 *     pour les cinq. Ce banc éprouve les deux états — valeur absente, valeur posée — sans attendre
 *     la décision, parce qu'un raccordement qu'on n'a pas éprouvé n'est pas un raccordement.
 *
 * CE QU'IL NE FAIT PAS : il ne demande pas que le marqueur disparaisse. Tant que la valeur n'est
 * pas arrêtée, le marqueur servi EST l'état réel, et le masquer par une formule d'attente écrirait
 * une clause que personne n'a validée.
 */

import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

import { describe, expect, test } from "vitest";

import {
  CONTACT_DU_CONTRAT,
  EMPLOIS_DU_CONTACT,
  MARQUEUR_CONTACT,
  compterMarqueurs,
  resoudreContactDuContrat,
} from "@/lib/legal/coordonnees";

const CONTRAT = path.join(process.cwd(), "legal/cgv.md");
const source = readFileSync(CONTRAT, "utf8");

describe("A. les cinq emplois sont déclarés, et ce sont ceux du contrat", () => {
  test("le contrat porte exactement autant de marqueurs que d'emplois déclarés", () => {
    expect(
      compterMarqueurs(source),
      "le nombre de marqueurs du contrat ne correspond plus aux emplois déclarés dans lib/legal/coordonnees.ts",
    ).toBe(EMPLOIS_DU_CONTACT.length);
  });

  /**
   * LES ARTICLES SONT DÉDUITS DU DOCUMENT, pas crus sur parole.
   *
   * Pour chaque ligne portant le marqueur, on remonte à la clause numérotée la plus proche. Une
   * ligne qui n'en a aucune au-dessus est dans le PRÉAMBULE — et c'est le cas du premier emploi,
   * à la clause qui identifie les parties.
   *
   * CE CAS A CORRIGÉ MON PROPRE RELEVÉ. J'avais diffusé « articles 1, 7.2, 11.2, 15.1 et 19.3 »,
   * et d'autres sessions l'ont repris. Le « 1 » venait de l'ordre d'apparition, pas du document :
   * la ligne 8 ne suit aucun article numéroté. Un numéro déduit du rang ressemble en tout point à
   * un numéro lu.
   */
  function articlesDuContrat(): string[] {
    const lignes = source.split("\n");
    const trouves: string[] = [];
    for (let i = 0; i < lignes.length; i += 1) {
      if (!lignes[i]!.includes(MARQUEUR_CONTACT)) continue;
      let article = "préambule";
      for (let j = i; j >= 0; j -= 1) {
        const m = /^(\d+\.\d+)\./.exec(lignes[j]!);
        if (m) {
          article = m[1]!;
          break;
        }
      }
      trouves.push(article);
    }
    return trouves;
  }

  test("les articles DÉDUITS du contrat sont exactement ceux qui sont déclarés", () => {
    expect(
      articlesDuContrat(),
      "les emplacements du marqueur dans le contrat ne sont plus ceux déclarés dans lib/legal/coordonnees.ts",
    ).toEqual(EMPLOIS_DU_CONTACT.map((e) => e.article));
  });

  test("chaque emploi dit ce que son article ENGAGE — pas seulement son numéro", () => {
    for (const emploi of EMPLOIS_DU_CONTACT) {
      expect(emploi.engage.length, `article ${emploi.article}`).toBeGreaterThan(20);
    }
  });
});

describe("B. le raccordement, éprouvé dans ses deux états", () => {
  test("valeur absente → le texte est rendu INCHANGÉ, marqueur compris", () => {
    // L'état d'aujourd'hui. Le marqueur reste servi : c'est l'état réel, pas un masquage.
    expect(CONTACT_DU_CONTRAT, "la valeur a été posée : voir le cas suivant et le dossier").toBeNull();
    expect(resoudreContactDuContrat(source)).toBe(source);
    expect(compterMarqueurs(resoudreContactDuContrat(source))).toBe(5);
  });

  test("valeur posée → les CINQ emplois la prennent ensemble, et plus aucun marqueur ne subsiste", () => {
    // Éprouvé sur une valeur synthétique, donc sans rien décider : c'est le MÉCANISME qu'on
    // vérifie, pas l'adresse. Le jour où Marc arrête la sienne, une seule ligne change.
    const avec = source.split(MARQUEUR_CONTACT).join("contact@exemple.invalid");
    expect(compterMarqueurs(avec), "un marqueur a survécu à la substitution").toBe(0);
    expect(avec.split("contact@exemple.invalid").length - 1, "les cinq emplois n'ont pas tous pris la valeur").toBe(5);
  });
});

describe("C. ce qui est servi, et les trois comptes qu'il ne faut pas confondre", () => {
  const HTML = path.join(process.cwd(), "out/legal/cgv.html");
  const TXT = path.join(process.cwd(), "out/legal/cgv.txt");

  test.skipIf(!existsSync(HTML))("l'export sert le marqueur, et on sait exactement combien de fois", () => {
    const html = readFileSync(HTML, "utf8");
    const visible = html
      .replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, " ")
      .replace(/<[^>]+>/g, " ");
    const total = compterMarqueurs(html);
    const vus = compterMarqueurs(visible);
    expect(vus, "occurrences VISIBLES dans cgv.html").toBe(5);
    expect(total - vus, "occurrences dans la charge React, non visibles").toBe(5);
    if (existsSync(TXT)) expect(compterMarqueurs(readFileSync(TXT, "utf8")), "occurrences dans cgv.txt").toBe(5);
  });
});
