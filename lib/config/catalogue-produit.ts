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

/** La référence du dépôt produit dont cette copie est tirée. Voir `product-catalog/IMPORT.md`. */
export const CATALOGUE_PRODUIT_REF = "87510cea86cc0a747c9c58669066003abe5d4654";

export interface EntreeCatalogue {
  readonly id: string;
  readonly name: string;
  readonly addOn: boolean;
  /** `null` quand le catalogue ne porte aucun prix pour cette entrée. */
  readonly prix: { readonly amount: number; readonly interval: string } | null;
}

interface BrutEntree {
  id?: unknown;
  name?: unknown;
  addOn?: unknown;
  price?: { amount?: unknown; interval?: unknown } | null;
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
    return {
      id: String(brutE.id ?? ""),
      name: String(brutE.name ?? ""),
      addOn: brutE.addOn === true,
      prix:
        prix === null || prix.amount === undefined
          ? null
          : { amount: Number(prix.amount), interval: String(prix.interval ?? "") },
    };
  });
}

export function entreeDuCatalogue(
  catalogue: readonly EntreeCatalogue[],
  id: string,
): EntreeCatalogue | undefined {
  return catalogue.find((e) => e.id === id);
}
