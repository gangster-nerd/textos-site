// RÉCEPTION D'UN CONTENU CTC POUR REVUE HUMAINE — et ce que la page doit dire de lui.
//
// Ce module lit les artefacts REÇUS, il n'en dérive aucun jugement. Tout ce qu'il expose est une
// valeur mesurée dans le paquet ou une empreinte recalculée depuis les octets.
//
// ## Pourquoi les remarques de revue sont DONNÉES à la page
//
// Une page de revue qui masquerait les remarques demanderait à un relecteur de juger un texte sans
// les points que la chaîne a relevés dessus. Ce ne sont pas des échecs : ce sont des jugements de
// revue, et c'est précisément ce qu'un humain doit arbitrer. Elles sont donc rendues VISIBLES.
//
// ## Les deux conditions, lisibles dans la page et pas seulement ici
//
// 1. la chaîne a consommé des FICHIERS à une version épinglée du produit. Elle n'établit PAS une
//    lecture REST du produit actuellement déployé. Ce paquet n'est pas une réception d'API ;
// 2. le contenu ATTEND la revue humaine. Le succès des contrôles automatiques n'est pas une
//    approbation éditoriale.

import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";

import { contentLocaleDuTag } from "@/lib/i18n/locales";

import { ContentDocumentSchema, type ContentDocument } from "../contract/content-document";

const RACINE = path.join(process.cwd(), "textos/runs/ctc-reading-cited-sources");

function octets(nom: string): Buffer {
  return readFileSync(path.join(RACINE, nom));
}

/** sha256 des octets EXACTS du fichier reçu. Jamais d'une réécriture, jamais d'un objet re-sérialisé. */
function empreinte(nom: string): string {
  return createHash("sha256").update(octets(nom)).digest("hex");
}

export interface RemarqueDeRevue {
  readonly code: string;
  readonly severite: string;
  readonly sujet: string | null;
  readonly message: string;
}

export interface GardeDeQualite {
  readonly version: string;
  readonly contrat: string | null;
  readonly portee: string | null;
  readonly verdict: string;
  /** Pourquoi ce rôle : `default_*` signale un rôle ATTRIBUÉ FAUTE DE DÉCLARATION, pas déclaré. */
  readonly baseDuRole: string | null;
  readonly role: string | null;
  readonly remarques: readonly RemarqueDeRevue[];
}

export interface ReceptionCtc {
  readonly document: ContentDocument;
  /**
   * RETIRÉ le 04/12/2026 : la page n'affiche plus d'empreintes.
   *
   * Elles étaient recalculées depuis les octets des six fichiers bruts du paquet — fichiers que
   * j'avais commités dans ce dépôt, qui est PUBLIC. La page lit désormais une projection d'où les
   * empreintes sont absentes ; recalculer une empreinte de la projection ne prouverait pas la
   * réception des octets du paquet, seulement la cohérence de la projection avec elle-même. Une
   * preuve qui ne prouve plus se retire, elle ne se maquille pas.
   *
   * La preuve de réception existe toujours : elle est dans le paquet complet, côté privé, et se
   * vérifie en rejouant `scripts/project-ctc-package.ts` puis en comparant à la projection publiée.
   */
  readonly preuveDesOctets: "retenue-cote-prive";
  /** La garde dont le reçu rapporte le verdict. */
  readonly gardeDuRecu: GardeDeQualite;
  /** Une seconde garde présente dans le paquet, au contrat différent. Montrée, jamais arbitrée. */
  readonly gardeSeconde: GardeDeQualite;
  readonly truthCheck: string;
  readonly cmoV2: boolean;
  readonly canalDePublication: string;
  /**
   * VRAI si la chaîne déclare un SHA produit épinglé. **La valeur n'est pas exposée** : c'est un
   * identifiant interne d'un dépôt privé. Ce que la page doit dire est le FAIT — la chaîne a
   * consommé des fichiers à une version épinglée, et n'établit donc PAS une lecture REST du produit
   * actuellement déployé. Le fait suffit à la condition ; la valeur n'y ajoute rien.
   */
  readonly versionProduitEpinglee: boolean;
  readonly revueHumaine: "pending" | "done" | string;
  readonly figure: { readonly chemin: string; readonly sha256: string; readonly nomPorteLEmpreinte: boolean };
  /**
   * Les RÉFÉRENCES des preuves, sans leur titre.
   *
   * Mesuré dans le paquet : les titres des cinq sources nomment des artefacts INTERNES du produit —
   * des SHA de commits et un chemin de fichier d'un dépôt privé. Les rendre sur une page construite
   * dans un dépôt public exposerait des identifiants internes, ce que l'interdit n°1 refuse.
   *
   * La page affiche donc la référence et le COMPTE des titres retenus. Qui a accès au paquet lit les
   * titres dans l'artefact reçu ; la revue éditoriale n'en est pas empêchée, l'exposition l'est.
   * `sourcesWithheld` du paquet vaut `[]` : ce retrait est MA décision, pas une déclaration du
   * paquet, et elle est dite ici plutôt que silencieuse.
   */
  readonly sources: readonly { readonly reference: string }[];
  /** Combien de titres de sources sont retenus hors de la page, et pourquoi (voir ci-dessus). */
  readonly titresDeSourcesRetenus: number;
}

function remarquesDe(brutes: unknown): readonly RemarqueDeRevue[] {
  if (!Array.isArray(brutes)) return [];
  return brutes.map((f) => {
    const o = f as Record<string, unknown>;
    return {
      code: String(o.code ?? "—"),
      severite: String(o.severity ?? "—"),
      sujet: o.subject === null || o.subject === undefined ? null : String(o.subject),
      message: String(o.message ?? ""),
    };
  });
}

/**
 * Retire des blocs de corps de genre `source` le TITRE de la source, et lui seul.
 *
 * Mesuré dans le paquet reçu : les CINQ titres nomment des artefacts internes du produit — quatre
 * empreintes de commit et un chemin de fichier d'un dépôt privé. `resolveContentSurface` rend ces
 * titres deux fois (bloc de corps, section des sources), donc publier la page telle que reçue
 * publierait ces références. L'interdiction de Marc est explicite : aucun identifiant interne
 * visible sur le site.
 *
 * Ce que le remplacement PRÉSERVE : le fait qu'un énoncé est cité, le nombre de sources, et la clé
 * de citation (`ev-rs-01`…) que les remarques de revue utilisent — sans elle une remarque comme
 * « evidence_overused · ev-rs-01 » ne se rattache plus à rien. Cette clé est locale au paquet :
 * elle ne nomme ni chemin, ni commit, ni hôte.
 *
 * Ce que le remplacement NE FAIT PAS : inventer une autre source, ni effacer la citation. L'étiquette
 * DIT qu'un titre est retenu. Une page qui prétendrait n'avoir aucune source mentirait sur ce qui la
 * fonde ; traduire ou caviarder une page n'autorise pas à reformuler ce qu'elle promet.
 *
 * Le titre complet reste lisible dans l'artefact reçu, pour qui a accès au paquet : la revue
 * éditoriale n'est pas empêchée, l'exposition l'est.
 */
export function documentSansReferencesInternes(document: ContentDocument): ContentDocument {
  let retires = 0;
  const body = document.body.map((bloc) => {
    if (bloc.kind !== "source") return bloc;
    const data = bloc.data as Record<string, unknown>;
    if (typeof data.title !== "string" || data.title === "") return bloc;
    retires += 1;
    const ref = typeof data.ref === "string" && data.ref !== "" ? ` (${data.ref})` : "";
    return { ...bloc, data: { ...data, title: `Title withheld from this page${ref}` } };
  });
  if (retires === 0) {
    // Aucun titre retiré : soit le paquet a changé de forme, soit les blocs ne sont plus de genre
    // `source`. Dans les deux cas la garde ci-dessous n'aurait RIEN mesuré, et un silence vaudrait
    // publication. On refuse de construire.
    throw new Error(
      "Réception CTC : aucun titre de source retiré. Le paquet reçu portait cinq titres nommant des " +
        "artefacts internes du produit ; si la forme a changé, relisez le paquet AVANT de rendre la page.",
    );
  }
  return { ...document, body } as ContentDocument;
}

/**
 * Projette la langue DÉCLARÉE du paquet sur l'axe langue du site, et refuse si elle en sort.
 *
 * Mesuré : ce paquet déclare `en-US` ; les treize documents du site déclarent `en` ou `fr`. La
 * page de revue est montée dans le groupe de routes `(en)`, dont la racine documentaire écrit
 * `<html lang="en">` — un LITTÉRAL de groupe. `generateMetadata`, elle, DÉRIVE `og:locale` de la
 * langue déclarée. Les deux ne se contredisaient pas sur la langue, mais `en-US` n'étant pas dans
 * la table, la dérivation rendait `null` et la page perdait son `og:locale` en silence : c'est
 * `tests/locale-tree.test.tsx` qui l'a dit, pas moi.
 *
 * Normaliser ICI plutôt que dans la page : la page sert treize documents qui n'ont jamais eu
 * besoin de projection, et le défaut vient d'un artefact ÉTRANGER. La frontière de réception est
 * faite pour ça. La page garde donc une seule règle : la langue déclarée est une locale du site,
 * ou il n'y a pas d'`og:locale`.
 *
 * Et le refus est explicite : un paquet rédigé dans une langue absente de la table ne doit PAS
 * être rendu sous une racine qui promet l'anglais. Une page qui mentirait sur sa langue vaut moins
 * qu'une construction qui échoue.
 */
function langueDuPaquet(document: ContentDocument): ContentDocument {
  const projetee = contentLocaleDuTag(document.identity.language);
  if (projetee === null) {
    throw new Error(
      `Réception CTC : le paquet déclare la langue ${JSON.stringify(document.identity.language)}, ` +
        "qui ne se projette sur aucune locale publiée par ce site. La page serait rendue sous une " +
        "racine documentaire qui promet une autre langue. Ouvrir une locale est une décision, " +
        "pas une conséquence d'un code reçu.",
    );
  }
  if (projetee === document.identity.language) return document;
  return { ...document, identity: { ...document.identity, language: projetee } };
}

export function receptionCtc(): ReceptionCtc {
  const p = JSON.parse(octets("projection.json").toString("utf8")) as Record<string, unknown>;
  const document = langueDuPaquet(
    documentSansReferencesInternes(ContentDocumentSchema.parse(p.document)),
  );
  const qualiteDuRecu = p.gardeDuRecu as Record<string, unknown>;
  const seconde = p.gardeSeconde as Record<string, unknown>;
  const figureRelative = "diagrams/ctc/cited-page-path-2b9db75cf60a.svg";
  const octetsFigure = readFileSync(path.join(process.cwd(), "public", figureRelative));
  const shaFigure = createHash("sha256").update(octetsFigure).digest("hex");
  const nomFigure = path.basename(figureRelative, ".svg").split("-").pop() ?? "";

  const sourcesBrutes = Array.isArray(p.sources) ? p.sources : [];

  return {
    document,
    preuveDesOctets: "retenue-cote-prive",
    gardeDuRecu: {
      version: String(qualiteDuRecu?.gateVersion ?? "—"),
      contrat: qualiteDuRecu?.contract === undefined ? null : String(qualiteDuRecu.contract),
      portee: qualiteDuRecu?.scope === undefined ? null : String(qualiteDuRecu.scope),
      verdict: String(qualiteDuRecu?.verdict ?? "—"),
      baseDuRole: null,
      role: null,
      remarques: remarquesDe(qualiteDuRecu?.findings),
    },
    gardeSeconde: {
      version: String(seconde.gateVersion ?? "—"),
      contrat: seconde.contract === undefined ? null : String(seconde.contract),
      portee: seconde.scope === undefined ? null : String(seconde.scope),
      verdict: String(seconde.verdict ?? "—"),
      baseDuRole: seconde.roleBasis === undefined ? null : String(seconde.roleBasis),
      role: seconde.role === undefined ? null : String(seconde.role),
      remarques: remarquesDe(seconde.findings),
    },
    truthCheck: String(p.truthCheckVerdict ?? "—"),
    cmoV2: Boolean(p.cmoV2Passed),
    canalDePublication: String(p.publicationChannel ?? "—"),
    versionProduitEpinglee: Boolean(p.canonicalProductShaPresent),
    revueHumaine: "pending",
    figure: { chemin: `/${figureRelative}`, sha256: shaFigure, nomPorteLEmpreinte: shaFigure.startsWith(nomFigure) },
    sources: sourcesBrutes.map((s) => ({ reference: String((s as Record<string, unknown>).ref ?? "—") })),
    titresDeSourcesRetenus: sourcesBrutes.length,
  };
}
