// LA MATRICE DE RÉFÉRENCE — troisième colonne : OÙ une capacité est ANNONCÉE.
//
// Décision de Marc du 20/12/2026 (`LIM`) : « La vérité commerciale doit être établie à partir des
// capacités réellement disponibles et des engagements applicables. […] Une seule matrice de
// référence, maintenue à jour et vérifiable. »
//
// ───────────────────────────────────────────────────────────────────────────────────────────────
// POURQUOI CE MODULE EXISTE, ET CE QU'IL NE REFAIT PAS.
//
// `lib/product-manifest/drift.ts` confronte DÉJÀ deux déclarations — le registre de ce dépôt et le
// manifeste du produit — par capacité, sur les surfaces, avec son asymétrie bloquant / rapporté.
// `verify:product-manifest` l'exécute. Ce module ne le réimplémente pas et ne le contredit pas.
//
// IL AJOUTE LA DIMENSION QUI MANQUAIT, et son absence a un coût mesuré. Le 20/12, l'accueil
// français promet au présent quatre choses que le manifeste épinglé classe `internal_only`, dont
// un dépôt WordPress qui n'a AUCUNE entité :
//
//   « propose la page à créer ou à améliorer »   → opportunity-brief        internal_only
//   « rédige un brouillon sourcé »               → structured-generation    internal_only
//   « déposé dans votre WordPress »              → aucune capacité
//   « Puis TextOS remesure »                     → re-observation-plan      internal_only
//
// Et `verify:product-manifest` est VERT sur cet écart. Il l'est à juste titre : il compare des
// claims DÉCLARÉES, et cette prose n'en déclare aucune. Personne ne mentait ; la prose n'était
// simplement reliée à rien.
//
// Une annonce déclarée ici devient donc vérifiable par deux bouts :
//   1. la phrase est-elle TOUJOURS servie ? (sinon la déclaration est périmée, pas la page)
//   2. la capacité qu'elle annonce autorise-t-elle CETTE surface, dans le manifeste épinglé ?
//
// ───────────────────────────────────────────────────────────────────────────────────────────────
// CE QUE CE MODULE N'EST PAS.
//
// Ce n'est pas une autorisation. Déclarer une annonce ne la rend pas licite : `verifierAnnonces`
// peut très bien rendre une annonce DÉCLARÉE et REFUSÉE, et c'est le cas le plus utile — il rend
// l'écart lisible au lieu de le laisser dans une prose que rien ne relie.
//
// Ce n'est pas exhaustif tant que `capacitesNonCouvertes` n'est pas vide. Une matrice incomplète
// qui se présente comme complète serait pire que pas de matrice : ce module expose donc ce qu'il
// NE couvre pas, et le banc exige que le compte soit connu plutôt que nul.
//
// ──────────────────────────────────────────────────────────────────────────────────
// CE QUE CE MODULE NE DOIT PAS COUVRIR, parce qu'une garde le couvre DÉJÀ — mesuré le 20/12 avant
// d'écrire la suite, et ça a changé le livrable.
//
// Les pages de MÉTHODE et la FAQ DÉCLARENT leurs capacités dans leur frontmatter :
//
//   content/methodology/authority-presence.md        5 capabilityIds
//   content/methodology/direct-indirect-total.md     4
//   content/methodology/measurement-quality-ledger.md 2
//   content/methodology/not-observable-is-not-zero.md 3
//   content/faq/does-textos-automatically-verify-claims.md  1  (claim-evidence-layer)
//
// Et `tests/methodology-cluster.test.ts:70-96` vérifie déjà, pour chacune, qu'elle est
// commercialisable sur `product_article` ; `lib/content/content-gates.ts:36-54` tient la même
// règle pour la chaîne de contenu. **Les déclarer ici serait une seconde déclaration de la même
// règle** — exactement la faute que ce dépôt retire depuis deux jours (`TARIFS_PAR_LOCALE` privée
// dans deux composants, `LOCALISED_DOCUMENTS` recopié pour `hreflang`, deux jeux concurrents de
// règles de copie commerciale qui ne s'accordent pas sur une chaîne livrée).
//
// LA CONTRIBUTION PROPRE DE CETTE MATRICE EST DONC ÉTROITE ET PRÉCISE : les surfaces dont la prose
// NE DÉCLARE RIEN. Mesuré : `app/(fr)/tarifs/page.tsx`, `app/(en)/pricing/page.tsx` et
// `legal/offres-et-tarifs.md` portent zéro `capabilityIds`, et les deux accueils aussi. C'est là,
// et seulement là, qu'une annonce peut vivre sans que rien ne la relie à une capacité.
//
// UN INVARIANT QUE LA MESURE A DONNÉ EN PASSANT : AUCUNE capacité du manifeste épinglé n'autorise
// la surface `pricing`, et aucune claim du registre ne la mentionne. Les surfaces réellement
// utilisées sont `faq`, `homepage`, `product_article` et `sales_copy`. Donc toute prose de
// capacité qui apparaîtrait sur `/tarifs` ou `/pricing` serait non autorisée par construction —
// le banc le tient.

import type { PublicSurface } from "@/lib/product-manifest/status-axes";
import type { ContentLocale } from "@/lib/i18n/locales";

export interface Annonce {
  /** La capacité annoncée, telle que le manifeste la nomme. `null` = rien ne la porte. */
  readonly capabilityId: string | null;
  /** La surface publique, au vocabulaire du manifeste. */
  readonly surface: PublicSurface;
  /** Le fichier EXPORTÉ où la phrase est servie, relatif à `out/`. */
  readonly page: string;
  /** La langue du document qui la sert. */
  readonly locale: ContentLocale;
  /**
   * Un fragment EXACT de la phrase servie, choisi pour ne pas survivre à sa disparition. Il est
   * cherché dans le texte visible, scripts exclus : un fragment qui ne vivrait que dans la charge
   * du routeur attesterait un rendu que personne ne lit.
   */
  readonly fragment: string;
  /** Ce que la phrase promet, en une ligne, pour qui relira sans la page sous les yeux. */
  readonly promesse: string;
}

/**
 * LES ANNONCES DÉCLARÉES. Chacune a été MESURÉE sur l'export du 20/12/2026 avant d'être écrite
 * ici : aucun fragment n'est supposé.
 */
export const ANNONCES: readonly Annonce[] = [
  {
    capabilityId: "observe-authority-presence",
    surface: "homepage",
    page: "index.html",
    locale: "fr",
    fragment: "TextOS mesure où votre marque est absente, présente ou citée",
    promesse: "la mesure de présence d'autorité, question par question.",
  },
  {
    capabilityId: "opportunity-brief",
    surface: "homepage",
    page: "index.html",
    locale: "fr",
    fragment: "propose la page à créer ou à améliorer",
    promesse: "le produit désigne l'écart qui vaut la peine d'être comblé.",
  },
  {
    capabilityId: "structured-generation",
    surface: "homepage",
    page: "index.html",
    locale: "fr",
    fragment: "rédige un brouillon sourcé",
    promesse: "le produit rédige un brouillon adossé aux preuves.",
  },
  {
    // ORPHELINE JUSQU'AU 19/12, ET PLUS MAINTENANT. Cette annonce ne déclarait aucune capacité
    // parce qu'AUCUNE N'EXISTAIT : le manifeste v3 du 08/08 ne portait rien pour le dépôt WordPress.
    // L'épinglage du 19/12 en porte une — `workspace-scoped-wordpress-draft`, `implemented`,
    // `public_beta`, et elle autorise `homepage`.
    //
    // J'AI D'ABORD DIT QUE LE SEUL RÉÉPINGLAGE SUFFISAIT À LEVER L'ORPHELINE. C'était faux : la
    // matrice a continué de rendre ORPHELINE après l'import, parce que le verdict se calcule sur ce
    // que L'ANNONCE déclare, pas sur ce que le manifeste contient. Une capacité qui existe est une
    // condition nécessaire, jamais suffisante — il faut encore que quelqu'un relie la prose à elle,
    // et c'est cette ligne.
    capabilityId: "workspace-scoped-wordpress-draft",
    surface: "homepage",
    page: "index.html",
    locale: "fr",
    fragment: "déposé dans votre WordPress",
    promesse: "le brouillon arrive dans le WordPress du client.",
  },
  {
    capabilityId: "re-observation-plan",
    surface: "homepage",
    page: "index.html",
    locale: "fr",
    fragment: "TextOS remesure",
    promesse: "la même question est remesurée après action.",
  },
  {
    capabilityId: "observe-authority-presence",
    surface: "homepage",
    page: "en.html",
    locale: "en",
    fragment: "Measure how AI answer engines cite your brand",
    promesse: "la mesure de présence d'autorité, en anglais.",
  },
  {
    capabilityId: "structured-generation",
    surface: "homepage",
    page: "en.html",
    locale: "en",
    fragment: "evidence-backed draft that you review and publish",
    promesse: "un brouillon adossé aux preuves, relu et publié par le client.",
  },

  // ── INCRÉMENT 3, 20/12 : L'ANNEXE CONTRACTUELLE ──────────────────────────────────────
  //
  // SA SURFACE EST `sales_copy`, ET C'EST UN CHOIX QUE J'ÉNONCE. Le manifeste n'a pas de surface
  // « contrat » ; ses quatre surfaces réellement utilisées sont `faq`, `homepage`,
  // `product_article` et `sales_copy`. Un document qui définit ce qui est dû est de la copie
  // commerciale au sens le plus engageant du terme, donc `sales_copy`. Si quelqu'un juge ce
  // rattachement faux, c'est LUI qu'il faut discuter — pas les verdicts qui en découlent.
  //
  // CE QUI REND CES TROIS LIGNES PLUS LOURDES QUE CELLES DE L'ACCUEIL : ce ne sont pas des
  // promesses de page, ce sont des LIGNES DE QUOTA d'un document qui engage. L'annexe le dit
  // elle-même : « c'est ce document qui définit ce qui est dû ».
  {
    capabilityId: "observe-authority-presence",
    surface: "sales_copy",
    page: "legal/offres-et-tarifs.html",
    locale: "fr",
    fragment: "Espaces de mesure",
    promesse: "le nombre d'espaces de mesure inclus dans chaque offre.",
  },
  {
    capabilityId: "re-observation-plan",
    surface: "sales_copy",
    page: "legal/offres-et-tarifs.html",
    locale: "fr",
    fragment: "Réobservation planifiée",
    promesse: "une cadence de réobservation due par offre — quinzaine ou hebdomadaire.",
  },
  {
    capabilityId: "structured-generation",
    surface: "sales_copy",
    page: "legal/offres-et-tarifs.html",
    locale: "fr",
    fragment: "TextOS livre des brouillons",
    promesse: "la livraison de brouillons, et le fait qu'il ne publie rien.",
  },
];

/**
 * LES PAGES DE TARIFS N'ANNONCENT AUCUNE CAPACITÉ, et c'est MESURÉ, pas supposé.
 *
 * `/tarifs` (694 car. visibles) et `/pricing` (753) ne portent que des noms d'offres, des montants
 * et des quantités. Aucune phrase n'y décrit ce que le produit fait. Elles n'ont donc aucune
 * annonce à déclarer — ce qui est heureux, parce qu'AUCUNE capacité du manifeste épinglé
 * n'autorise la surface `pricing` : toute prose de capacité qui y apparaîtrait serait non
 * autorisée par construction. `tests/lim-matrice.test.ts` tient cet invariant.
 *
 * Ce zéro est donc un RÉSULTAT, pas un trou dans la matrice. Il est écrit ici pour que le
 * prochain lecteur ne refasse pas la mesure, et pour qu'il sache que l'absence est vérifiée.
 */
export const SURFACES_SANS_ANNONCE = ["tarifs.html", "pricing.html"] as const;
