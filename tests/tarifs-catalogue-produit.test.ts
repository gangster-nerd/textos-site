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

// ── C. l'écart des trois options : CLOS le 20/12/2026 ──────────────────────────────────────────

describe("C. les trois recharges concordent avec le catalogue, montants ET quantités", () => {
  // CE GROUPE DISAIT L'INVERSE CE MATIN, et le changement est une RÉPARATION CÔTÉ PRODUIT, pas un
  // assouplissement d'ici.
  //
  // Jusqu'à l'import du 20/12, les trois `addOn` portaient `price: null` pendant que la vitrine et
  // l'annexe les annonçaient à 149 €, 39 € et 39 €. `product-catalog/IMPORT.md` posait la question
  // sans pouvoir la trancher : « est-ce la vérité du produit ou l'absence d'une déclaration ? »
  //
  // C'était l'absence d'une déclaration. La lane Facturation a ajouté le champ `prepaid`
  // (`a3c2e016e`), qui porte le montant, la quantité et la péremption. Les trois prix de la vitrine
  // ne sont donc plus orphelins : ils ont une autorité, et ce groupe la compare.
  //
  // `items[].included` reste à `0` pour les trois, et ce n'est PAS une contradiction résiduelle :
  // un prépayé n'INCLUT rien dans un abonnement, il CRÉDITE des unités à l'achat. Le zéro était la
  // bonne valeur d'un champ qui ne répondait pas à la question qu'on lui posait.

  const IDENTIFIANT_RECHARGE: Record<string, string> = {
    Suivi: "recharge_suivi",
    Contenus: "recharge_contenus",
    "Pack Conquête": "pack_conquete",
  };

  /** Ce que la vitrine écrit en toutes lettres, et la quantité que cette phrase promet. */
  const QUANTITE_ANNONCEE: Record<string, number> = {
    Suivi: 1000,
    Contenus: 5,
    "Pack Conquête": 25,
  };

  const MESSAGE =
    "La concordance des recharges avec le catalogue a été rompue. Soit la vitrine a changé un " +
    "montant ou une quantité, soit le catalogue produit a bougé et la copie épinglée est à " +
    "ré-importer. Dans les deux cas : dire LEQUEL dans le message de commit. Ce groupe a été " +
    "écrit le jour où l'écart s'est fermé ; le rouvrir sans le dire le ferait passer pour normal.";

  test("les trois MONTANTS annoncés sont ceux du catalogue", () => {
    const ecarts = RECHARGES.map((r) => {
      const entree = entreeDuCatalogue(catalogue, IDENTIFIANT_RECHARGE[r.nom]!);
      return { nom: r.nom, affiche: r.prix, catalogue: entree?.prepaye?.amount ?? null };
    })
      .filter((e) => e.catalogue !== e.affiche)
      .map((e) => `${e.nom} : vitrine ${e.affiche} · catalogue ${e.catalogue ?? "null"}`)
      .sort();
    expect(ecarts, MESSAGE).toEqual([]);
  });

  test("les trois QUANTITÉS annoncées sont celles du catalogue", () => {
    // C'est la moitié que rien ne gardait : une description peut promettre « 25 contenus livrés »
    // en restant juste sur le prix. Le montant seul ne protège que la facture, pas la promesse.
    const ecarts = RECHARGES.map((r) => {
      const entree = entreeDuCatalogue(catalogue, IDENTIFIANT_RECHARGE[r.nom]!);
      return {
        nom: r.nom,
        annoncee: QUANTITE_ANNONCEE[r.nom]!,
        catalogue: entree?.prepaye?.billingUnits ?? null,
        phrase: r.contenu,
      };
    })
      .filter((e) => e.catalogue !== e.annoncee)
      .map((e) => `${e.nom} : « ${e.phrase} » · catalogue ${e.catalogue ?? "null"}`)
      .sort();
    expect(ecarts, MESSAGE).toEqual([]);
  });

  test("la quantité annoncée est bien CELLE DE LA PHRASE, pas un nombre à côté", () => {
    // Sans ce cas, `QUANTITE_ANNONCEE` serait une troisième déclaration, libre de dériver de la
    // phrase qu'elle prétend représenter — exactement la faute des gardes de copie recopiées à la
    // main. Il force la table à rester une LECTURE de `RECHARGES`, pas une copie.
    for (const r of RECHARGES) {
      const chiffres = (r.contenu.match(/\d[\d\u202f\u00a0 ]*/gu) ?? []).map((n) =>
        Number(n.replace(/[^\d]/gu, "")),
      );
      expect(chiffres, `« ${r.contenu} » ne porte pas la quantité déclarée`).toContain(
        QUANTITE_ANNONCEE[r.nom]!,
      );
    }
  });

  test("la VALIDITÉ annoncée est celle de la péremption du catalogue", () => {
    for (const r of RECHARGES) {
      const e = entreeDuCatalogue(catalogue, IDENTIFIANT_RECHARGE[r.nom]!);
      expect(e?.prepaye?.expiry, `${r.nom} : aucune péremption au catalogue`).toEqual({
        duration: "year",
        length: 1,
      });
      expect(r.validite, `${r.nom} : la validité annoncée n'est plus douze mois`).toBe("12 mois");
    }
  });

  test("et les trois sont bien des `addOn` du catalogue — la classe d'entrées est circonscrite", () => {
    // Les trois gardent `price: null` : leur prix vit dans `prepaid`. `free` est le quatrième
    // `null`, pour une raison évidente. Si un ABONNEMENT venait à porter `null`, ce témoin le
    // distinguerait du cas connu.
    const sansPrix = catalogue.filter((e) => e.prix === null).map((e) => e.id).sort();
    expect(sansPrix).toEqual(["free", "pack_conquete", "recharge_contenus", "recharge_suivi"]);
    for (const id of ["pack_conquete", "recharge_contenus", "recharge_suivi"]) {
      expect(entreeDuCatalogue(catalogue, id)?.addOn, `${id} n'est plus un addOn`).toBe(true);
      expect(
        entreeDuCatalogue(catalogue, id)?.prepaye,
        `${id} a perdu son prépayé : les trois prix publics redeviendraient orphelins`,
      ).not.toBeNull();
    }
  });
});
