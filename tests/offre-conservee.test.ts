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

import { chargerCatalogueProduit, planIdsEligiblesEntree } from "@/lib/config/catalogue-produit";
import {
  ENTRY_HANDOFF_CARRIES_PLAN,
  ENTRY_HANDOFF_PLAN_PARAM,
  decideProductEntry,
} from "@/lib/conversion/product-entry";

const BASE = {
  mode: "demo" as const,
  gate: { eligible: true },
  entryUrl: "https://produit.invalid/auth/start",
  locale: "fr" as const,
  contentId: "page-tarifs",
  position: "contextual" as const,
  knownPlanIds: ["free", "essentiel", "pro", "agence"],
};

function href(d: ReturnType<typeof decideProductEntry>): string {
  if (d.kind !== "render") throw new Error(`attendu render, reçu none:${d.reason}`);
  return d.href;
}

describe("A. le contrat porte l'offre depuis le 27/12/2026, avec `choose_offer` seulement", () => {
  test("l'offre voyage sous le nom que le produit LIT, et la surface peut le dire", () => {
    // Relu dans le produit (`app/auth/start/_lib/handoff.ts`) et VU sur le site de test le 27/12/2026 :
    // `?offre=agence` y affiche « Offre retenue : Agence ».
    expect(ENTRY_HANDOFF_CARRIES_PLAN).toBe(true);
    const d = decideProductEntry({ ...BASE, intent: "choose_offer", planId: "pro" });
    expect(d.kind === "render" && d.planCarried).toBe(true);
    const u = new URL(href(d));
    expect(u.searchParams.get("intent")).toBe("choose_offer");
    expect(u.searchParams.get("offre")).toBe("pro");
  });

  test("sans `choose_offer`, une offre fournie ne voyage PAS", () => {
    const sans = href(decideProductEntry({ ...BASE }));
    const avec = href(decideProductEntry({ ...BASE, planId: "pro" }));
    expect(avec, "une offre a voyagé hors de son intention").toBe(sans);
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

  test("le nom du paramètre est celui du produit", () => {
    expect(ENTRY_HANDOFF_PLAN_PARAM).toBe("offre");
    // Non-vacuité : si la constante devenait vide, les cas ci-dessus passeraient en ne cherchant
    // rien du tout.
    expect(ENTRY_HANDOFF_PLAN_PARAM.length).toBeGreaterThan(0);
  });
});

describe("C. les offres qu'une entrée peut nommer — dérivées, pas recopiées", () => {
  test("ce sont exactement les abonnements du catalogue épinglé", () => {
    // Le catalogue porte douze entrées dont CINQ `addOn` : deux options « Client supplémentaire »
    // et les trois recharges prépayées. Ce sont aussi des `planId`, et ils n'ont aucun objet dans
    // une entrée produit — on n'« achète » pas une recharge sans abonnement.
    expect(planIdsEligiblesEntree(chargerCatalogueProduit())).toEqual([
      "agence",
      "agence_annuel",
      "essentiel",
      "essentiel_annuel",
      "free",
      "pro",
      "pro_annuel",
    ]);
  });

  test("et ils concordent avec le relevé INDÉPENDANT de la lane produit", () => {
    // A1 a relevé ces sept identifiants dans le code produit (`BILLING_PLANS`), sans voir mon
    // catalogue épinglé. Les deux chemins donnent la même liste. Ce cas existe pour que la
    // concordance soit VÉRIFIÉE et non supposée : le jour où l'une des deux bouge, il rougit au
    // lieu de laisser deux déclarations diverger en silence.
    const releveProduitA1 = [
      "free",
      "essentiel",
      "essentiel_annuel",
      "pro",
      "pro_annuel",
      "agence",
      "agence_annuel",
    ].sort();
    expect(
      planIdsEligiblesEntree(chargerCatalogueProduit()),
      "le catalogue épinglé et le relevé produit ont divergé sur les offres éligibles",
    ).toEqual(releveProduitA1);
  });

  test("une RECHARGE n'est jamais une offre d'entrée, même si le contrat portait l'offre", () => {
    const d = decideProductEntry({
      ...BASE,
      knownPlanIds: planIdsEligiblesEntree(chargerCatalogueProduit()),
      planId: "recharge_suivi",
    });
    expect(d.kind === "render" && d.planCarried, "une recharge a été retenue comme offre").toBe(false);
  });
});

describe("D. les refus d'avant n'ont pas bougé", () => {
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
