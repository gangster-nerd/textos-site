// LA DONNÉE DES TARIFS, UNE SEULE FOIS DANS CE DÉPÔT.
//
// ───────────────────────────────────────────────────────────────────────────────────────────────
// CE FICHIER N'EST PAS L'AUTORITÉ. Décision du 13/12/2026.
//
// L'autorité de référence sur les prix est le CATALOGUE CODÉ DU PRODUIT (`AGENTS.md` F4 :
// `autumn/autumn.config.ts`, dans l'autre dépôt). Ce fichier-ci existe pour qu'il n'y ait pas
// DEUX sources dans le dépôt du site — une page de présentation et une annexe contractuelle qui
// divergeraient en silence.
//
// Donc : si un jour ces montants et le catalogue produit divergent, c'est un DÉFAUT À SIGNALER,
// pas à réconcilier ici. Corriger localement masquerait la divergence au lieu de la rendre
// visible, et ferait de ce fichier la troisième autorité qu'il est censé éviter.
//
// Ce qui EST vérifié automatiquement : que ces montants correspondent à l'annexe contractuelle
// servie (`legal/offres-et-tarifs.md`), par `tests/tarifs-une-seule-source.test.ts`. L'annexe
// n'est jamais calculée — sa page la rend verbatim, et son en-tête l'exige : « un document qui
// engage ne doit pas pouvoir différer selon le moment où il est lu ». La garde compare, elle ne
// dérive pas.
// ───────────────────────────────────────────────────────────────────────────────────────────────

/** Le facteur annuel de l'annexe, §1 : « dix mois facturés pour douze mois de service ». */
export const MOIS_FACTURES_PAR_AN = 10;

export interface Offre {
  readonly nom: string;
  /** En euros hors taxes, par mois. `null` pour l'offre gratuite. */
  readonly prixMensuel: number | null;
  /** Vrai si l'offre existe en périodicité annuelle (annexe §1, « Périodicité annuelle »). */
  readonly annuelDisponible: boolean;
  readonly suiviParMois: string;
  readonly contenusLivres: string;
  readonly espacesDeMesure: string;
  /**
   * LES DEUX DERNIÈRES LIGNES DU TABLEAU §1, ajoutées le 23/12/2026.
   *
   * `clesApiActives` est un NOMBRE NU, comme `espacesDeMesure` : il se sert dans les deux langues
   * sans rien traduire. Sa valeur Agence (25) porte une réserve dans le catalogue produit — « 
   * valeurs provisoires, absentes du registre » — mais l'annexe CONTRACTUELLE la publie, et c'est
   * elle qui engage. La réserve porte sur l'origine du chiffre, pas sur ce qui est dû.
   *
   * `reobservation` est de la PROSE FRANÇAISE (« une photo tous les 15 jours »). Aucun équivalent
   * anglais n'existe dans ce dépôt — ni dans `lib/i18n`, ni dans `legal/`. Elle est donc servie en
   * français seulement, comme `suiviParMois` et `contenusLivres`, et pour la même raison : écrire
   * sa traduction serait une expression commerciale sans source contractuelle.
   */
  readonly clesApiActives: string;
  readonly reobservation: string;
}

/** Annexe §1 — « Les offres principales », dans l'ordre du tableau. */
export const OFFRES: readonly Offre[] = [
  {
    nom: "Découverte",
    prixMensuel: null,
    annuelDisponible: false,
    suiviParMois: "150 unités",
    contenusLivres: "1, une seule fois",
    espacesDeMesure: "1",
    clesApiActives: "2",
    reobservation: "une photo tous les 15 jours",
  },
  {
    nom: "Essentiel",
    prixMensuel: 89,
    annuelDisponible: true,
    suiviParMois: "2 000 unités",
    contenusLivres: "5 par mois",
    espacesDeMesure: "1",
    clesApiActives: "10",
    reobservation: "hebdomadaire",
  },
  {
    nom: "Pro",
    prixMensuel: 249,
    annuelDisponible: true,
    suiviParMois: "5 000 unités",
    contenusLivres: "20 par mois",
    espacesDeMesure: "3",
    clesApiActives: "10",
    reobservation: "hebdomadaire",
  },
  {
    nom: "Agence",
    prixMensuel: 690,
    annuelDisponible: true,
    suiviParMois: "15 000 unités",
    contenusLivres: "50 par mois",
    espacesDeMesure: "10",
    clesApiActives: "25",
    reobservation: "hebdomadaire",
  },
];

export interface Recharge {
  readonly nom: string;
  readonly contenu: string;
  readonly prix: number;
  readonly validite: string;
  /**
   * LA DÉCOMPOSITION, pour la page ANGLAISE — et pourquoi `contenu` n'est pas remplacé.
   *
   * `contenu` et `validite` sont les mots de l'ANNEXE CONTRACTUELLE, verbatim : son § 5 écrit
   * « 1 000 unités de suivi » et « 12 mois ». Les dériver d'une composition ferait dépendre le
   * texte français d'un format, alors qu'il doit rester ce que le contrat dit. Ils ne bougent pas.
   *
   * `quantite` et `compteur` existent pour la seule page anglaise, qui servait jusqu'ici ces
   * chaînes FRANÇAISES à un acheteur anglophone. L'étiquette anglaise n'est pas inventée : elle
   * vient de `MODALITES_COPY.en.compteurs`, qui porte déjà « Tracking units » et
   * « Delivered contents ». `tests/recharges-bilingues.test.ts` vérifie que la décomposition
   * s'accorde avec la chaîne française — deux représentations d'un fait ne doivent pas dériver.
   */
  readonly quantite: number;
  readonly compteur: "tracking_units" | "delivered_contents";
  readonly validiteMois: number;
}

/** Annexe §5 — « Recharges prépayées ». */
export const RECHARGES: readonly Recharge[] = [
  { nom: "Suivi", contenu: "1 000 unités de suivi", quantite: 1000, compteur: "tracking_units", prix: 39, validite: "12 mois", validiteMois: 12 },
  { nom: "Contenus", contenu: "5 contenus livrés", quantite: 5, compteur: "delivered_contents", prix: 39, validite: "12 mois", validiteMois: 12 },
  { nom: "Pack Conquête", contenu: "25 contenus livrés", quantite: 25, compteur: "delivered_contents", prix: 149, validite: "12 mois", validiteMois: 12 },
];

/**
 * LES OFFRES PAYANTES — DÉRIVÉES, jamais énumérées à la main.
 *
 * L'annexe §5 écrit : « Les recharges sont **réservées aux offres payantes**. Elles ne sont pas
 * proposées à l'offre Découverte. » La page de tarifs omettait cette phrase : un prospect sur
 * Découverte y lisait qu'il peut recharger 1 000 unités pour 39 €, et il ne le peut pas.
 *
 * POURQUOI UNE DÉRIVATION ET NON TROIS NOMS ÉCRITS. Écrire « Essentiel, Pro, Agence » serait exact
 * aujourd'hui et faux le jour où une offre payante s'ajoute — la colonne mentirait sans que rien
 * ne change dans ce fichier. Le critère de l'annexe est « payante » ; le prix est ce qui le dit.
 *
 * Le produit tient la même règle de son côté (`ADD_ON_ELIGIBILITY`, catalogue de facturation :
 * `essentiel | pro | agence`), mais il est dans l'autre dépôt et la vitrine ne le lit pas. C'est
 * l'ANNEXE qui fait foi ici, comme pour les noms d'offres.
 */
export const OFFRES_PAYANTES: readonly string[] = OFFRES.filter(
  (o) => o.prixMensuel !== null,
).map((o) => o.nom);

/** Annexe §4 — « Options ». Le prix annuel y est AFFICHÉ, ce qui démontre le facteur. */
export const OPTION_CLIENT_SUPPLEMENTAIRE = {
  nom: "Client supplémentaire",
  /** Traduit, avec le nom contractuel : c'est sous ce nom que l'annexe et la facture le portent. */
  nomEn: "Additional client (“Client supplémentaire” in the contract)",
  prixMensuel: 49,
  prixAnnuel: 490,
  reserveA: "Agence",
} as const;

/**
 * Le prix annuel d'une offre, DÉRIVÉ de la règle de l'annexe et non saisi à la main.
 *
 * L'annexe énonce la règle sans donner les montants pour les trois offres — mais elle les donne
 * pour l'option « Client supplémentaire » : 49 € par mois, 490 € par an. Le facteur y est donc
 * démontré avec ses propres chiffres, pas supposé. Les saisir à la main créerait trois nombres
 * de plus à maintenir pour une multiplication.
 */
export function prixAnnuel(offre: Offre): number | null {
  if (offre.prixMensuel === null || !offre.annuelDisponible) return null;
  return offre.prixMensuel * MOIS_FACTURES_PAR_AN;
}
