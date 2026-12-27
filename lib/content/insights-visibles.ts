import { previewVisibility } from "@/lib/config/preview-visibility";
import { listInsightEntries } from "@/lib/content-surface-engine/site-integration";

/**
 * Ce que cette page LISTE réellement. Un seul prédicat, lu par les métadonnées ET par le corps :
 * une page qui se déclarerait indexable tout en affichant « Nothing to show yet » serait en
 * désaccord avec elle-même, et deux copies du même filtre finissent toujours par divergier.
 *
 * PR21 §3 : c'est la visibilité des brouillons, PAS l'indexation, qui décide de ce qui apparaît
 * ici. Un build Production dont l'indexation est fermée cache quand même les brouillons.
 */
export function entreesVisibles() {
  const all = listInsightEntries();
  return previewVisibility.showDraftContent
    ? all
    : all.filter((e) => e.document.truth.publicationStatus === "published");
}

/** `ACQ10-09` — un lien vers une page vide est retiré, et revient de lui-même au premier article publié. */
export function insightsMontrable(): boolean {
  return entreesVisibles().length > 0;
}
