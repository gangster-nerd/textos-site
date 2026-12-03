import { deriveContentPath, type ResolvedDocument } from "@/lib/content/content-loader";
import { isContentLocale, type ContentLocale } from "./locales";
import { routeLocale } from "@/lib/routes/page-file";

/**
 * LA LANGUE D'UN DOCUMENT, ET SA FAMILLE DE TRADUCTIONS.
 *
 * ## Deux choses que ce module sépare, et qu'il ne faut pas confondre
 *
 *  - **la langue d'un document** : `frontmatter.language`, DÉCLARÉE par l'auteur, obligatoire
 *    depuis toujours (`content-schema.ts`). Ce n'est pas une nouveauté de ce lot.
 *  - **le dossier qui sert ce document** : le groupe de routes (`app/(en)/insights/[slug]`).
 *
 * Rien ne les reliait. Un document français déposé dans `content/insights/` aurait été servi par
 * le groupe `(en)` : `<html lang="en">` pour la page, et `lang="fr"` posé par
 * `managed-textos-surface` sur son seul sous-arbre. C'est EXACTEMENT le défaut que D1 a corrigé à
 * l'échelle de la page — un document qui se contredit lui-même — réapparu à l'échelle du
 * document. `documentLanguageViolations()` le refuse.
 *
 * ## La famille est une RELATION, pas un couple d'URL
 *
 * `lib/i18n/alternates.ts` déclare des couples d'URL à la main : c'est juste pour la page
 * d'accueil, qui n'est pas un document de `content/`. Pour le corpus, la relation vit sur le
 * document — `translationFamilyId` — et les URL s'en DÉRIVENT. Un couple d'URL écrit à la main
 * pour chaque traduction serait une seconde vérité, qui dériverait au premier renommage de slug.
 *
 * ## L'état réel, mesuré
 *
 * Les 17 documents publiés déclarent tous `language: en`, et aucun ne porte de
 * `translationFamilyId`. **Il n'existe donc aujourd'hui AUCUNE famille de traductions dans le
 * corpus.** Ce module en produit zéro, et son test l'affirme comme une mesure, pas comme une
 * couverture : le mécanisme est vérifié sur des documents construits pour le test, l'état de
 * production est vérifié sur le corpus réel, et les deux sont distingués.
 */

/** La langue déclarée d'un document, si elle est une locale publiée du site. */
export function documentLocale(doc: ResolvedDocument): ContentLocale | null {
  const declared = doc.frontmatter.language;
  return isContentLocale(declared) ? declared : null;
}

/**
 * Documents dont la langue DÉCLARÉE ne correspond pas au groupe de routes qui les sert.
 *
 * `root` est la racine du dépôt : la locale de la route se lit sur le système de fichiers, par
 * `lib/routes/page-file`, et non sur une table recopiée.
 */
export function documentLanguageViolations(
  docs: readonly ResolvedDocument[],
  root: string,
): readonly string[] {
  const problems: string[] = [];
  for (const doc of docs) {
    const declared = documentLocale(doc);
    if (declared === null) {
      problems.push(`${doc.contentId} : langue « ${doc.frontmatter.language} » hors locales publiées`);
      continue;
    }
    const served = routeLocale(root, [doc.collection, "[slug]"]);
    if (served === null) {
      // Pas une violation de langue : la collection n'a pas de route. Le manifeste d'attribution
      // traite déjà ce cas, on ne le double pas ici.
      continue;
    }
    if (served !== declared) {
      problems.push(
        `${doc.contentId} : déclare « ${declared} » mais est servi par le groupe « ${served} » ` +
          `(/${doc.collection}/[slug])`,
      );
    }
  }
  return problems;
}

/** Un document d'une famille, réduit à ce dont la famille a besoin. */
export interface FamilyMember {
  readonly contentId: string;
  readonly locale: ContentLocale;
  readonly url: string;
}

export interface TranslationFamily {
  readonly familyId: string;
  readonly members: readonly FamilyMember[];
}

/**
 * Familles de traductions du corpus — groupées par `translationFamilyId`, et réduites à celles
 * qui comptent au moins deux langues.
 *
 * Une famille d'un seul membre n'est pas une famille : elle n'offre aucune alternative, et la
 * déclarer en produirait une vide. Elle n'est pas une erreur pour autant — c'est l'état normal
 * d'un document dont la traduction n'est pas encore écrite.
 */
export function translationFamilies(
  docs: readonly ResolvedDocument[],
): readonly TranslationFamily[] {
  const byFamily = new Map<string, FamilyMember[]>();
  for (const doc of docs) {
    const familyId = doc.frontmatter.translationFamilyId;
    const locale = documentLocale(doc);
    if (familyId === undefined || locale === null) continue;
    const members = byFamily.get(familyId) ?? [];
    members.push({
      contentId: doc.contentId,
      locale,
      // DÉRIVÉE, jamais déclarée : la route d'un document vient de la même fonction que partout
      // ailleurs dans le dépôt. Une URL recopiée en frontmatter survivrait à un renommage de slug
      // en pointant vers une page disparue.
      url: deriveContentPath(doc.collection, doc.slug),
    });
    byFamily.set(familyId, members);
  }
  return [...byFamily.entries()]
    .filter(([, members]) => members.length >= 2)
    .map(([familyId, members]) => ({
      familyId,
      members: [...members].sort((a, b) => a.locale.localeCompare(b.locale)),
    }))
    .sort((a, b) => a.familyId.localeCompare(b.familyId));
}

/**
 * Défauts STRUCTURELS des familles. Une famille incohérente ferait proposer au visiteur une
 * alternative fausse, ou annoncerait aux moteurs deux pages concurrentes dans la même langue.
 */
export function familyViolations(docs: readonly ResolvedDocument[]): readonly string[] {
  const problems: string[] = [];
  const byFamily = new Map<string, ResolvedDocument[]>();
  for (const doc of docs) {
    const familyId = doc.frontmatter.translationFamilyId;
    if (familyId === undefined) continue;
    byFamily.set(familyId, [...(byFamily.get(familyId) ?? []), doc]);
  }
  for (const [familyId, members] of byFamily) {
    const seen = new Map<string, string>();
    for (const doc of members) {
      const locale = documentLocale(doc);
      if (locale === null) {
        problems.push(`famille ${familyId} : ${doc.contentId} a une langue hors locales publiées`);
        continue;
      }
      const previous = seen.get(locale);
      if (previous !== undefined) {
        problems.push(
          `famille ${familyId} : deux documents en « ${locale} » (${previous} et ${doc.contentId})`,
        );
      }
      seen.set(locale, doc.contentId);
    }
  }
  return problems;
}
