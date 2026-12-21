// LE CATALOGUE DE FACTURATION DU PRODUIT, ÉPINGLÉ — l'autorité des prix.
//
// `AGENTS.md` F4 : « le catalogue codé fait foi pour les prix et les quotas ». Jusqu'au 20/12/2026,
// ce dépôt le disait et ne le vérifiait pas : `lib/config/tarifs.ts` portait huit montants, son
// en-tête affirmait que le catalogue produit fait foi et qu'« une divergence avec lui est un défaut
// à signaler, pas à réconcilier ici » — sans jamais dire QUI la signalerait.
// `tests/tarifs-une-seule-source.test.ts` comparait cette configuration à l'ANNEXE contractuelle,
// jamais au CATALOGUE.
//
// LES DEUX CONCORDAIENT, et c'est l'état dangereux, pas rassurant : deux déclarations d'accord que
// rien ne compare, jusqu'au jour où l'une bouge. Ce module est le comparateur qui manquait.
//
// LA COPIE EST ÉPINGLÉE, PAS LUE EN DIRECT. Même geste que `product-manifest/` : un fichier commité,
// son `.sha256`, et `product-catalog/IMPORT.md` qui dit de quelle référence il vient. Lire le dépôt
// produit à la volée ferait dépendre une porte de ce dépôt d'un état extérieur qui bouge.
//
// CE MODULE NE CHANGE PAS CE QUE LA VITRINE AFFICHE. Les montants rendus continuent de venir de
// `lib/config/tarifs.ts`. Qui alimente l'affichage de `/tarifs` est une décision produit, pas un
// choix d'implémentation ; ce module SIGNALE une divergence, il ne la réconcilie pas en silence.

import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";

export const CATALOGUE_PRODUIT_PATH = "product-catalog/textos-v0.billing-catalog.json";
export const CATALOGUE_PRODUIT_SHA256_PATH = `${CATALOGUE_PRODUIT_PATH}.sha256`;

/**
 * La référence du dépôt produit dont cette copie est tirée. Voir `product-catalog/IMPORT.md`.
 *
 * C'est le commit qui a CHANGÉ le catalogue, pas la tête de branche du jour. Les deux portent un
 * contenu octet pour octet identique — vérifié, même SHA-256 — mais la tête est un commit de
 * documentation, et l'épingler daterait la donnée d'un enregistrement d'impact. Un épinglage sert à
 * dater ce qu'il contient ; c'est précisément la faute que `pnpm lim:fraicheur` existe pour
 * attraper, et elle se commet aussi en choisissant mal le commit, pas seulement en oubliant de le
 * changer.
 */
export const CATALOGUE_PRODUIT_REF = "a3c2e016ee1e475c5f4a898ef3ecbd8f51a7e403";

export interface EntreeCatalogue {
  readonly id: string;
  readonly name: string;
  readonly addOn: boolean;
  /** `null` quand le catalogue ne porte aucun prix pour cette entrée. */
  readonly prix: { readonly amount: number; readonly interval: string } | null;
  /**
   * Le PRÉPAYÉ, pour les entrées dont le prix ne vit pas dans `price`.
   *
   * Importé le 20/12/2026, et il répond à une question que `product-catalog/IMPORT.md` POSAIT sans
   * pouvoir la trancher : les trois `addOn` portaient `price: null` pendant que la vitrine et
   * l'annexe les annonçaient à 149 €, 39 € et 39 €. « Est-ce la vérité du produit ou l'absence
   * d'une déclaration ? » C'était l'absence d'une déclaration : la lane Facturation a ajouté ce
   * champ, et il porte les trois montants ET les trois quantités que les descriptions promettaient.
   */
  readonly prepaye: {
    readonly featureId: string;
    readonly amount: number;
    readonly billingUnits: number;
    readonly expiry: { readonly duration: string; readonly length: number } | null;
  } | null;
}

interface BrutEntree {
  id?: unknown;
  name?: unknown;
  addOn?: unknown;
  price?: { amount?: unknown; interval?: unknown } | null;
  prepaid?: {
    featureId?: unknown;
    amount?: unknown;
    billingUnits?: unknown;
    expiry?: { duration?: unknown; length?: unknown } | null;
  } | null;
}

/**
 * Charge la copie épinglée ET vérifie sa somme. Une copie dont la somme ne correspond pas n'est pas
 * une autorité : elle est jetée bruyamment plutôt que lue.
 */
export function chargerCatalogueProduit(racine: string = process.cwd()): readonly EntreeCatalogue[] {
  const fichier = path.join(racine, CATALOGUE_PRODUIT_PATH);
  const brut = readFileSync(fichier, "utf8");

  const attendue = readFileSync(path.join(racine, CATALOGUE_PRODUIT_SHA256_PATH), "utf8").trim();
  const obtenue = createHash("sha256").update(brut).digest("hex");
  if (obtenue !== attendue) {
    throw new Error(
      `${CATALOGUE_PRODUIT_PATH} : somme divergente — attendue ${attendue}, obtenue ${obtenue}. ` +
        `La copie épinglée a été modifiée sans sa somme, ou l'inverse. Ré-importer depuis ` +
        `${CATALOGUE_PRODUIT_REF} plutôt que corriger l'une des deux.`,
    );
  }

  const parsed: unknown = JSON.parse(brut);
  if (!Array.isArray(parsed)) {
    throw new Error(`${CATALOGUE_PRODUIT_PATH} : un tableau d'entrées est attendu.`);
  }
  // TÉMOIN DE NON-VACUITÉ, au chargement et pas seulement au banc : une copie vidée à `[]` doit
  // faire ÉCHOUER, jamais passer au vert faute de sujet. Côté produit, la garde équivalente rend
  // trois rouges sur quatorze quand la projection est vidée ; celle-ci tient le même retrait.
  if (parsed.length === 0) {
    throw new Error(
      `${CATALOGUE_PRODUIT_PATH} est VIDE : l'autorité des prix n'a plus de sujet. Une garde qui ` +
        `passerait au vert sur un catalogue vide ne mesurerait rien.`,
    );
  }

  return parsed.map((e) => {
    const brutE = e as BrutEntree;
    const prix = brutE.price ?? null;
    const pp = brutE.prepaid ?? null;
    return {
      id: String(brutE.id ?? ""),
      name: String(brutE.name ?? ""),
      addOn: brutE.addOn === true,
      prix:
        prix === null || prix.amount === undefined
          ? null
          : { amount: Number(prix.amount), interval: String(prix.interval ?? "") },
      prepaye:
        pp === null || pp === undefined || pp.amount === undefined
          ? null
          : {
              featureId: String(pp.featureId ?? ""),
              amount: Number(pp.amount),
              billingUnits: Number(pp.billingUnits ?? 0),
              expiry:
                pp.expiry === null || pp.expiry === undefined
                  ? null
                  : { duration: String(pp.expiry.duration ?? ""), length: Number(pp.expiry.length ?? 0) },
            },
    };
  });
}

/**
 * LES OFFRES QU'UNE ENTRÉE PUBLIQUE PEUT NOMMER — les abonnements, et eux seuls.
 *
 * Le catalogue porte douze entrées, dont cinq `addOn` : deux options « Client supplémentaire » et
 * les trois recharges prépayées. Ce sont aussi des `planId`, et ils n'ont **aucun objet dans une
 * entrée produit** : on ne « choisit » pas une recharge comme on choisit une offre, on l'achète en
 * supplément d'un abonnement qu'on a déjà.
 *
 * DÉRIVÉ, JAMAIS RECOPIÉ. La lane A1 a relevé de son côté, dans le code produit, les sept
 * identifiants qu'une entrée peut porter : `free`, `essentiel`, `essentiel_annuel`, `pro`,
 * `pro_annuel`, `agence`, `agence_annuel`. Vérifié le 21/12/2026 : ce sont EXACTEMENT les entrées
 * du catalogue épinglé dont `addOn` est faux. Les deux relevés concordent — donc cette fonction
 * n'a pas besoin de la liste d'A1, et une divergence future se verra au banc au lieu de dormir
 * dans deux déclarations du même fait.
 */
export function planIdsEligiblesEntree(
  catalogue: readonly EntreeCatalogue[],
): readonly string[] {
  return catalogue.filter((e) => !e.addOn).map((e) => e.id).sort();
}

export function entreeDuCatalogue(
  catalogue: readonly EntreeCatalogue[],
  id: string,
): EntreeCatalogue | undefined {
  return catalogue.find((e) => e.id === id);
}
