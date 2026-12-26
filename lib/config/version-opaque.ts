// L'IDENTIFIANT DE VERSION SERVI — opaque, stable, univoque.
//
// ─── LA DÉCISION DE MARC, DU 26/12/2026 ──────────────────────────────────────────────────────
//
//   « Je privilégie un identifiant de version public OPAQUE, STABLE et UNIVOQUE, permettant de
//     retrouver EN INTERNE le SHA complet correspondant. Je ne souhaite pas exposer publiquement
//     le nom du dépôt GitHub, les branches de développement ou les métadonnées techniques
//     internes inutiles. Réutilise les mécanismes existants autant que possible. »
//
// CE MODULE REMPLACE `site/version-servie`, qui publiait exactement les trois choses exclues : le
// SHA complet en clair, le nom du dépôt, et le nom de branche. Ce lot-là avait été conçu pour que
// le critère `VERSION` soit tenu LITTÉRALEMENT — « un testeur établit LUI-MÊME le SHA servi » — et
// personne n'avait tranché entre ce critère et la confidentialité. Marc a tranché, dans l'autre
// sens, et sa décision prime sur l'intention du lot.
//
// ─── CE QUI EST CONSERVÉ DU LOT PRÉCÉDENT, ET POURQUOI ───────────────────────────────────────
//
//   • `null` hors déploiement, JAMAIS de valeur d'attente. Un identifiant inventé serait pire
//     qu'aucun : un testeur qui le voit cesse de chercher. Si l'environnement ne fournit pas de
//     SHA valide, rien n'est rendu.
//   • rendu dans le pied de page, donc sur CHAQUE page servie.
//   • l'environnement est reçu en PARAMÈTRE, jamais lu globalement : sans ça, aucune branche ne
//     serait éprouvable.
//
// ─── CE QUI EST RETIRÉ ───────────────────────────────────────────────────────────────────────
//
//   le SHA complet · le nom du dépôt · le nom de branche · l'horodatage de build
//
// L'HORODATAGE EST RETIRÉ PAR RAISONNEMENT, pas par prudence. Marc demande d'éviter « toute
// complexité disproportionnée ». Or l'identifiant est déjà univoque : deux déploiements du MÊME
// commit SONT la même version, et l'heure de build ne les distingue qu'en tant que déploiements,
// ce que le critère ne demande pas. Il coûtait en plus une variable passée par le script de build.
// Le remettre tient en une ligne si Marc le veut.
//
// ─── LE MÉCANISME EST RÉUTILISÉ, PAS INVENTÉ ─────────────────────────────────────────────────
//
// `sha256(SHA)[:12]` est la convention que le PRODUIT sert déjà sous `data-served-revision`.
//
//   LA RÉSERVE EST LEVÉE, le 26/12/2026, et par une mesure. Elle disait : « je n'ai pas pu lire
//   l'implémentation du produit » — mon clone est au 03/12, trois semaines avant l'apparition de
//   l'attribut, et je ne l'écris pas pour aller le chercher. J'ai donc demandé à la session qui
//   détient le dépôt du produit la seule chose qui manquait : les SHA complets correspondant à
//   deux identifiants servis. Avec eux, j'ai recalculé moi-même, ici.
//
//   TROIS PAIRES, TROIS CONCORDANCES : les deux du produit, et celle que sert ce dépôt. L'entrée
//   est le SHA complet en minuscules, l'algorithme `sha256`, la sortie ses douze premiers
//   hexadécimaux. Le produit la déclare sous le nom `revisionIdFromSha`, avec pour opérande
//   `commit_sha_hex_lowercase`.
//
//   LA NORMALISATION N'ÉTAIT DONC PAS UNE PRÉCAUTION : c'est l'opérande que le produit nomme. Sur
//   la même entrée, minuscules et majuscules donnent deux identifiants entièrement différents —
//   vérifié. Sans elle les deux surfaces divergeraient au premier hébergeur qui change de casse.
//
//   LES SHA DU PRODUIT NE SONT PAS ÉCRITS ICI, ni dans le message de ce commit. Ce dépôt est
//   public, et des identifiants de commit d'un dépôt privé y seraient exactement la métadonnée
//   interne que la décision de Marc exclut. La vérification a eu lieu ; sa trace publique est
//   l'aller-retour que `tests/version-opaque.test.ts` rejoue sur CE dépôt.
//
// Côté vitrine, `createHash("sha256")` est déjà employé par `lib/config/modalites-produit.ts` et
// `lib/config/catalogue-produit.ts`. Aucune dépendance ajoutée, aucune infrastructure nouvelle.
//
// ─── CE QUE L'IDENTIFIANT TIENT, ET CE QU'IL NE TIENT PAS ────────────────────────────────────
//
//   opaque     il ne laisse rien lire du dépôt, de la branche, ni du SHA
//   stable     même commit → même identifiant, à toute heure et sur toute machine
//   univoque   48 bits ; le dépôt devrait porter ~2 × 10^7 commits pour qu'une collision
//              devienne seulement probable
//   résoluble  EN INTERNE uniquement, par `scripts/resoudre-revision.ts`, qui parcourt les
//              commits du dépôt. C'est le sens exact de la décision : retrouver le SHA suppose
//              d'avoir le dépôt. Un testeur public établit LA VERSION, jamais le SHA.
//
// Ce dernier point est l'écart avec le critère `VERSION` pris au mot. Il est remonté à Marc ; il
// n'est pas tranché ici, et ce module ne prétend pas le clore.
import { createHash } from "node:crypto";

/** Un SHA de commit git, tel que l'hébergeur le publie. */
const SHA_COMPLET = /^[0-9a-f]{40}$/i;

/** Longueur de l'identifiant public, en caractères hexadécimaux. */
export const LONGUEUR_REVISION = 12;

/**
 * L'identifiant opaque d'un SHA complet.
 *
 * LA NORMALISATION EN MINUSCULES N'EST PAS COSMÉTIQUE : `sha256("ABC…")` et `sha256("abc…")` ne
 * donnent pas le même condensé. Sans elle, un hébergeur qui publierait le SHA en majuscules
 * produirait un AUTRE identifiant pour LE MÊME commit — l'identifiant cesserait d'être stable,
 * qui est la deuxième des trois propriétés demandées. Vercel le publie en minuscules aujourd'hui ;
 * la garde ne coûte rien et ne dépend pas de ce qu'il fera demain.
 */
export function revisionDepuisSha(shaComplet: string): string {
  return createHash("sha256").update(shaComplet.toLowerCase()).digest("hex").slice(0, LONGUEUR_REVISION);
}

/**
 * L'identifiant à servir, ou `null` si l'environnement n'en fournit pas de valide.
 *
 * L'ENVIRONNEMENT EST REÇU, JAMAIS LU GLOBALEMENT. `process.env` rendrait les deux branches
 * inéprouvables : on ne peut pas éprouver l'absence d'une variable qu'on ne contrôle pas. Le type
 * est volontairement `Record<string, string | undefined>` et non `NodeJS.ProcessEnv`, qui exige
 * `NODE_ENV` dans ce dépôt et obligerait chaque appelant à en fabriquer un.
 */
export function revisionServie(env: Readonly<Record<string, string | undefined>>): string | null {
  const sha = env.VERCEL_GIT_COMMIT_SHA;
  if (sha === undefined || !SHA_COMPLET.test(sha)) return null;
  return revisionDepuisSha(sha);
}
