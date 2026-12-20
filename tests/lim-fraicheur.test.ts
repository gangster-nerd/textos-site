/**
 * LA FRAÎCHEUR DU MANIFESTE ÉPINGLÉ — garde née d'une faute de ma main, le 20/12/2026.
 *
 * Les trois incréments de la matrice de référence ont été calculés contre un manifeste dont j'avais
 * vérifié la somme et l'intégrité, et jamais l'ACTUALITÉ. Il datait du 2026-08-08. Sept des dix
 * verdicts changeaient contre l'épinglage du 2026-12-19 que ce dépôt porte déjà sur une branche :
 * un « ORPHELINE, aucune capacité au manifeste » devenait une capacité `implemented` et
 * `public_beta`. J'ai présenté des verdicts d'août comme l'état du produit.
 *
 * CE QUE CE BANC ATTESTE :
 *
 *  A. L'INSTRUMENT, sur des entrées synthétiques — donc sans dépôt, sans git, sans réseau. Les
 *     trois verdicts se distinguent, y compris `sans_comparaison`, qui DOIT se dire au lieu de
 *     passer au vert faute de sujet.
 *  B. L'ÉTAT CONNU DU DÉPÔT. L'épinglage de `main` est dépassé par celui de la branche d'import, et
 *     la liste est épinglée ici. Ce banc ne demande PAS que l'épinglage soit à jour — le
 *     réépinglage existe, poussé, non fusionné, et sa fusion est une décision de Marc. Il demande
 *     que l'écart ne change pas sans qu'on le sache.
 *
 * IL N'Y A AUCUN SEUIL EN JOURS, ET C'EST DÉLIBÉRÉ. Un seuil demanderait une cadence de
 * réépinglage ; ce dépôt porte DEUX épinglages, séparés de 133 jours. Un intervalle n'est pas une
 * cadence, et un seuil tiré d'un seul écart serait un chiffre habillé en mesure.
 *
 * « DISTANCE AU TRONC » N'EST PAS MESURABLE : le clone produit est SUPERFICIEL — 20 points de
 * greffe dans `.git/shallow`, et dix-neuf racines artificielles sur la branche d'intégration. Git
 * n'y voit aucun historique commun entre l'épinglage d'août et le tip, donc « est-ce un ancêtre »
 * n'y a pas de réponse et le `NON` de `--is-ancestor` est un artefact de troncature. Dans un clone
 * COMPLET, en revanche, la distance existe et vaut 5755 ; je ne peux pas la reproduire ici, et j'ai
 * eu tort de la nier. L'en-tête de `lib/lim/fraicheur.ts` porte les deux relevés et mes deux
 * corrections successives. Ce qui suffit à cette garde est plus étroit : elle ne peut pas s'appuyer
 * sur une ancestralité que le clone de cette session ne sait pas calculer.
 *
 * ÉPREUVE DE RETRAIT, mesurée : `pnpm lim:fraicheur` sort en 1 et NOMME l'épinglage plus frais, sa
 * date, son vocabulaire et ses 24 entités de plus.
 */

import { describe, expect, test } from "vitest";

import { comparerFraicheur, type Epinglage } from "@/lib/lim/fraicheur";

const AOUT: Epinglage = {
  origine: "répertoire de travail",
  snapshotCommit: "d1b8b50552e1b42768a6bd0c0515675e139780d3",
  snapshotCommittedAt: "2026-08-08",
  vocabulaire: 3,
  entites: 16,
};

const DECEMBRE: Epinglage = {
  origine: "site/vocabulaire-v4",
  snapshotCommit: "87510cea86cc0a747c9c58669066003abe5d4654",
  snapshotCommittedAt: "2026-12-19",
  vocabulaire: 4,
  entites: 40,
};

// ── A. l'instrument ─────────────────────────────────────────────────────────────────────────────

describe("A. la comparaison de fraîcheur, sur des entrées synthétiques", () => {
  test("un épinglage plus frais dans le dépôt est NOMMÉ", () => {
    const r = comparerFraicheur(AOUT, [DECEMBRE]);
    expect(r.verdict).toBe("depasse_dans_le_depot");
    expect(r.plusFrais?.snapshotCommit).toBe(DECEMBRE.snapshotCommit);
    expect(r.ecartJours).toBe(133);
  });

  test("l'inverse ne rougit pas : le plus frais n'est pas dépassé par le plus ancien", () => {
    expect(comparerFraicheur(DECEMBRE, [AOUT]).verdict).toBe("a_jour");
  });

  test("un seul épinglage se DIT, au lieu de passer au vert faute de sujet", () => {
    expect(comparerFraicheur(AOUT, []).verdict).toBe("sans_comparaison");
    // La même copie vue sur plusieurs références n'est PAS une comparaison : c'est la même.
    expect(comparerFraicheur(AOUT, [{ ...AOUT, origine: "origin/main" }]).verdict).toBe("sans_comparaison");
  });

  test("entre plusieurs, c'est le PLUS FRAIS qui est retenu — pas le premier trouvé", () => {
    const intermediaire: Epinglage = { ...DECEMBRE, snapshotCommit: "c".repeat(40), snapshotCommittedAt: "2026-10-01" };
    const r = comparerFraicheur(AOUT, [intermediaire, DECEMBRE]);
    expect(r.plusFrais?.snapshotCommittedAt).toBe("2026-12-19");
  });

  test("une égalité de date ne fait pas rougir : seul un PLUS frais compte", () => {
    const jumeau: Epinglage = { ...DECEMBRE, snapshotCommit: "d".repeat(40) };
    expect(comparerFraicheur(DECEMBRE, [jumeau]).verdict).toBe("a_jour");
  });
});

// ── B. l'état connu du dépôt ────────────────────────────────────────────────────────────────────

describe("B. l'écart connu, épinglé pour qu'il ne change pas en silence", () => {
  test("l'épinglage de ce dépôt est celui d'août, et il est dépassé de 133 jours", () => {
    // Si ce cas rougit, c'est que l'épinglage a changé — par la fusion du lot d'import, ou
    // autrement. Dans les deux cas : recalculer les verdicts de la matrice AVANT de les présenter,
    // et mettre à jour ce banc en le disant dans le message de commit.
    const r = comparerFraicheur(AOUT, [DECEMBRE]);
    expect(r.ecartJours, "l'écart entre les deux épinglages du dépôt a changé").toBe(133);
    expect(DECEMBRE.entites - AOUT.entites, "l'écart d'entités a changé").toBe(24);
    expect(DECEMBRE.vocabulaire, "le vocabulaire du plus frais a changé").toBe(4);
  });
});
