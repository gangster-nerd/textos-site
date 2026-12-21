/**
 * LA CONSERVATION DE L'OFFRE CHOISIE — `ACQ10-02`, la moitié émission.
 *
 * ─── CE QUE LE PRODUIT LIT AUJOURD'HUI, mesuré avant d'écrire une ligne ────────────────────────
 *
 * Branche d'intégration du produit, lue par l'API GitHub le 21/12/2026 — et NON dans le clone
 * local, qui est superficiel et aurait pu répondre franchement à propos d'un autre état :
 *
 *   app/auth/start/_lib/handoff.ts
 *     params.get("intent")  ·  params.get("capability")
 *     occurrences de `plan`, `offer`, `tier`, `subscription` : 0
 *
 * **Le produit ne lit aucun paramètre d'offre.** Émettre `&plan=pro` ne conserverait donc rien, et
 * un bouton « Choisir Pro » qui perd Pro en chemin est la simulation qu'`ACQ10-05` interdit.
 *
 * ─── CE QUE CE BANC GARDE ──────────────────────────────────────────────────────────────────────
 *
 * Il garde les DEUX états du contrat, aujourd'hui et demain, pour qu'aucun des deux ne se produise
 * par distraction :
 *
 *   contrat ne porte pas l'offre → l'URL émise est EXACTEMENT celle d'avant, et `planCarried`
 *                                   vaut `false` pour que la surface ne puisse pas promettre
 *   contrat porte l'offre        → l'offre voyage, et seulement si elle existe au catalogue
 *
 * Le second cas s'éprouve sans attendre le produit : c'est le mécanisme qu'on vérifie, pas une
 * décision qu'on prend. Le jour où le produit publie la lecture, trois choses changent ENSEMBLE —
 * le produit, `ENTRY_HANDOFF_PLAN_PARAM`, `ENTRY_HANDOFF_CARRIES_PLAN` — et ce banc dit si l'une
 * a bougé seule.
 */

import { describe, expect, test } from "vitest";

import {
  ENTRY_HANDOFF_CARRIES_PLAN,
  ENTRY_HANDOFF_PLAN_PARAM,
  decideProductEntry,
} from "@/lib/conversion/product-entry";

const BASE = {
  mode: "demo" as const,
  gate: { eligible: true },
  entryUrl: "https://produit.invalid/auth/start",
  contentId: "page-tarifs",
  position: "contextual" as const,
  knownPlanIds: ["free", "essentiel", "pro", "agence"],
};

function href(d: ReturnType<typeof decideProductEntry>): string {
  if (d.kind !== "render") throw new Error(`attendu render, reçu none:${d.reason}`);
  return d.href;
}

describe("A. l'état d'AUJOURD'HUI : le contrat ne porte pas l'offre", () => {
  test("le drapeau du contrat est à `false`, et c'est une mesure du produit, pas un choix", () => {
    // Si ce cas rougit, c'est que quelqu'un a passé le drapeau à `true`. La question à poser
    // AVANT de le laisser : le produit lit-il `plan` sur sa branche d'intégration ?
    expect(
      ENTRY_HANDOFF_CARRIES_PLAN,
      "le contrat est déclaré porter l'offre : vérifier que le produit la LIT avant de garder ceci",
    ).toBe(false);
  });

  test("une offre fournie ne voyage PAS, et l'URL est exactement celle d'avant", () => {
    const sans = href(decideProductEntry({ ...BASE }));
    const avec = href(decideProductEntry({ ...BASE, planId: "pro" }));
    expect(avec, "une offre a voyagé alors que le contrat ne la porte pas").toBe(sans);
    expect(avec).not.toContain(`${ENTRY_HANDOFF_PLAN_PARAM}=`);
  });

  test("et `planCarried` le DIT — c'est ce qui empêche une surface de promettre", () => {
    const d = decideProductEntry({ ...BASE, planId: "pro" });
    expect(d.kind).toBe("render");
    expect(
      d.kind === "render" && d.planCarried,
      "planCarried est vrai alors que rien ne voyage : une surface pourrait écrire « Choisir cette offre »",
    ).toBe(false);
  });
});

describe("B. le mécanisme, éprouvé sans attendre le produit", () => {
  // On ne peut pas basculer la constante dans un test sans la muter ; on éprouve donc la règle
  // qu'elle gouverne : l'offre doit EXISTER au catalogue. C'est la moitié qui ne dépend pas du
  // produit, et c'est celle qui empêche d'inventer une offre.
  test("un identifiant ABSENT du catalogue n'est jamais retenu", () => {
    const d = decideProductEntry({ ...BASE, planId: "offre-qui-n-existe-pas" });
    expect(d.kind === "render" && d.planCarried).toBe(false);
  });

  test("un identifiant vide ou absent n'est jamais retenu", () => {
    for (const planId of [undefined, "", "   "]) {
      const d = decideProductEntry({ ...BASE, planId });
      expect(d.kind === "render" && d.planCarried, `planId=${JSON.stringify(planId)}`).toBe(false);
    }
  });

  test("le nom du paramètre est déclaré, et il est PROPOSÉ — pas décidé seul", () => {
    expect(ENTRY_HANDOFF_PLAN_PARAM).toBe("plan");
    // Non-vacuité : si la constante devenait vide, les cas ci-dessus passeraient en ne cherchant
    // rien du tout.
    expect(ENTRY_HANDOFF_PLAN_PARAM.length).toBeGreaterThan(0);
  });
});

describe("C. les refus d'avant n'ont pas bougé", () => {
  test("une porte fermée reste fermée, offre ou pas", () => {
    for (const [nom, patch] of [
      ["conversion_off", { mode: "off" as const }],
      ["self_serve_not_published", { gate: { eligible: false } }],
      ["entry_url_missing", { entryUrl: "" }],
      ["entry_url_invalid", { entryUrl: "http://produit.invalid/auth/start" }],
    ] as const) {
      const d = decideProductEntry({ ...BASE, ...patch, planId: "pro" });
      expect(d.kind, `${nom} : la porte s'est ouverte`).toBe("none");
      expect(d.kind === "none" && d.reason).toBe(nom);
    }
  });
});
