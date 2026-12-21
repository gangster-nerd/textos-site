// DOMAINE DU CONTRÔLE « pinnedManifestSha ».
//
// LE DÉFAUT CORRIGÉ. `content-verify` comparait le `pinnedManifestSha` de CHAQUE bundle à
// l'épingle courante lue dans `IMPORT.md`. Or ce champ est un fait HISTORIQUE — quel manifeste
// était épinglé au moment où ce bundle a été produit — tandis que l'épingle courante bouge.
//
// Conséquence, mesurée le 21/12/2026 : comme `bundleDir()` indexe chaque bundle par sa ref source
// (`content-bundles/<truthLevel>-<sha7>`) et que rien n'élague les répertoires des autres refs,
// le contrôle garantissait que le gate rougisse à CHAQUE déplacement de l'épingle, pour tout
// bundle sauf celui de la ref courante. Ce n'était pas une dette à rattraper : c'était le
// comportement nominal du contrôle tel qu'il était écrit, et il ne pouvait pas être satisfait.
//
// POURQUOI PAS LES AUTRES REMÈDES.
//   - Ré-synchroniser les bundles anciens : `content:sync` à une ref hors whitelist produit un
//     répertoire `unrecognized-*` BLOCKED et laisse l'ancien intact. Ça ajoute, ça ne corrige pas.
//   - Les sortir de `content-bundles/` vers une fixture : `tests/commit-to-content-ctc5.test.ts`
//     interdit explicitement le « fallback vacuous » à sa ligne 347. Pointer la garde vers une
//     fixture, c'est garder sa forme en lui retirant son objet.
//   - Et aucun des deux ne traitait `candidate-3cfae58`, qui n'est pas un bundle DÉPASSÉ mais un
//     candidat JAMAIS PROMU (`WAITING_FOR_PRODUCT_MAIN`, épinglé par ctc5:355-359). Les deux
//     échecs n'avaient pas la même cause.
//
// CE QUE CE PRÉDICAT NE RELÂCHE PAS. Un bundle À LA REF COURANTE dont le `pinnedManifestSha`
// est périmé reste refusé — c'est le cas que le contrôle existait pour attraper, et il arrive
// réellement : produire un bundle à la ref X pendant que `IMPORT.md` épingle encore Y, puis
// avancer l'épingle sur X. Le bundle courant revendique alors un manifeste qui n'est plus
// l'épingle. Un banc construit cet état exact et vérifie que (d) le refuse.
//
// POUR REVÉRIFIER CE RAISONNEMENT :
//   git grep -n "rmSync\|bundleDir" lib/commit-to-content/bundle.ts
//   npx vitest run tests/pin-courante.test.ts

/** Le contrôle d'épingle ne s'applique qu'au bundle de la ref courante. */
export function pinEstControlee(sourceRefSha: string, epingleCourante: string): boolean {
  return sourceRefSha === epingleCourante;
}

/** Vrai lorsque ce bundle doit être refusé pour épingle périmée. */
export function epinglePerimee(
  bundle: { sourceRefSha: string; pinnedManifestSha: string },
  epingleCourante: string,
): boolean {
  if (!pinEstControlee(bundle.sourceRefSha, epingleCourante)) return false;
  return bundle.pinnedManifestSha !== epingleCourante;
}
