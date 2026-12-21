// DÉCLARATION UNIQUE des documents légaux et de leur état de publication.
//
// POURQUOI CE FICHIER EXISTE. L'index `/legal` énumérait ses entrées à la main. Rien, dans ce
// montage, n'empêchait les deux défauts symétriques :
//
//   - annoncer un document que le site ne sert pas — un mensonge par omission, et un lien mort ;
//   - servir un document que l'index n'annonce pas — un document publié que personne ne trouve.
//
// Les deux sont invisibles à la relecture, parce qu'ils vivent dans DEUX endroits qu'on ne lit
// jamais ensemble : le JSX de l'index, et l'arborescence de `app/`. Cette déclaration les met
// côte à côte, et un banc va vérifier qu'ils s'accordent.
//
// CE QUE CE FICHIER NE FAIT PAS, ET POURQUOI.
//
// 1. Il NE PORTE AUCUN NUMÉRO DE VERSION. Ce serait une troisième copie d'un chiffre déjà peu
//    fiable : mesuré le 21/12/2026, `legal/cgv.md` compte QUATRE contenus distincts sur `main`
//    qui déclarent tous « Version 2.0 — en vigueur le 21 novembre 2026 », dont deux écrits en
//    DÉCEMBRE, après cette date d'effet. Recopier ce numéro ici le rendrait seulement plus
//    difficile à corriger. La structuration de l'en-tête de version est portée à Marc.
//
// 2. Il NE DÉCRIT PAS les documents que le site ne peut pas encore servir. Leur nombre et leur
//    nature diraient, dans un dépôt PUBLIC (`gangster-nerd/textos-site`, visibilité vérifiée le
//    21/12/2026), quelles obligations légales manquent encore à l'éditeur. L'absence d'une page
//    se constate déjà ; en dresser la liste commentée est un autre geste.
//
// 3. Il NE SERT PAS de page d'attente. Un document contractuel absent ne reçoit pas de page :
//    la route n'est pas engendrée. C'est la seule posture qui ne puisse pas, par accident,
//    publier un document incomplet — un gabarit vide qu'on remplit est un gabarit qu'on peut
//    remplir à moitié.

export type EtatDocumentLegal =
  /** Une page est engendrée et sert le document. */
  | "servi"
  /** Le site déclare publiquement ne pas publier ce document, et dit où l'obtenir. */
  | "remis_sur_demande";

export type DocumentLegal = {
  /** La route servie, ou `null` lorsqu'il n'y en a pas. */
  readonly chemin: string | null;
  /** L'intitulé affiché par l'index, dans la langue du document. */
  readonly intitule: string;
  /** La langue DU DOCUMENT, qui n'est pas forcément celle de l'index qui le liste. */
  readonly langue: "fr" | "en";
  readonly etat: EtatDocumentLegal;
  /** Le markdown qui porte le texte, relatif à la racine du dépôt, s'il y en a un. */
  readonly source: string | null;
};

export const DOCUMENTS_LEGAUX: readonly DocumentLegal[] = [
  {
    chemin: "/legal/cgv",
    intitule: "Conditions générales de vente et d'utilisation",
    langue: "fr",
    etat: "servi",
    source: "legal/cgv.md",
  },
  {
    chemin: "/legal/offres-et-tarifs",
    intitule: "Annexe « Offres et tarifs »",
    langue: "fr",
    etat: "servi",
    source: "legal/offres-et-tarifs.md",
  },
  {
    // Document ANGLAIS listé par un index français : l'index doit le déclarer, sinon un lecteur
    // francophone clique un intitulé français et atterrit sur un texte qu'il ne lit peut-être pas.
    chemin: "/privacy",
    intitule: "Privacy",
    langue: "en",
    etat: "servi",
    source: null,
  },
  {
    chemin: null,
    intitule: "Contrat de sous-traitance (DPA)",
    langue: "fr",
    etat: "remis_sur_demande",
    source: null,
  },
  {
    chemin: null,
    intitule: "Liste des sous-traitants",
    langue: "fr",
    etat: "remis_sur_demande",
    source: null,
  },
];

/** Les documents que l'index a le droit d'annoncer comme atteignables. */
export function documentsServis(): readonly DocumentLegal[] {
  return DOCUMENTS_LEGAUX.filter((d) => d.etat === "servi");
}

/** Ceux que le site déclare ne pas publier. */
export function documentsRemisSurDemande(): readonly DocumentLegal[] {
  return DOCUMENTS_LEGAUX.filter((d) => d.etat === "remis_sur_demande");
}
