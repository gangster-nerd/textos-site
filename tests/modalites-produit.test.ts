/**
 * LES MODALITÉS DES OFFRES — ce que la vitrine aura le droit d'écrire, et ce qu'elle n'aura pas.
 *
 * Ce banc ne garde PAS une page : il garde l'AUTORITÉ sur laquelle une page sera écrite, et il est
 * volontairement posé avant elle. L'ordre importe — une surface écrite d'abord et gardée ensuite
 * aurait déjà choisi ses nombres.
 *
 * CE QU'IL PROTÈGE, et chaque point vient d'une faute nommée :
 *
 *  1. LA DISTINCTION À TROIS. « Pro gratuit pendant 14 jours » est faux, et l'écrire créerait une
 *     obligation commerciale nouvelle. L'essai porte un dixième du suivi mensuel de Pro et un
 *     septième de ses contenus.
 *  2. LA PÉRIODICITÉ COMME DONNÉE. `once`, `once_for_trial`, `monthly` et `allowance` ne se
 *     devinent pas d'un libellé. Le contenu de Découverte est accordé UNE SEULE FOIS ; ses unités
 *     de suivi sont mensuelles. Dans la même colonne, deux régimes différents.
 *  3. LA SORTIE NON ÉTABLIE. `exit: null` sur l'offre payante se lit « non établi », jamais
 *     « aucune ». L'article 11.2 des CGV annonce une résiliation par courriel à
 *     `[[CONTACT-À-DÉFINIR]]` — la moitié du moyen annoncé est un gabarit non rempli, donc
 *     « résiliable à tout moment » n'est pas publiable, même en ayant lu les CGV.
 */

import { describe, expect, test } from "vitest";

import {
  MODALITES_REF,
  chargerModalites,
  offreDeGenre,
  quota,
  type Regime,
} from "@/lib/config/modalites-produit";

const offres = chargerModalites();

describe("A. l'instrument, avant ce qu'il mesure", () => {
  test("la projection se charge, sa somme est vérifiée, et elle porte les trois genres", () => {
    expect(offres.length, "projection vide : les modalités n'ont plus de sujet").toBe(3);
    expect(offres.map((o) => o.kind).sort()).toEqual(["discovery", "paid", "trial"]);
  });

  test("la référence d'import est un SHA-40", () => {
    expect(MODALITES_REF).toMatch(/^[0-9a-f]{40}$/);
  });

  test("chaque quota porte une périodicité DÉCLARÉE, jamais absente", () => {
    const connus: readonly Regime[] = ["monthly", "allowance", "once", "once_for_trial"];
    for (const o of offres) {
      expect(o.quotas.length, `${o.kind} : aucun quota`).toBeGreaterThan(0);
      for (const q of o.quotas) {
        expect(connus, `${o.kind}/${q.featureId} : régime inconnu « ${q.regime} »`).toContain(q.regime);
        expect(Number.isFinite(q.included), `${o.kind}/${q.featureId} : quantité non numérique`).toBe(true);
      }
    }
  });
});

describe("B. l'essai N'EST PAS « Pro pendant 14 jours »", () => {
  const essai = offreDeGenre(offres, "trial")!;
  const paye = offreDeGenre(offres, "paid")!;

  test("ses deux compteurs commerciaux sont plafonnés pour TOUTE LA DURÉE, pas par mois", () => {
    for (const id of ["delivered_contents", "tracking_units"]) {
      expect(quota(essai, id)?.regime, `essai/${id}`).toBe("once_for_trial");
      expect(quota(paye, id)?.regime, `payant/${id}`).toBe("monthly");
    }
  });

  test("et ses quantités sont STRICTEMENT inférieures à celles du payant", () => {
    // Le cœur du défaut qu'une page créerait en écrivant « Pro gratuit 14 jours ». Si ce cas
    // rougissait parce que les quantités se sont égalisées, la phrase deviendrait vraie — et il
    // faudrait le DÉCIDER, pas le découvrir dans une page déjà publiée.
    for (const id of ["delivered_contents", "tracking_units"]) {
      expect(
        quota(essai, id)!.included,
        `essai/${id} n'est plus strictement inférieur au payant`,
      ).toBeLessThan(quota(paye, id)!.included);
    }
  });

  test("l'essai ne demande pas de carte, et il a une durée ; le payant est l'inverse", () => {
    expect(essai.cardRequired).toBe(false);
    expect(essai.durationDays).toBe(14);
    expect(paye.cardRequired).toBe(true);
    expect(paye.durationDays).toBeNull();
  });
});

describe("C. dans Découverte, deux régimes cohabitent", () => {
  const decouverte = offreDeGenre(offres, "discovery")!;

  test("le contenu livré est accordé UNE SEULE FOIS, le suivi est mensuel", () => {
    // La ligne la plus facile à lisser : une page qui écrirait « 1 contenu et 150 unités par mois »
    // promettrait un contenu par mois que le produit n'accorde pas.
    expect(quota(decouverte, "delivered_contents")?.regime).toBe("once");
    expect(quota(decouverte, "tracking_units")?.regime).toBe("monthly");
  });

  test("Découverte ne demande pas de carte et n'a pas de durée", () => {
    expect(decouverte.cardRequired).toBe(false);
    expect(decouverte.durationDays).toBeNull();
  });
});

describe("D. la sortie : établie pour l'essai, NON ÉTABLIE pour le payant", () => {
  test("l'essai retombe sur l'offre gratuite — c'est établi, donc dicible", () => {
    expect(offreDeGenre(offres, "trial")!.exit).toEqual({ kind: "reverts_to", planId: "free" });
  });

  test("le payant porte `exit: null` — et `null` se lit « non établi », jamais « aucune »", () => {
    // Si ce cas rougit parce qu'une sortie a été renseignée, une surface peut enfin en parler —
    // mais seulement après avoir lu ce qu'elle dit. Tant qu'il passe, aucune page ne doit écrire
    // « résiliable à tout moment » : l'article 11.2 des CGV renvoie à un destinataire inexistant.
    expect(
      offreDeGenre(offres, "paid")!.exit,
      "une sortie a été établie pour l'offre payante : la lire AVANT d'en écrire une phrase",
    ).toBeNull();
  });
});
