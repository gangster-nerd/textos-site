// VÉRIFICATION DES ANNONCES — la partie mesurable de la matrice de référence (`LIM`).
//
// Deux questions par annonce déclarée, et elles sont indépendantes :
//
//   1. LA PHRASE EST-ELLE TOUJOURS SERVIE ? Si non, c'est la DÉCLARATION qui est périmée, pas la
//      page. Une matrice qui laisserait pourrir ses fragments cesserait de mesurer sans le dire,
//      et c'est le défaut qu'on rencontre le plus souvent dans ce dépôt : un témoin devenu vide.
//
//   2. LA CAPACITÉ AUTORISE-T-ELLE CETTE SURFACE ? Lue dans le manifeste ÉPINGLÉ, jamais dans le
//      registre du site : le registre dit ce que le site s'autorise, le manifeste ce que le
//      produit reconnaît, et `LIM` porte sur le second. `drift.ts` compare déjà les deux
//      déclarations entre elles ; ce module ne refait pas ce travail.
//
// LE TEXTE LU EST LE TEXTE VISIBLE, scripts exclus. Un fragment qui ne vivrait que dans la charge
// du routeur attesterait un rendu que personne ne lit — mesuré hier soir sur `/insights`, où une
// même phrase apparaît deux fois, une fois rendue et une fois dans la charge.

import { readFileSync } from "node:fs";
import path from "node:path";

import type { ProductManifest } from "@/lib/product-manifest/manifest-schema";
import type { Annonce } from "./annonces";

export type VerdictAnnonce =
  /** La phrase est servie, et le manifeste autorise cette surface. */
  | "annoncee_et_autorisee"
  /** La phrase est servie ; la capacité existe mais n'autorise PAS cette surface. */
  | "annoncee_et_non_autorisee"
  /** La phrase est servie ; AUCUNE entité du manifeste ne porte cette capacité. */
  | "annoncee_sans_capacite"
  /** La phrase n'est plus servie : la déclaration est périmée. */
  | "declaration_perimee"
  /** La page déclarée n'est pas dans l'export : rien n'a été mesuré. */
  | "page_absente";

export interface ResultatAnnonce {
  readonly annonce: Annonce;
  readonly verdict: VerdictAnnonce;
  /** Statut d'implémentation au manifeste épinglé, quand la capacité y est. */
  readonly implementationStatus: string | null;
  /** Statut de publication au manifeste épinglé, quand la capacité y est. */
  readonly publicationStatus: string | null;
  /** Surfaces autorisées au manifeste épinglé, quand la capacité y est. */
  readonly allowedSurfaces: readonly string[] | null;
}

/** Texte visible d'une page exportée : balises retirées, scripts exclus, espaces normalisés. */
export function texteVisible(html: string): string {
  const sansScripts = html.replace(/<script[\s\S]*?<\/script>/g, " ");
  const sansBalises = sansScripts.replace(/<[^>]+>/g, " ");
  const decode = sansBalises
    .replace(/&rsquo;/g, "\u2019")
    .replace(/&mdash;/g, "\u2014")
    .replace(/&nbsp;/g, "\u00a0")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#x27;|&apos;/g, "'");
  return decode.replace(/\s+/g, " ").trim();
}

export function verifierAnnonces(input: {
  readonly annonces: readonly Annonce[];
  readonly manifest: ProductManifest;
  readonly racineExport: string;
}): ResultatAnnonce[] {
  const parId = new Map(input.manifest.entities.map((e) => [e.id, e]));
  return input.annonces.map((annonce) => {
    const entite = annonce.capabilityId === null ? undefined : parId.get(annonce.capabilityId);
    const statuts = {
      implementationStatus: entite?.implementationStatus ?? null,
      publicationStatus: entite?.publicationStatus ?? null,
      allowedSurfaces: entite?.allowedSurfaces ?? null,
    };

    let html: string;
    try {
      html = readFileSync(path.join(input.racineExport, annonce.page), "utf8");
    } catch {
      return { annonce, verdict: "page_absente", ...statuts };
    }

    if (!texteVisible(html).includes(annonce.fragment)) {
      return { annonce, verdict: "declaration_perimee", ...statuts };
    }
    if (annonce.capabilityId === null || entite === undefined) {
      return { annonce, verdict: "annoncee_sans_capacite", ...statuts };
    }
    const autorisee = (entite.allowedSurfaces ?? []).includes(annonce.surface);
    return {
      annonce,
      verdict: autorisee ? "annoncee_et_autorisee" : "annoncee_et_non_autorisee",
      ...statuts,
    };
  });
}

/**
 * Les capacités du manifeste qu'AUCUNE annonce déclarée ne couvre. La matrice n'est pas complète
 * tant que ce n'est pas un choix explicite : une matrice incomplète qui se présente comme complète
 * serait pire que pas de matrice.
 */
export function capacitesNonCouvertes(input: {
  readonly annonces: readonly Annonce[];
  readonly manifest: ProductManifest;
}): string[] {
  const annoncees = new Set(
    input.annonces.map((a) => a.capabilityId).filter((id): id is string => id !== null),
  );
  return input.manifest.entities
    .filter((e) => e.kind === "capability" && !annoncees.has(e.id))
    .map((e) => e.id)
    .sort();
}
