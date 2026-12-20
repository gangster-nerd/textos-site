// LA FRAÎCHEUR DU MANIFESTE ÉPINGLÉ — la garde qui manquait à la matrice.
//
// POURQUOI ELLE EXISTE, et c'est une faute de ma main qui l'a rendue nécessaire. Les trois
// incréments de la matrice de référence ont été calculés contre `product-manifest/`, dont la somme
// et l'intégrité étaient vérifiées — et dont l'ACTUALITÉ ne l'était pas. Mesuré le 20/12/2026 :
//
//   product-manifest/ sur main        d1b8b5055 · 2026-08-08 · v3 · 16 entités
//   le même fichier sur l'import      87510cea8 · 2026-12-19 · v4 · 40 entités
//
// Sept des dix verdicts de la matrice changeaient entre les deux. Un « ORPHELINE : aucune capacité
// au manifeste » devenait une capacité `implemented` et `public_beta`. J'ai présenté des verdicts
// d'août comme l'état du produit.
//
// ───────────────────────────────────────────────────────────────────────────────────────────────
// POURQUOI AUCUN SEUIL DE TEMPS, et c'est la partie que je refuse d'inventer.
//
// Un seuil en jours demanderait une cadence de réépinglage. Ce dépôt n'en a pas : il porte DEUX
// épinglages, séparés de 133 jours. **Un intervalle n'est pas une cadence**, et un seuil tiré d'un
// seul écart serait un chiffre habillé en mesure — exactement ce que ce dépôt passe deux jours à
// retirer.
//
// ET « DISTANCE AU TRONC » NE MARCHE PAS NON PLUS. Mesuré dans le clone produit :
//   origin/main   91b6180b9   2026-10-01   n'a pas bougé depuis octobre
//   le tip du jour            2026-12-20   N'EST PAS un ancêtre de main
//   944 refs, les plus récentes datées du jour, toutes des branches
// Le développement ne se fait pas sur `main`. Deux sessions ont mesuré « 5755 commits de retard »
// et « 1 commit de retard » sur ce même fichier, et les deux chiffres sont faux pour la même
// raison : ils comparent à une référence qui n'est pas le tronc.
//
// CE QUE CETTE GARDE COMPARE DONC : le manifeste épinglé contre LE PLUS FRAIS DES ÉPINGLAGES QUE
// CE DÉPÔT PORTE. Aucun nombre arbitraire, aucune référence extérieure, et elle attrape exactement
// le cas d'aujourd'hui — un réépinglage existe, poussé, non fusionné, et la matrice l'ignore.

export interface Epinglage {
  /** D'où vient cette copie : une référence git de ce dépôt, ou le fichier de travail. */
  readonly origine: string;
  readonly snapshotCommit: string;
  /** Date du commit produit dont le manifeste est la projection, telle qu'il la porte lui-même. */
  readonly snapshotCommittedAt: string;
  readonly vocabulaire: number;
  readonly entites: number;
}

export type VerdictFraicheur =
  /** Aucun épinglage plus frais n'est présent dans le dépôt. */
  | "a_jour"
  /** Un épinglage plus frais existe ici même, sur une autre référence. */
  | "depasse_dans_le_depot"
  /** Rien à comparer : un seul épinglage connu. La garde le DIT au lieu de passer au vert. */
  | "sans_comparaison";

export interface ResultatFraicheur {
  readonly verdict: VerdictFraicheur;
  readonly epingle: Epinglage;
  /** Le plus frais trouvé ailleurs dans le dépôt, s'il y en a un de plus récent. */
  readonly plusFrais: Epinglage | null;
  /** Jours écoulés entre les deux dates, quand la comparaison a lieu. */
  readonly ecartJours: number | null;
}

function jours(a: string, b: string): number {
  const ms = Date.parse(b) - Date.parse(a);
  return Math.round(ms / 86_400_000);
}

/**
 * Compare l'épinglage courant aux autres épinglages trouvés dans le dépôt. Pur : l'appelant fournit
 * les copies, cette fonction ne lit ni git ni le disque — ce qui la rend éprouvable sans dépôt.
 */
export function comparerFraicheur(
  epingle: Epinglage,
  autres: readonly Epinglage[],
): ResultatFraicheur {
  const comparables = autres.filter((a) => a.snapshotCommit !== epingle.snapshotCommit);
  if (comparables.length === 0) {
    return { verdict: "sans_comparaison", epingle, plusFrais: null, ecartJours: null };
  }
  const plusFrais = comparables.reduce((meilleur, candidat) =>
    Date.parse(candidat.snapshotCommittedAt) > Date.parse(meilleur.snapshotCommittedAt)
      ? candidat
      : meilleur,
  );
  if (Date.parse(plusFrais.snapshotCommittedAt) <= Date.parse(epingle.snapshotCommittedAt)) {
    return { verdict: "a_jour", epingle, plusFrais: null, ecartJours: null };
  }
  return {
    verdict: "depasse_dans_le_depot",
    epingle,
    plusFrais,
    ecartJours: jours(epingle.snapshotCommittedAt, plusFrais.snapshotCommittedAt),
  };
}

/**
 * L'ÉTIQUETTE D'UN ÉPINGLAGE, en une ligne : « d1b8b5055 · 2026-08-08 · v3 · 16 entités ».
 *
 * Elle existe pour qu'une ligne SORTIE de son rapport reste réfutable. Un verdict collé dans un
 * message, cité dans une passation, lu six semaines plus tard, ne dit plus contre QUOI il a été
 * calculé — et c'est exactement la faute du 20/12/2026 : des verdicts d'août présentés comme l'état
 * du produit. La portée d'une mesure fait partie de la mesure, et l'omettre en affirme une fausse.
 *
 * Les deux rapports de `LIM` la partagent, pour qu'ils ne puissent pas nommer le même manifeste de
 * deux façons. Un même objet désigné différemment dans deux rapports est un troisième objet.
 */
export function etiquetteEpinglage(
  e: Pick<Epinglage, "snapshotCommit" | "snapshotCommittedAt" | "vocabulaire" | "entites">,
): string {
  return `${e.snapshotCommit.slice(0, 9)} · ${e.snapshotCommittedAt} · v${e.vocabulaire} · ${e.entites} entités`;
}
