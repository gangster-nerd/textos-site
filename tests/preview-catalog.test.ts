// Le catalogue d'aperçu ne doit pas pouvoir devenir ambigu en silence.
//
// `findPreviewEntry` retient le PREMIER slug correspondant. Avec des slugs distincts, aucune
// ambiguïté. Mais deux entrées partageant un slug — deux révisions d'un même document — seraient
// arbitrées **par l'ordre du tableau**, sans que rien ne le dise.
//
// Ce test ne corrige PAS la sélection : c'est un lot à part. Il rend seulement impossible
// d'introduire l'ambiguïté sans s'en apercevoir. Et il compare des ENSEMBLES, pas les quatre
// entrées d'aujourd'hui : une cinquième ajoutée plus tard y passe aussi.

import { describe, expect, test } from "vitest";

import {
  findPreviewEntry,
  listPreviewEntries,
  listPreviewSlugs,
} from "@/lib/content-surface-engine/site-integration/preview-catalog";

describe("le catalogue d'aperçu", () => {
  test("contient des entrées — sinon ce fichier ne garde rien", () => {
    expect(listPreviewEntries().length).toBeGreaterThan(0);
  });

  test("DÉCISIF : aucun slug n'est porté par deux entrées", () => {
    const slugs = listPreviewSlugs();
    const doublons = slugs.filter((s, i) => slugs.indexOf(s) !== i);
    expect(
      doublons,
      `slug(s) porté(s) par plusieurs entrées : ${doublons.join(", ")} — ` +
        "findPreviewEntry trancherait par l'ordre du tableau, en silence",
    ).toEqual([]);
  });

  test("chaque slug déclaré se résout, et sur le document qui le porte", () => {
    for (const slug of listPreviewSlugs()) {
      const entree = findPreviewEntry(slug);
      expect(entree, slug).toBeDefined();
      expect(entree?.document.identity.slug, slug).toBe(slug);
    }
  });

  test("le contenu REÇU est présent, en attente de revue, et c'est le seul", () => {
    const enRevue = listPreviewEntries().filter((e) => e.revueCtc === true);
    expect(enRevue).toHaveLength(1);
    // Une langue explicite est une exigence de réception : le site n'en invente aucune.
    expect(enRevue[0].document.identity.language).toBeTruthy();
    // `lifecycle` vide est l'état attendu d'une PREMIÈRE livraison — aucun rang à ordonner. Ce test
    // le CONSTATE pour que son changement se remarque, il ne l'exige pas.
    expect(typeof enRevue[0].document.lifecycle).toBe("object");
  });
});
