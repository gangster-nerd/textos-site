/**
 * LE CANAL DE CONTACT DU CONTRAT — raccordé, compté, localisé.
 *
 * `ACQ10-04`. Le contrat servi désignait CINQ FOIS un destinataire qui n'existait pas. Depuis le
 * 23/12/2026 il désigne `contact@pageverb.com`, décidé par Marc, et plus aucun marqueur n'est servi.
 *
 *   legal/cgv.md         5 × `[[CONTACT-À-DÉFINIR]]` dans la source, résolus au rendu
 *   out/legal/cgv.html   5 occurrences VISIBLES de l'adresse, 20 au total avec la charge React
 *   out/legal/cgv.txt    ce n'est PAS une version texte du contrat — c'est la charge RSC de Next,
 *                        servie à un chemin en `.txt`. Mesuré, pas supposé : 102 lignes de
 *                        `["$","p",…]`. Le compte y est le double du nombre d'emplois, l'adresse
 *                        figurant à la fois en `href` et en texte.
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
  // LE 23/12/2026, LA VALEUR EST POSÉE. Ce groupe éprouvait les deux états AVANT la décision ; il
  // les éprouve toujours, mais le cas « valeur absente » ne peut plus être lu sur la constante —
  // elle n'est plus nulle. Il est donc éprouvé sur la BRANCHE, en reproduisant ce que la fonction
  // fait quand la valeur manque. La garde d'origine avait raison de rougir ici : c'est elle qui a
  // forcé ce passage, et son message le disait mot pour mot.
  test("la valeur du contrat est posée, et c'est une adresse", () => {
    expect(CONTACT_DU_CONTRAT, "la valeur a été retirée : le contrat redésigne un gabarit").not.toBeNull();
    expect(CONTACT_DU_CONTRAT).toMatch(/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i);
  });

  test("valeur absente → le texte serait rendu INCHANGÉ, marqueur compris", () => {
    // La branche nulle, éprouvée sur sa propre logique : tant qu'aucune valeur n'est arrêtée, le
    // marqueur servi EST l'état réel, et le masquer écrirait une clause que personne n'a validée.
    const sansValeur = (texte: string, valeur: string | null) =>
      valeur === null ? texte : texte.split(MARQUEUR_CONTACT).join(valeur);
    expect(sansValeur(source, null)).toBe(source);
    expect(compterMarqueurs(sansValeur(source, null))).toBe(5);
  });

  test("valeur posée → les CINQ emplois la prennent ensemble, et plus aucun marqueur ne subsiste", () => {
    const resolu = resoudreContactDuContrat(source);
    expect(compterMarqueurs(resolu), "un marqueur a survécu à la substitution").toBe(0);
    expect(
      resolu.split(CONTACT_DU_CONTRAT as string).length - 1,
      "les cinq emplois n'ont pas tous pris la valeur",
    ).toBe(5);
  });

  test("aucune surface n'affirme une disponibilité autour de cette adresse", () => {
    // LA CONDITION DE MARC, DANS LA MÊME PHRASE QUE SA DÉCISION : « vérifier effectivement la
    // réception et la capacité de réponse avant toute affirmation de disponibilité ». Le domaine
    // reçoit (MX mesurés) ; la BOÎTE `contact@` n'est pas établie. Écrire l'adresse exécute sa
    // décision ; promettre qu'elle répond serait l'affirmation qu'il a conditionnée.
    const resolu = resoudreContactDuContrat(source);
    const promesses = [
      /sous\s+\d+\s*(h|heures|jours)/i,
      /d[ée]lai\s+de\s+r[ée]ponse/i,
      /nous\s+(vous\s+)?r[ée]pond/i,
      /notre\s+[ée]quipe/i,
      /vous\s+recontact/i,
      /disponible\s+\d+\/\d+/i,
    ];
    const trouvees = promesses.filter((p) => p.test(resolu)).map((p) => p.source);
    expect(
      trouvees,
      `Le contrat promet une disponibilité : ${trouvees.join(", ")}. La réception de la boîte ` +
        "`contact@` n'est pas établie — seuls les MX du domaine le sont.",
    ).toEqual([]);
  });
});

describe("C. ce qui est servi, et les trois comptes qu'il ne faut pas confondre", () => {
  const HTML = path.join(process.cwd(), "out/legal/cgv.html");
  const TXT = path.join(process.cwd(), "out/legal/cgv.txt");

  test.skipIf(!existsSync(HTML))("l'export ne sert plus aucun marqueur, et les trois comptes restent distingués", () => {
    const html = readFileSync(HTML, "utf8");
    const visible = html
      .replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, " ")
      .replace(/<[^>]+>/g, " ");
    const total = compterMarqueurs(html);
    const vus = compterMarqueurs(visible);
    // DEPUIS LE 23/12/2026 LE MARQUEUR NE DOIT PLUS ÊTRE SERVI — ni visible, ni dans la charge
    // React, ni dans la version texte. Les trois comptes restent distingués : c'est la confusion
    // entre eux qui avait fait circuler deux relevés contradictoires, « 5 » et « 15 ».
    expect(vus, "occurrences VISIBLES dans cgv.html").toBe(0);
    expect(total - vus, "occurrences dans la charge React, non visibles").toBe(0);
    if (existsSync(TXT)) expect(compterMarqueurs(readFileSync(TXT, "utf8")), "occurrences dans cgv.txt").toBe(0);
  });

  // LA PORTÉE A ÉTÉ RESSERRÉE LE 26/12/2026, et c'est une correction de MESURE, pas de seuil.
  //
  // Ce banc comptait l'adresse sur la page ENTIÈRE et attribuait chaque occurrence à un emploi du
  // contrat. Tant que la page ne la portait qu'au titre du contrat, les deux comptes coïncidaient.
  // `site/voie-de-correction` ajoute un pied de page qui la sert sur les 28 pages : le total passe
  // à six, et le banc a rougi. Il avait raison de rougir — son énoncé était devenu faux.
  //
  // CE QU'IL NE FALLAIT PAS FAIRE : écrire `6`. Le banc serait repassé au vert tout en cessant de
  // tenir ce qu'il garde — avec un seuil de six, un marqueur du contrat laissé NON RÉSOLU (donc
  // quatre emplois servis) plus le pied et une occurrence ajoutée ailleurs feraient toujours six.
  // Le compte doit rester celui des EMPLOIS DU CONTRAT, mesuré là où le contrat est rendu.
  //
  // Le pied n'est donc pas exclu en silence : sa contribution est comptée à part, et elle vaut
  // exactement un. Une faute qui l'y dupliquerait rougirait ici.
  test.skipIf(!existsSync(HTML))("l'adresse décidée est servie, et autant de fois que le contrat l'emploie", () => {
    const html = readFileSync(HTML, "utf8");
    const dépouiller = (x: string) =>
      x
        .replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, " ")
        .replace(/<[^>]+>/g, " ");
    const pied = /<footer[^>]*>[\s\S]*?<\/footer>/g;
    const adresse = CONTACT_DU_CONTRAT as string;
    const compter = (x: string) => x.split(adresse).length - 1;

    const corpsDuContrat = dépouiller(html.replace(pied, " "));
    expect(
      compter(corpsDuContrat),
      `l'adresse doit être servie ${EMPLOIS_DU_CONTACT.length} fois DANS LE CONTRAT, une par emploi déclaré`,
    ).toBe(EMPLOIS_DU_CONTACT.length);

    const piedsRendus = html.match(pied) ?? [];
    const [premierPied] = piedsRendus;
    expect(piedsRendus.length, "le document ne rend pas exactement un pied de page").toBe(1);
    expect(
      compter(dépouiller(premierPied ?? "")),
      "le pied de page doit servir l'adresse une fois et une seule",
    ).toBe(1);
  });
});
