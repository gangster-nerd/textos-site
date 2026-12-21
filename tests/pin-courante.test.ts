// BANC DU DOMAINE DU CONTRÔLE D'ÉPINGLE.
//
// Restreindre le domaine d'une garde est le geste le plus facile à faire de travers : il réduit
// ce qui rougit, donc il ressemble toujours à un progrès. La seule façon de distinguer « j'ai
// retiré du bruit » de « j'ai désarmé la garde » est de CONSTRUIRE l'état que la garde existait
// pour attraper, et de vérifier qu'elle l'attrape encore.
//
// C'est l'exigence posée en condition du GO, et c'est le premier bloc ci-dessous. Il n'est pas
// décoratif : s'il passait au vert avec un prédicat qui ne refuse plus rien, le contrôle aurait
// gardé sa forme et perdu son objet — précisément ce qu'on a refusé de faire à `ctc5:345` en
// écartant la fixture.

import { describe, expect, it } from "vitest";

import { epinglePerimee, pinEstControlee } from "@/lib/commit-to-content/pin-courante";

const EPINGLE = "87510cea86cc0a747c9c58669066003abe5d4654";
const ANCIENNE = "d1b8b50552e1b42768a6bd0c0515675e139780d3";
const REF_NOVEMBRE = "a0efa146a8691938b624c156d99f4663f6f92218";
const REF_CANDIDAT = "3cfae5830fed3f10fd35ed77e699a183162b6cbe";

describe("ce que le contrôle d'épingle REFUSE ENCORE", () => {
  it("un bundle À LA REF COURANTE dont l'épingle est périmée est refusé", () => {
    // L'ÉTAT EXIGÉ EN CONDITION DU GO. Il arrive réellement : produire un bundle à la ref X
    // pendant que `IMPORT.md` épingle encore Y, puis avancer l'épingle sur X. Le bundle courant
    // revendique alors un manifeste qui n'est plus l'épingle — et c'est exactement le mensonge
    // que ce contrôle existe pour attraper.
    expect(
      epinglePerimee({ sourceRefSha: EPINGLE, pinnedManifestSha: ANCIENNE }, EPINGLE),
    ).toBe(true);
  });

  it("le refus ne dépend pas de QUELLE épingle périmée il s'agit", () => {
    for (const perimee of [ANCIENNE, REF_NOVEMBRE, "0".repeat(40)]) {
      expect(
        epinglePerimee({ sourceRefSha: EPINGLE, pinnedManifestSha: perimee }, EPINGLE),
        `épingle ${perimee.slice(0, 9)} aurait dû être refusée`,
      ).toBe(true);
    }
  });
});

describe("ce que le contrôle cesse de refuser, et pourquoi c'était du bruit", () => {
  it("un bundle d'une ref ANCIENNE n'est plus refusé pour son épingle d'alors", () => {
    // `pinnedManifestSha` est un fait historique. Exiger d'un bundle de novembre qu'il porte
    // l'épingle de décembre, c'est exiger qu'il ait été produit après lui-même.
    expect(
      epinglePerimee({ sourceRefSha: REF_NOVEMBRE, pinnedManifestSha: ANCIENNE }, EPINGLE),
    ).toBe(false);
  });

  it("un candidat JAMAIS PROMU n'est pas refusé non plus", () => {
    // Autre cause, pas le même cas : celui-ci n'est pas dépassé, il n'a jamais été promu.
    expect(
      epinglePerimee({ sourceRefSha: REF_CANDIDAT, pinnedManifestSha: ANCIENNE }, EPINGLE),
    ).toBe(false);
  });
});

describe("le domaine lui-même", () => {
  it("n'est contrôlé que le bundle dont la ref source EST l'épingle", () => {
    expect(pinEstControlee(EPINGLE, EPINGLE)).toBe(true);
    expect(pinEstControlee(REF_NOVEMBRE, EPINGLE)).toBe(false);
    expect(pinEstControlee(REF_CANDIDAT, EPINGLE)).toBe(false);
  });

  it("le bundle courant bien épinglé passe", () => {
    expect(
      epinglePerimee({ sourceRefSha: EPINGLE, pinnedManifestSha: EPINGLE }, EPINGLE),
    ).toBe(false);
  });

  it("une ref ancienne qui porterait l'épingle courante passe aussi", () => {
    // Pas un cas réel, mais il dit que le prédicat se décide bien sur le DOMAINE et non sur une
    // coïncidence de valeurs : hors domaine, aucune valeur d'épingle ne déclenche de refus.
    expect(
      epinglePerimee({ sourceRefSha: REF_NOVEMBRE, pinnedManifestSha: EPINGLE }, EPINGLE),
    ).toBe(false);
  });
});
