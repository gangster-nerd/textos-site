/**
 * LA VERSION SERVIE, ATTESTABLE PAR CELUI QUI LA TESTE.
 *
 * `VERSION` — « Un testeur en lecture seule établit lui-même, sans jeton et sans l'équipe, le SHA
 * servi par l'adresse qu'il consulte. » Neuf auteurs ont porté ce grief. Le produit le rend déjà ;
 * la vitrine ne rendait rien — mesuré le 25/12/2026 : `data-served-revision`, `data-revision`,
 * `data-build` et `content-revision` à zéro occurrence, et aucun en-tête HTTP ne porte de commit.
 *
 * ─── POURQUOI CE N'EST PAS LA CONVENTION DU PRODUIT ────────────────────────────────────────────
 *
 * Le produit rend `sha256(SHA du tronc)[:12]`. On m'a proposé de la reprendre telle quelle, pour
 * que « le lecteur n'ait pas deux conventions à apprendre ». C'est un bon argument et je ne le
 * suis pas, parce qu'un évaluateur neuf a rendu le 22/12 le verdict que cette convention appelle :
 *
 *   « l'identifiant ancre les comparaisons mais ne peut être ni résolu ni recalculé ; il manque
 *     l'entrée du hachage, une référence de déploiement résoluble et un horodatage. »
 *
 * Un haché tronqué dont on ne publie pas l'entrée n'est PAS attestable : le testeur ne peut ni le
 * recalculer, ni remonter au commit. Reprendre la convention reproduirait exactement le défaut que
 * le dossier reproche, et ne le fermerait donc pas.
 *
 * Ce qui est rendu ici répond aux trois manques, nommément :
 *
 *   recalculable          le SHA COMPLET, en clair. Aucune entrée à deviner, rien à inverser.
 *   résoluble             `gangster-nerd/textos-site` est public : le SHA se résout chez
 *                         l'hébergeur du dépôt sans jeton et sans nous. C'est le sens de
 *                         « sans l'équipe » dans le critère.
 *   horodaté              l'instant de construction, en ISO 8601 UTC.
 *
 * ─── CE QUI N'EST PAS RENDU, ET POURQUOI ───────────────────────────────────────────────────────
 *
 * `VERCEL_DEPLOYMENT_ID` : écarté. Il ne se résout pas sans accès au compte, donc il n'ajoute rien
 * pour le testeur visé, et toute valeur qui ne lui sert pas est une surface de fuite en plus.
 *
 * `x-vercel-id` : écarté, et la raison vaut d'être écrite — il change à CHAQUE requête et ne
 * désigne aucun commit. Deux lectures de la même page en donneraient deux valeurs différentes :
 * un identifiant qui ne se reproduit pas ne peut pas attester.
 *
 * AUCUNE DONNÉE DE COMPTE. Le `VERCEL_URL` d'un déploiement porte l'identifiant du compte ; il
 * n'entre dans aucun attribut d'ici. C'est la même raison qui l'a fait retirer d'une URL le 22/12.
 *
 * ─── RIEN N'EST FABRIQUÉ ───────────────────────────────────────────────────────────────────────
 *
 * Hors déploiement — construction locale, tests — les variables n'existent pas. La fonction rend
 * alors `null` et la surface ne rend AUCUN attribut : pas de « dev », pas de « unknown », pas de
 * chaîne de remplacement. C'est la doctrine que `receipt/receipt.ts` applique déjà dans ce dépôt :
 * « It NEVER fabricates deploymentId, mergeSha, canonicalUrl, or publishedAt. » Un attribut qui
 * mentirait hors déploiement serait pire que son absence, parce qu'il aurait l'air d'attester.
 */

/**
 * L'HORODATAGE VIENT DU SCRIPT DE CONSTRUCTION, ET AUCUNE HORLOGE N'EST LUE ICI.
 *
 * Deux versions ont échoué avant celle-ci, et les deux échecs sont mesurés :
 *
 *   `new Date()` dans la fonction   → DEUX valeurs dans l'export, 16:08:55 et 16:08:56
 *   figé à l'initialisation         → DEUX valeurs encore, 58 ms d'écart
 *
 * La seconde surprend jusqu'à ce qu'on la mesure : Next construit en PLUSIEURS processus, chacun
 * avec sa propre instance de module, donc « une fois par module » n'est pas « une fois par
 * construction ». Chaque valeur était exacte et chacune datait autre chose que ce qu'on voulait.
 *
 * Un testeur qui compare deux pages y lirait deux horodatages pour un même commit et conclurait à
 * deux déploiements. La seule valeur qui identifie LA CONSTRUCTION est posée avant elle, par le
 * script, et héritée par tous ses processus — voir `scripts.build` dans `package.json`.
 *
 * Et s'il est absent, rien n'est rendu : même doctrine que pour le SHA. Une horloge de secours
 * daterait le rendu en prétendant dater la construction.
 */

export interface VersionServie {
  /** Le SHA COMPLET du commit de `textos-site` dont cet export est construit. */
  readonly commit: string;
  /** La référence git construite — branche ou tag. */
  readonly ref: string | null;
  /** L'instant de la CONSTRUCTION, posé par le script et hérité, ISO 8601 UTC à la seconde. */
  readonly construitLe: string;
}

/**
 * La version servie, ou `null` quand le contexte de déploiement n'est pas là.
 *
 * Pure vis-à-vis de son argument : les tests passent un environnement feint, les appelants passent
 * `process.env`. Le SHA doit avoir la forme d'un SHA — quarante caractères hexadécimaux — sinon il
 * n'est pas rendu : une valeur mal formée n'atteste de rien et se résoudrait nulle part.
 */
export function versionServie(
  // Un enregistrement nu, et non `NodeJS.ProcessEnv` : ce dernier exige `NODE_ENV` dans ce dépôt,
  // ce qui obligerait chaque cas de banc à déclarer une variable dont la fonction n'a que faire.
  // Le type dit ce que la fonction lit, pas ce que l'environnement contient.
  env: Readonly<Record<string, string | undefined>> = process.env,
): VersionServie | null {
  const commit = env.VERCEL_GIT_COMMIT_SHA?.trim();
  if (commit === undefined || !/^[0-9a-f]{40}$/i.test(commit)) return null;
  const construitLe = env.SITE_BUILD_AT?.trim();
  if (construitLe === undefined || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/.test(construitLe)) {
    return null;
  }
  const ref = env.VERCEL_GIT_COMMIT_REF?.trim();
  return {
    commit: commit.toLowerCase(),
    ref: ref !== undefined && ref.length > 0 ? ref : null,
    construitLe,
  };
}

/**
 * Le dépôt que le SHA désigne, nommé À CÔTÉ de la valeur.
 *
 * « Le SHA de `textos-site` ou celui du contenu servi ? Ce ne sont pas les mêmes et le testeur
 * doit savoir lequel il regarde. » Il regarde celui du dépôt de la vitrine, et la surface le dit
 * au lieu de le laisser deviner.
 */
export const DEPOT_DE_LA_VITRINE = "gangster-nerd/textos-site";
