/**
 * DU CHEMIN D'URL AU FICHIER SOURCE, en ignorant les groupes de routes.
 *
 * POURQUOI. Un groupe de routes de l'App Router — `app/(fr)/…` — n'apparaît PAS dans l'URL. Tout
 * code qui remonte d'une URL vers son fichier source doit donc l'ignorer, sinon `/privacy` ne
 * résout plus dès qu'on introduit un groupe. C'est exactement ce qui s'est produit en passant aux
 * layouts racines multiples : quatre contrôles cherchaient `app/privacy/page.tsx` quand le fichier
 * vit désormais en `app/(fr)/privacy/page.tsx`.
 *
 * Volontairement AGNOSTIQUE du nom du groupe : il découvre les groupes présents sous `app/` au lieu
 * de coder `(fr)` en dur. Ajouter `(es)` ne demandera donc aucune modification ici — ce qui est tout
 * l'objet de ce chantier : rendre l'ajout d'une langue borné.
 */
import { existsSync, readdirSync } from "node:fs";
import path from "node:path";

/** Les groupes de routes présents, c'est-à-dire les dossiers `(…)` directement sous `app/`. */
export function routeGroups(appDir: string): readonly string[] {
  if (!existsSync(appDir)) return [];
  return readdirSync(appDir, { withFileTypes: true })
    .filter((e) => e.isDirectory() && e.name.startsWith("(") && e.name.endsWith(")"))
    .map((e) => e.name)
    .sort();
}

/**
 * Le fichier source d'une route, cherché d'abord hors groupe puis dans chaque groupe. Rend `null`
 * quand aucun candidat n'existe — un appelant qui veut une erreur la lève lui-même, avec son
 * message et son contexte.
 */
export function routeSourceFile(
  appDir: string,
  segments: readonly string[],
  leaf = "page.tsx",
): string | null {
  const direct = path.join(appDir, ...segments, leaf);
  if (existsSync(direct)) return direct;
  for (const group of routeGroups(appDir)) {
    const inGroup = path.join(appDir, group, ...segments, leaf);
    if (existsSync(inGroup)) return inGroup;
  }
  return null;
}

/** Vrai si la route existe, en statique ou par un segment dynamique `[slug]` au même niveau. */
export function routeExists(appDir: string, segments: readonly string[]): boolean {
  if (routeSourceFile(appDir, segments) !== null) return true;
  const parent = segments.slice(0, -1);
  return routeSourceFile(appDir, [...parent, "[slug]"]) !== null;
}
