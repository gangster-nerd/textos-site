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
// ET « DISTANCE AU TRONC » N'EST PAS MESURABLE ICI. J'ai d'abord écrit, dans ce même en-tête, que
// deux chiffres avancés sur ce fichier — « 5755 commits de retard » et « 1 commit de retard » —
// étaient faux parce qu'ils comparaient à `main`, que la doctrine produit (`AGENTS.md` N2) récuse
// au profit de la branche d'intégration `cert/textos-v1-e2e-20261023`. **Cette explication était
// fausse, et je l'ai corrigée après avoir vérifié l'instrument au lieu de la mesure.**
//
// Le clone produit est SUPERFICIEL : `.git/shallow` y porte 20 points de greffe, et l'historique de
// la branche d'intégration est coupé à dix-neuf racines artificielles datées du 17/11 au 10/12.
// Mesuré le 20/12/2026 dans ce clone :
//
//   git rev-parse --is-shallow-repository                      true
//   racines atteignables depuis l'épinglage d'août             1 — réelle, 2026-06-24
//   racines atteignables depuis la branche d'intégration      19 — TOUTES des greffes
//   rev-list --count d1b8b5055..branche d'intégration       2386 = le total atteignable du tip
//
// La dernière ligne est le signe : git ne voit AUCUN historique commun entre les deux. Donc
// « d1b8b5055 est-il un ancêtre du tronc » n'a pas de réponse DANS CE CLONE — la base de fusion,
// s'il y en a une, est au-delà des greffes, et le `NON` que rend `--is-ancestor` est un artefact de
// troncature, pas un fait.
//
// ET « 5755 » N'EST PAS UN ARTEFACT : je l'avais écrit ici, et c'était faux à mon tour. La session
// qui l'a mesuré travaille dans un AUTRE conteneur, dont le clone est complet — pas de
// `.git/shallow`, une seule racine des deux côtés — et son relevé se referme sur lui-même :
//
//   total atteignable du tronc        5850
//   rev-list d1b8b5055..tronc         5755
//   total atteignable de d1b8b5055      95      →  95 + 5755 = 5850   ✓
//
// Je ne peux pas le reproduire, mais je peux le corroborer à moitié, et je l'ai fait : dans MON
// clone, `rev-list --count d1b8b5055` rend 95 aussi, sur une racine réelle du 2026-06-24. La lignée
// de l'épinglage est intacte chez moi ; c'est le côté TRONC qui est coupé — 2386 atteignables contre
// ses 5850. **Son chiffre est une distance. Le mien — `d1b8b5055..origin/main`, soit 1 — n'en était
// pas une, sur un historique coupé ET contre une référence que la doctrine récuse.**
//
// DEUX LEÇONS, et la seconde a coûté deux corrections de ce même en-tête.
//
//   1. J'ai d'abord réfuté un chiffre par la bonne conclusion et la mauvaise raison. Une réfutation
//      exacte pour un motif faux ressemble en tout point à une réfutation juste, et elle se propage
//      pareillement.
//   2. Puis j'ai réfuté un chiffre juste en généralisant depuis mon conteneur. Chaque session a le
//      sien. AVANT DE RÉFUTER UN RELEVÉ, VÉRIFIER QU'ON REGARDE LE MÊME OBJET QUE SON AUTEUR — la
//      même journée a produit la même faute sur `origin/main` produit contre vitrine, et sur le
//      manifeste épinglé contre sa source.
//
// CE QUI RESTE VRAI DES DEUX CLONES, et qui suffit seul à fonder cette garde : elle ne peut pas
// s'appuyer sur une ancestralité que le clone de CETTE session ne sait pas calculer.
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
