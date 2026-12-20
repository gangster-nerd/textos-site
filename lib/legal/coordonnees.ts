/**
 * LE CANAL DE CONTACT DU CONTRAT — un seul emplacement déclaré, cinq emplois.
 *
 * ─── LE DÉFAUT, mesuré le 20/12/2026 sur l'export de production ────────────────────────────────
 *
 *   legal/cgv.md         5 occurrences de `[[CONTACT-À-DÉFINIR]]`, articles 1, 7.2, 11.2, 15.1, 19.3
 *   out/legal/cgv.html  10 — cinq visibles, cinq dans la charge React
 *   out/legal/cgv.txt    5
 *
 * Le contrat désigne **cinq fois un destinataire qui n'existe pas** : pour signaler un accès non
 * autorisé, pour résilier, pour demander un export de données, pour recevoir les notifications.
 * Un lecteur voit un gabarit non rempli dans un document qui engage.
 *
 * Le marqueur n'est pas un oubli : il a REMPLACÉ, le 03/12/2026, l'adresse personnelle de l'éditeur
 * qui était servie publiquement (`docs/chantiers/cgv-coordonnees-20261203/FICHE.md`). Il a donc
 * corrigé un défaut plus grave, et il en est devenu un à son tour.
 *
 * ─── POURQUOI CE N'EST PAS UNE VARIABLE D'ENVIRONNEMENT ────────────────────────────────────────
 *
 * J'allais en écrire une. `app/(fr)/legal/cgv/page.tsx` l'interdit, et sa raison est bonne :
 *
 *   « Rien n'est reformulé ici, et aucune donnée n'est injectée à l'exécution : un document qui
 *     engage ne doit pas pouvoir différer selon le moment où il est lu. Le diff du fichier est la
 *     seule trace d'un changement de version, et c'est voulu. »
 *
 * Une adresse venant de l'environnement ferait varier le CONTRAT selon le déploiement, sans trace
 * dans le dépôt. La valeur vit donc ICI, commitée : elle ne peut changer que par un diff, daté et
 * attribué, ce que la doctrine du document exige.
 *
 * ─── CE QUE CE MODULE FAIT, ET CE QU'IL NE FAIT PAS ────────────────────────────────────────────
 *
 * Il raccorde l'emplacement. **Il ne choisit pas la valeur** : publier un canal de contact dans un
 * document juridique est une décision de Marc, et `CONTACT_DU_CONTRAT` reste `null` jusqu'à ce
 * qu'il la prenne. Tant qu'elle l'est, le marqueur reste servi — c'est l'état actuel, rendu
 * VISIBLE et COMPTÉ au lieu d'être subi.
 *
 * Le jour où la valeur est posée, les cinq emplois la prennent ensemble, sans qu'on édite cinq
 * lignes d'un contrat à la main.
 */

/** Le marqueur tel qu'il est écrit dans `legal/cgv.md`. */
export const MARQUEUR_CONTACT = "[[CONTACT-À-DÉFINIR]]";

/**
 * LE CANAL DE CONTACT PUBLIÉ DANS LE CONTRAT.
 *
 * `null` tant que Marc ne l'a pas arrêté. Y écrire une adresse est un acte de publication
 * juridique : elle engage l'éditeur sur un moyen de le joindre, dans un document qui fixe des
 * délais de résiliation et des droits d'export de données.
 *
 * NE PAS Y METTRE une adresse personnelle : c'est exactement ce que le lot du 03/12 a retiré.
 */
export const CONTACT_DU_CONTRAT: string | null = null;

/** Un emploi du marqueur dans le contrat : son article, et ce que cet article promet. */
export interface EmploiDuContact {
  /** Numéro d'article tel qu'il figure dans `legal/cgv.md`. */
  readonly article: string;
  /** Ce que cet article engage l'éditeur à recevoir ou à traiter par ce canal. */
  readonly engage: string;
}

/**
 * LES CINQ EMPLOIS, relevés dans `legal/cgv.md` le 20/12/2026.
 *
 * Cette liste n'est pas décorative : le banc l'éprouve contre le fichier, donc un sixième emploi
 * ajouté sans être déclaré ici fait rougir. Un contrat qui gagne une promesse de contact sans
 * qu'on le sache est précisément ce qu'il faut empêcher.
 */
export const EMPLOIS_DU_CONTACT: readonly EmploiDuContact[] = [
  // CORRECTION D'UN RELEVÉ QUE J'AI MOI-MÊME DIFFUSÉ. J'ai rapporté « articles 1, 7.2, 11.2, 15.1
  // et 19.3 », et d'autres sessions l'ont repris. Le premier emploi n'est PAS dans l'article 1 :
  // il est dans le PRÉAMBULE, à la clause qui identifie les parties — « Les présentes conditions
  // sont conclues entre : — l'Éditeur : … joignable à … ». Le « 1 » venait de l'ordre
  // d'apparition, pas du document. Vérifié ligne 8, qui ne suit aucun article numéroté.
  { article: "préambule", engage: "l'identification de l'Éditeur et le moyen légal de le joindre." },
  { article: "7.2", engage: "le signalement sans délai d'une utilisation non autorisée des accès." },
  { article: "11.2", engage: "la résiliation d'un abonnement payant par courriel." },
  { article: "15.1", engage: "l'export des données, le changement de fournisseur et l'effacement (Data Act, chapitre VI)." },
  { article: "19.3", engage: "la réception des notifications contractuelles adressées à TextOS." },
];

/**
 * Le texte du contrat, canal de contact résolu.
 *
 * Tant que `CONTACT_DU_CONTRAT` est `null`, le texte est rendu INCHANGÉ : le marqueur reste servi.
 * C'est délibéré — masquer le trou par une formule d'attente écrirait une clause que personne n'a
 * validée, et un contrat ne se répare pas en le reformulant soi-même.
 */
export function resoudreContactDuContrat(texte: string): string {
  if (CONTACT_DU_CONTRAT === null) return texte;
  return texte.split(MARQUEUR_CONTACT).join(CONTACT_DU_CONTRAT);
}

/** Combien de fois le marqueur figure dans ce texte. */
export function compterMarqueurs(texte: string): number {
  return texte.split(MARQUEUR_CONTACT).length - 1;
}
