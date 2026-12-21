/**
 * LES MODALITÉS DES OFFRES, ÉPINGLÉES — l'autorité des quotas, des durées et des sorties.
 *
 * `MODALITES` : rendre compréhensibles « les conditions des offres, les quotas, la durée, la
 * distinction entre Découverte et essai, les conditions de sortie », avec EXCLUSIVEMENT les
 * conditions commerciales effectivement établies et AUCUNE obligation commerciale nouvelle.
 *
 * ─── POURQUOI UNE PROJECTION ÉPINGLÉE, ET NON UNE TABLE RECOPIÉE ───────────────────────────────
 *
 * La lane Facturation a refusé de m'envoyer des nombres, et elle a eu raison : « si je t'envoie des
 * nombres, tu les recopies, et nous avons deux déclarations du même fait ». Elle a produit à la
 * place une projection commitée, régénérable (`pnpm billing:offers:snapshot` chez elle) et tenue en
 * phase par une garde qui échoue tant qu'elle n'est pas régénérée après un changement du catalogue
 * ou de l'offre d'essai. Une copie périmée ici se voit D'ABORD chez elle.
 *
 * J'avais demandé « le fichier source du view-model ». C'était une erreur d'analogie : un module
 * TypeScript ne s'épingle pas depuis ce dépôt — il faudrait l'exécuter contre un catalogue qu'on
 * n'a pas, et on finirait par recopier des nombres. Ce qui marche dans l'épinglage de
 * `catalog-expected.json` n'est pas « un fichier source », c'est UN FICHIER DE DONNÉES DÉRIVÉ.
 *
 * ─── LA PÉRIODICITÉ EST UNE DONNÉE, PAS UN ADJECTIF ────────────────────────────────────────────
 *
 * C'est la ligne où une surface se trompe en écrivant vite. Chaque quota porte son `regime` :
 *
 *   monthly          renouvelé chaque mois
 *   allowance        une capacité simultanée, pas un compteur qui se vide
 *   once             accordé UNE SEULE FOIS, jamais renouvelé
 *   once_for_trial   plafonné pour TOUTE LA DURÉE de l'essai, pas par mois
 *
 * Les identifiants restent en anglais à dessein : ce sont des clés, pas de la copie. La traduction
 * appartient à la surface, et elle ne doit jamais pouvoir CHOISIR la périodicité.
 *
 * ─── CE QUE CE MODULE INTERDIT D'ÉCRIRE ────────────────────────────────────────────────────────
 *
 * « Pro gratuit pendant 14 jours » est FAUX et créerait l'obligation que le mandat interdit :
 * l'essai porte un dixième du suivi mensuel de Pro et un septième de ses contenus, et ses deux
 * compteurs commerciaux sont plafonnés pour toute la durée, là où les trois autres sont bien ceux
 * de Pro. Trois colonnes, pas deux.
 *
 * `exit` vaut `null` sur l'offre payante : la sortie n'est PAS établie. Facturation ne la porte pas
 * parce que son contenu vit dans les CGV, hors de son dépôt — et je l'ai lu dans le mien : l'article
 * 11.2 annonce une résiliation « depuis son espace ou par courriel à [[CONTACT-À-DÉFINIR]] ».
 * **Même en le lisant, ce n'est pas publiable** : la moitié du moyen annoncé est un gabarit non
 * rempli. Écrire « résiliable à tout moment » serait l'obligation nouvelle, créée en voulant bien
 * faire.
 */

import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";

export const MODALITES_PATH = "product-catalog/textos-v0.offer-comparison.json";
export const MODALITES_SHA256_PATH = `${MODALITES_PATH}.sha256`;

/**
 * La référence du dépôt produit dont cette projection est tirée : le commit qui AJOUTE le fichier,
 * vérifié par `git log -1 -- <le fichier>`, et non une tête de branche. Un épinglage date ce qu'il
 * contient.
 */
export const MODALITES_REF = "306ec108c1d815269fc0827d43d3ab983d4aea5f";

/** Les trois colonnes que le produit distingue. `trial` n'est pas `paid` au rabais. */
export type GenreOffre = "discovery" | "trial" | "paid";

/** La périodicité d'un quota. Jamais déduite d'un libellé : lue. */
export type Regime = "monthly" | "allowance" | "once" | "once_for_trial";

export interface QuotaOffre {
  readonly featureId: string;
  readonly included: number;
  readonly regime: Regime;
}

export interface Offre {
  readonly kind: GenreOffre;
  readonly planId: string;
  /** Durée en jours, ou `null` quand l'offre n'en a pas. */
  readonly durationDays: number | null;
  readonly cardRequired: boolean;
  readonly quotas: readonly QuotaOffre[];
  /**
   * La sortie. `null` signifie NON ÉTABLIE — pas « aucune ». Une surface ne doit rien en dire.
   */
  readonly exit: { readonly kind: string; readonly planId?: string } | null;
}

/**
 * Charge la projection épinglée ET vérifie sa somme. Une copie dont la somme ne correspond pas
 * n'est pas une autorité : elle est jetée bruyamment plutôt que lue.
 */
export function chargerModalites(racine: string = process.cwd()): readonly Offre[] {
  const brut = readFileSync(path.join(racine, MODALITES_PATH), "utf8");
  const attendue = readFileSync(path.join(racine, MODALITES_SHA256_PATH), "utf8").trim();
  const obtenue = createHash("sha256").update(brut).digest("hex");
  if (obtenue !== attendue) {
    throw new Error(
      `${MODALITES_PATH} : somme divergente — attendue ${attendue}, obtenue ${obtenue}. ` +
        `Ré-importer depuis ${MODALITES_REF} plutôt que corriger l'une des deux.`,
    );
  }
  const parsed: unknown = JSON.parse(brut);
  if (!Array.isArray(parsed) || parsed.length === 0) {
    // TÉMOIN DE NON-VACUITÉ AU CHARGEMENT : une projection vidée doit ÉCHOUER, jamais passer au
    // vert faute de sujet. Une page qui rendrait zéro colonne n'annoncerait rien, en silence.
    throw new Error(`${MODALITES_PATH} est VIDE ou malformé : les modalités n'ont plus de sujet.`);
  }
  return parsed as readonly Offre[];
}

/** L'offre d'un genre donné, ou `undefined`. */
export function offreDeGenre(offres: readonly Offre[], kind: GenreOffre): Offre | undefined {
  return offres.find((o) => o.kind === kind);
}

/** Le quota d'une capacité dans une offre, ou `undefined`. */
export function quota(offre: Offre, featureId: string): QuotaOffre | undefined {
  return offre.quotas.find((q) => q.featureId === featureId);
}
