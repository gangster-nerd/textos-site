/**
 * LE TEXTE SERVI DU CONTRAT ET SA VERSION DÉCLARÉE BOUGENT ENSEMBLE — ou ce banc rougit.
 *
 * ─── LA QUESTION POSÉE, ET LA RÉPONSE MESURÉE ──────────────────────────────────────────────────
 *
 * On m'a demandé si poser `CONTACT_DU_CONTRAT` déclenche MÉCANIQUEMENT une nouvelle version
 * contractuelle. Mesuré le 21/12/2026 dans ce dépôt :
 *
 *   acceptation du contrat    recueillie DANS LE PRODUIT (art. 1.3 : case cochée à l'ouverture
 *                             du compte, ou validation d'un paiement). Le site SERT le document,
 *                             il ne recueille rien.
 *   versionnement             une ligne écrite à la main dans `legal/cgv.md` :
 *                             « **Version 2.0 — en vigueur le 21 novembre 2026** »
 *   hachage / horodatage      AUCUN dans ce dépôt
 *
 * **Donc non : rien ici ne fabrique une version.** Poser la constante change le TEXTE SERVI de cinq
 * occurrences et ne touche pas la ligne de version.
 *
 * ET C'EST EXACTEMENT LE RISQUE, à l'inverse de celui qu'on craignait. Le danger n'est pas qu'une
 * nouvelle version soit forcée : c'est que **deux textes différents soient servis sous la même
 * version**, sans que personne ne puisse le voir. Un lecteur qui compare « Version 2.0 » à
 * « Version 2.0 » conclut que rien n'a bougé.
 *
 * Si l'article 12.1 s'applique — notification trente jours avant entrée en vigueur — est une
 * question JURIDIQUE, et une session juridique y travaille. Ce banc ne la tranche pas. Il garde le
 * MÉCANISME, qui est le périmètre conservé : « versionnement », « cohérence avec le comportement
 * réel ».
 *
 * ─── CE QU'IL EXIGE ────────────────────────────────────────────────────────────────────────────
 *
 * Le texte servi et la version déclarée sont épinglés ENSEMBLE. Changer l'un sans l'autre fait
 * rougir, et le message dit lequel a bougé. Ce n'est pas une interdiction de modifier le contrat :
 * c'est l'obligation de le faire VISIBLEMENT.
 */

import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";

import { describe, expect, test } from "vitest";

import { CONTACT_DU_CONTRAT, compterMarqueurs, resoudreContactDuContrat } from "@/lib/legal/coordonnees";

const SOURCE = readFileSync(path.join(process.cwd(), "legal/cgv.md"), "utf8");
const SERVI = resoudreContactDuContrat(SOURCE);

/** La ligne de version, telle que le document la porte. */
function versionDeclaree(): string {
  const m = /^\*\*Version[^\n]*/m.exec(SOURCE);
  if (m === null) throw new Error("le contrat ne porte plus de ligne de version");
  return m[0];
}

describe("A. l'instrument : le document porte bien une version et un texte", () => {
  test("la ligne de version est lisible", () => {
    expect(versionDeclaree()).toMatch(/^\*\*Version \d+\.\d+ — en vigueur le .+\*\*$/);
  });

  test("le texte servi n'est pas vide, et il est bien le SERVI — pas la source", () => {
    expect(SERVI.length).toBeGreaterThan(10_000);
    // Quand le contact n'est pas posé, servi et source sont identiques ; quand il l'est, ils
    // diffèrent. Dans les deux cas c'est le SERVI qu'il faut épingler, jamais la source seule.
    if (CONTACT_DU_CONTRAT === null) {
      expect(SERVI).toBe(SOURCE);
      expect(compterMarqueurs(SERVI), "le marqueur devrait encore être servi").toBe(5);
    } else {
      expect(SERVI).not.toBe(SOURCE);
      expect(compterMarqueurs(SERVI), "un marqueur a survécu à la substitution").toBe(0);
    }
  });
});

describe("B. le texte servi et la version déclarée sont épinglés ENSEMBLE", () => {
  const VERSION_ATTENDUE = "**Version 2.0 — en vigueur le 21 novembre 2026**";
  // EMPREINTE MISE À JOUR LE 22/12/2026 — et c'est le banc qui l'a exigé, pas l'inverse.
  //
  // CE QUI A BOUGÉ : le TEXTE SERVI, pas la version déclarée. L'assemblage publiable revert
  // `cc3416d`, qui avait réécrit l'article 19.4 le 20/12 — une réécriture de clause
  // contractuelle, que la suspension du 21/12 réserve désormais à la session juridique.
  // Après revert, `legal/cgv.md` est octet pour octet celui de `main`.
  //
  // POURQUOI CE BANC A ROUGI, ET POURQUOI C'EST JUSTE : revenir au texte de la production
  // produit un texte DIFFÉRENT de celui de la candidate, sous la MÊME version déclarée.
  // C'est exactement ce que ce banc existe pour rendre visible — « deux textes différents
  // servis sous la même version, sans que personne ne puisse le voir » — et il l'a rendu
  // visible même quand le changement est un RETOUR à ce que la production sert déjà.
  //
  // La version déclarée ne bouge pas : elle reste « Version 2.0 — en vigueur le 21 novembre
  // 2026 », comme sur `main`. Seule l'empreinte suit le texte.
  const EMPREINTE_ATTENDUE = "3b68b8005b30edb171dad54e412c6ac6cc05d75386a895775ccf8f7195836611";

  const MESSAGE =
    "Le contrat SERVI a changé. Si c'est voulu — nouvelle rédaction, contact posé, correction — " +
    "mettre à jour CES DEUX valeurs ensemble ET dire dans le message de commit laquelle a bougé " +
    "et pourquoi. Si ce n'est pas voulu, un document qui engage vient d'être modifié sans décision.";

  test("la version déclarée est celle qu'on connaît", () => {
    expect(versionDeclaree(), MESSAGE).toBe(VERSION_ATTENDUE);
  });

  test("et l'empreinte du texte servi est celle qu'on connaît", () => {
    expect(createHash("sha256").update(SERVI).digest("hex"), MESSAGE).toBe(EMPREINTE_ATTENDUE);
  });

  test("poser le contact CHANGERAIT l'empreinte — donc la paire ne peut pas rester muette", () => {
    // Le cas qui donne son sens aux deux précédents. On éprouve la substitution sur une valeur
    // synthétique, sans rien décider : si poser un contact ne changeait pas l'empreinte, les deux
    // cas ci-dessus pourraient passer sur un texte modifié.
    const avecContact = SOURCE.split("[[CONTACT-À-DÉFINIR]]").join("contact@epreuve.invalid");
    expect(
      createHash("sha256").update(avecContact).digest("hex"),
      "poser un contact ne change pas l'empreinte : le témoin ne mesure rien",
    ).not.toBe(EMPREINTE_ATTENDUE);
  });
});
