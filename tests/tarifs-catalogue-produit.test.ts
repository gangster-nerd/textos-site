/**
 * LES MONTANTS DE LA VITRINE, CONFRONTÉS AU CATALOGUE QUI FAIT FOI — décision de Marc du 20/12/2026
 * (`LIM`), canal arbitré le même jour.
 *
 * CE QUI MANQUAIT. `AGENTS.md` F4 dit « le catalogue codé fait foi pour les prix et les quotas ».
 * L'en-tête de `lib/config/tarifs.ts` le répète et ajoute qu'« une divergence avec lui est un défaut
 * à signaler, pas à réconcilier ici » — sans jamais dire QUI la signalerait.
 * `tests/tarifs-une-seule-source.test.ts` compare cette configuration à l'ANNEXE contractuelle.
 * RIEN ne la comparait au CATALOGUE.
 *
 * Les deux concordaient sur les abonnements. **C'est l'état dangereux, pas rassurant** : deux
 * déclarations d'accord que rien ne compare, jusqu'au jour où l'une bouge.
 *
 * CE QUE CE BANC ATTESTE, et ce qu'il laisse délibérément rouge-ailleurs :
 *
 *  A. L'INSTRUMENT. La copie épinglée se charge, sa somme est vérifiée, et elle n'est pas vide.
 *     Sans ce groupe, tout le reste passerait au vert sur un fichier absent ou tronqué.
 *  B. LES ABONNEMENTS CONCORDENT, au centime. C'est l'invariant qui doit tenir aujourd'hui, et
 *     celui dont la rupture serait un défaut en ligne.
 *  C. L'ÉCART CONNU DES TROIS OPTIONS. La vitrine annonce 39 €, 39 € et 149 € pour trois `addOn`
 *     que le catalogue porte à `price: null`. Ce banc ne demande PAS que l'écart disparaisse — ni
 *     la vitrine ni le catalogue ne sont à moi de corriger. Il demande que la LISTE ne change pas
 *     sans qu'on le sache.
 *
 * CE BANC NE CHANGE PAS CE QUI EST AFFICHÉ. Les montants rendus viennent toujours de
 * `lib/config/tarifs.ts`. Qui alimente `/tarifs` est une décision produit.
 *
 * ET IL N'ALIGNE AUCUN SUFFIXE DE RÉGIME : il compare des NOMBRES. « 49 € » contre « 49 € HT » est
 * un signalement ouvert chez Marc, porté par la lane Facturation ; choisir l'une des deux formes
 * rendrait sa question invisible.
 *
 * ÉPREUVE DE RETRAIT, mesurée le 20/12 :
 *   un montant de `tarifs.ts` modifié          B rougit, et nomme l'offre et les deux valeurs
 *   la copie épinglée vidée à `[]`             A rougit au CHARGEMENT, avec son message
 *   un octet changé dans la copie              A rougit sur la somme, avant toute lecture
 */

import { describe, expect, test } from "vitest";

import {
  CATALOGUE_PRODUIT_REF,
  chargerCatalogueProduit,
  entreeDuCatalogue,
} from "@/lib/config/catalogue-produit";
import { OFFRES, OPTION_CLIENT_SUPPLEMENTAIRE, RECHARGES, prixAnnuel } from "@/lib/config/tarifs";

const catalogue = chargerCatalogueProduit();

/**
 * Le rattachement d'un nom d'offre de la vitrine à un identifiant du catalogue. Il est ÉCRIT ICI
 * parce qu'aucun des deux côtés ne le porte : la vitrine nomme « Essentiel », le catalogue
 * `essentiel`. C'est la seule recopie de ce banc, et elle est explicite plutôt que devinée par une
 * mise en minuscules — « Pack Conquête » ne se déduit pas de `pack_conquete` sans accident.
 */
const IDENTIFIANT_PAR_NOM: Record<string, { mensuel: string; annuel: string | null }> = {
  Découverte: { mensuel: "free", annuel: null },
  Essentiel: { mensuel: "essentiel", annuel: "essentiel_annuel" },
  Pro: { mensuel: "pro", annuel: "pro_annuel" },
  Agence: { mensuel: "agence", annuel: "agence_annuel" },
};

// ── A. l'instrument ─────────────────────────────────────────────────────────────────────────────

describe("A. la copie épinglée, avant ce qu'elle arbitre", () => {
  test("elle se charge, sa somme est vérifiée, et elle n'est pas vide", () => {
    expect(catalogue.length, "catalogue vide : l'autorité des prix n'a plus de sujet").toBeGreaterThan(0);
  });

  test("elle porte les douze identifiants attendus à cette référence", () => {
    // Liste NOMINALE, pas un compte : un catalogue de douze entrées toutes renommées passerait un
    // test de longueur. C'est le retrait que la garde équivalente du produit tient aussi.
    expect(catalogue.map((e) => e.id).sort()).toEqual([
      "agence",
      "agence_annuel",
      "client_supplementaire",
      "client_supplementaire_annuel",
      "essentiel",
      "essentiel_annuel",
      "free",
      "pack_conquete",
      "pro",
      "pro_annuel",
      "recharge_contenus",
      "recharge_suivi",
    ]);
  });

  test("la référence d'import est un SHA-40", () => {
    expect(CATALOGUE_PRODUIT_REF).toMatch(/^[0-9a-f]{40}$/);
  });
});

// ── B. les abonnements concordent ───────────────────────────────────────────────────────────────

describe("B. chaque montant affiché est celui du catalogue", () => {
  test.each(OFFRES.map((o) => [o.nom, o] as const))("offre %s", (nom, offre) => {
    const ids = IDENTIFIANT_PAR_NOM[nom];
    expect(ids, `l'offre « ${nom} » n'a pas d'identifiant déclaré : compléter IDENTIFIANT_PAR_NOM`).toBeDefined();

    const mensuel = entreeDuCatalogue(catalogue, ids!.mensuel);
    expect(mensuel, `${ids!.mensuel} absent du catalogue épinglé`).toBeDefined();
    expect(
      mensuel!.prix?.amount ?? null,
      `« ${nom} » : la vitrine affiche ${offre.prixMensuel}, le catalogue porte ${mensuel!.prix?.amount ?? "null"}`,
    ).toBe(offre.prixMensuel);

    if (ids!.annuel !== null) {
      const annuel = entreeDuCatalogue(catalogue, ids!.annuel);
      expect(annuel, `${ids!.annuel} absent du catalogue épinglé`).toBeDefined();
      expect(
        annuel!.prix?.amount ?? null,
        `« ${nom} » annuel : la vitrine affiche ${prixAnnuel(offre)}, le catalogue porte ${annuel!.prix?.amount ?? "null"}`,
      ).toBe(prixAnnuel(offre));
    }
  });

  test("l'option « Client supplémentaire », mensuelle et annuelle", () => {
    const m = entreeDuCatalogue(catalogue, "client_supplementaire");
    const a = entreeDuCatalogue(catalogue, "client_supplementaire_annuel");
    expect(m?.prix?.amount).toBe(OPTION_CLIENT_SUPPLEMENTAIRE.prixMensuel);
    expect(a?.prix?.amount).toBe(OPTION_CLIENT_SUPPLEMENTAIRE.prixAnnuel);
  });
});

// ── C. l'écart connu des trois options ──────────────────────────────────────────────────────────

describe("C. les trois recharges : un écart nommé, pas toléré en silence", () => {
  const MESSAGE =
    "L'écart des recharges a changé. Soit la lane Facturation a complété le catalogue, soit la " +
    "vitrine a cessé d'annoncer ces prix — dans les deux cas, mets cette liste à jour ET dis-le " +
    "dans le message de commit. Si ce n'est pas voulu, un prix public vient d'apparaître ou de " +
    "disparaître sans décision.";

  const IDENTIFIANT_RECHARGE: Record<string, string> = {
    Suivi: "recharge_suivi",
    Contenus: "recharge_contenus",
    "Pack Conquête": "pack_conquete",
  };

  test("la vitrine annonce trois prix que le catalogue ne porte pas", () => {
    const ecarts = RECHARGES.map((r) => {
      const id = IDENTIFIANT_RECHARGE[r.nom];
      const entree = id === undefined ? undefined : entreeDuCatalogue(catalogue, id);
      return { nom: r.nom, affiche: r.prix, catalogue: entree?.prix?.amount ?? null };
    })
      .filter((e) => e.catalogue !== e.affiche)
      .map((e) => `${e.nom} : vitrine ${e.affiche} · catalogue ${e.catalogue ?? "null"}`)
      .sort();

    expect(ecarts, MESSAGE).toEqual([
      "Contenus : vitrine 39 · catalogue null",
      "Pack Conquête : vitrine 149 · catalogue null",
      "Suivi : vitrine 39 · catalogue null",
    ]);
  });

  test("et les trois sont bien des `addOn` du catalogue — la classe d'entrées est circonscrite", () => {
    // Ce n'est pas un catalogue incomplet au hasard : les trois `null` sont exactement les trois
    // options payantes, et `free` est le quatrième `null` pour une raison évidente. Si un
    // abonnement venait à porter `null`, ce témoin le distinguerait du cas connu.
    const sansPrix = catalogue.filter((e) => e.prix === null).map((e) => e.id).sort();
    expect(sansPrix).toEqual(["free", "pack_conquete", "recharge_contenus", "recharge_suivi"]);
    for (const id of ["pack_conquete", "recharge_contenus", "recharge_suivi"]) {
      expect(entreeDuCatalogue(catalogue, id)?.addOn, `${id} n'est plus un addOn`).toBe(true);
    }
  });
});
