// LA VERSION SERVIE EST ATTESTABLE PAR CELUI QUI LA TESTE, OU CE BANC ROUGIT.
//
// `VERSION` : « Un testeur en lecture seule établit lui-même, sans jeton et sans l'équipe, le SHA
// servi par l'adresse qu'il consulte. » Mesuré le 25/12/2026 : la vitrine ne rendait AUCUN
// marqueur — `data-served-revision`, `data-revision`, `data-build`, `content-revision` à zéro, et
// aucun en-tête HTTP ne portait de commit.
//
// CE BANC TIENT LES TROIS MANQUES QUE L'ÉVALUATEUR NEUF A NOMMÉS LE 22/12 sur la convention du
// produit — « ni résolu ni recalculé ; il manque l'entrée du hachage, une référence de déploiement
// résoluble et un horodatage » :
//
//   recalculable   le SHA est rendu EN CLAIR, pas haché. Un haché tronqué sans son entrée ne
//                  s'atteste pas, et c'est exactement le défaut reproché au produit.
//   résoluble      le dépôt est NOMMÉ à côté du SHA, et il est public : le testeur résout sans nous.
//   horodaté       l'instant de construction accompagne le commit.
//
// ET IL TIENT L'ABSENCE : hors déploiement, rien n'est rendu. Un attribut qui dirait « dev » ou
// « unknown » aurait l'air d'attester et n'attesterait rien.

import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { DEPOT_DE_LA_VITRINE, versionServie } from "@/lib/config/version-servie";

const SITE_ROOT = new URL("..", import.meta.url).pathname;
const SHA = "a".repeat(40);
const QUAND = "2026-12-25T16:30:00Z";

function html(slug: string): string | null {
  const f = path.join(SITE_ROOT, "out", `${slug}.html`);
  return existsSync(f) ? readFileSync(f, "utf8").replace(/\s+/g, " ") : null;
}

describe("A. la fonction, dans ses deux états", () => {
  it("contexte de déploiement présent → le SHA complet, en clair", () => {
    const v = versionServie({ VERCEL_GIT_COMMIT_SHA: SHA, VERCEL_GIT_COMMIT_REF: "main", SITE_BUILD_AT: QUAND });
    expect(v).not.toBeNull();
    expect(v?.commit, "le SHA doit être rendu tel quel, non haché").toBe(SHA);
    expect(v?.ref).toBe("main");
    expect(v?.construitLe, "l'horodatage doit être CELUI DU SCRIPT, pas une horloge lue ici").toBe(QUAND);
  });

  it("contexte absent → `null`, et AUCUNE valeur de remplacement", () => {
    expect(versionServie({})).toBeNull();
    expect(versionServie({ VERCEL_GIT_COMMIT_SHA: "", SITE_BUILD_AT: QUAND })).toBeNull();
    expect(versionServie({ VERCEL_GIT_COMMIT_SHA: "   ", SITE_BUILD_AT: QUAND })).toBeNull();
  });

  it("une valeur mal formée n'atteste rien, donc elle n'est pas rendue", () => {
    // Un identifiant qui ne se résout nulle part est pire qu'une absence : il a l'air d'attester.
    for (const faux of ["dev", "unknown", "abc123", "g".repeat(40), SHA + "0"]) {
      expect(versionServie({ VERCEL_GIT_COMMIT_SHA: faux, SITE_BUILD_AT: QUAND }), `« ${faux} » accepté à tort`).toBeNull();
    }
  });

  it("sans horodatage de construction, rien n'est attesté", () => {
    // L'horodatage est posé par `scripts.build` et hérité par tous les processus de Next. Deux
    // versions antérieures le fabriquaient ici et l'export en portait DEUX valeurs pour un seul
    // déploiement — une horloge par processus. Aucune horloge de secours : un horodatage absent
    // fait disparaître l'attestation entière.
    expect(versionServie({ VERCEL_GIT_COMMIT_SHA: SHA })).toBeNull();
    for (const faux of ["hier", "2026-12-25", "2026-12-25T16:30:00.000Z", "2026-12-25 16:30:00Z"]) {
      expect(
        versionServie({ VERCEL_GIT_COMMIT_SHA: SHA, SITE_BUILD_AT: faux }),
        `« ${faux} » accepté à tort comme horodatage`,
      ).toBeNull();
    }
  });

  it("le dépôt est nommé, et c'est celui de la vitrine", () => {
    // « Le SHA de textos-site ou celui du contenu servi ? Le testeur doit savoir lequel. »
    expect(DEPOT_DE_LA_VITRINE).toBe("gangster-nerd/textos-site");
    expect(DEPOT_DE_LA_VITRINE, "un dépôt se nomme owner/name, sinon il ne se résout pas").toMatch(
      /^[\w.-]+\/[\w.-]+$/,
    );
  });

  it("aucune donnée de compte ne peut entrer par cette porte", () => {
    // `VERCEL_URL` porte l'identifiant du compte. Il n'est pas lu, et ce cas le prouve.
    const v = versionServie({
      VERCEL_GIT_COMMIT_SHA: SHA,
      SITE_BUILD_AT: QUAND,
      VERCEL_URL: "textos-site-abc-compte-prive.vercel.app",
      VERCEL_DEPLOYMENT_ID: "dpl_secret",
    });
    const rendu = JSON.stringify(v);
    expect(rendu).not.toContain("compte-prive");
    expect(rendu).not.toContain("dpl_secret");
  });
});

/**
 * CE GROUPE LIT L'EXPORT, ET IL SE SAUTE QUAND IL N'Y EN A PAS.
 *
 * Ma première version EXIGEAIT l'export : `expect(html("index")).not.toBeNull()`. Résultat mesuré,
 * sur `vitest` nu sans construction préalable — QUATRE échecs entre mes deux lots, tous à cette
 * seule cause. Le comportement était juste : construit, tout passe, 24 sur 24.
 *
 * Un banc qui échoue faute de l'artefact qu'il doit lire ne mesure pas ce qu'il prétend : il
 * signale l'absence d'une construction, pas un défaut du site. Et il crie au loup dans toutes les
 * exécutions qui ne construisent pas, ce qui finit par faire ignorer ses vrais rouges.
 *
 * La convention du dépôt pour ce cas est `skipIf(!existsSync(…))` — `contact-raccorde`,
 * `modalites-ecran`, `exported-html`, `faq-compte-dit` et deux autres l'emploient. Je la suis.
 *
 * LE RISQUE DE CETTE CONVENTION, nommé plutôt que tu : un banc qui se saute ne garde plus rien.
 * Ce qui le rattrape est que la porte — `pnpm ci:local`, quatre profils — CONSTRUIT toujours avant
 * de lancer la suite. Les cas ci-dessous y sont donc exécutés à chaque fois que la décision compte.
 * Le groupe A, lui, ne lit aucun export et ne se saute jamais.
 */
describe("B. ce que l'export sert", () => {
  const PAGES = ["index", "tarifs", "pricing", "en"] as const;
  const AUCUN_EXPORT = !existsSync(path.join(SITE_ROOT, "out", "index.html"));

  it.skipIf(AUCUN_EXPORT).each(PAGES)("/%s porte le marqueur, ou aucun des quatre attributs", (slug) => {
    const h = html(slug);
    if (h === null) return;
    const aCommit = /data-served-commit="([0-9a-f]{40})"/.exec(h);

    if (aCommit === null) {
      // Construction hors déploiement : les quatre disparaissent ENSEMBLE. Un seul qui resterait
      // serait un attribut orphelin, donc une attestation partielle — pire que rien.
      for (const a of ["data-served-commit", "data-served-repo", "data-served-at", "data-served-ref"]) {
        expect(h.includes(a), `${a} rendu sans le commit qu'il qualifie`).toBe(false);
      }
      return;
    }

    expect(h, `/${slug} ne nomme pas le dépôt à côté du SHA`).toContain(
      `data-served-repo="${DEPOT_DE_LA_VITRINE}"`,
    );
    expect(h, `/${slug} ne porte pas d'horodatage`).toMatch(
      /data-served-at="\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z"/,
    );
  });

  it.skipIf(AUCUN_EXPORT)("UN SEUL horodatage dans tout l'export — pas un par processus", () => {
    // Le défaut mesuré deux fois pendant l'écriture de ce lot. Un testeur qui compare deux pages
    // doit lire la même construction, sinon il conclut à deux déploiements.
    const valeurs = new Set<string>();
    for (const slug of PAGES) {
      const m = /data-served-at="([^"]+)"/.exec(html(slug) ?? "");
      if (m !== null) valeurs.add(m[1]);
    }
    expect(
      valeurs.size,
      `l'export porte ${valeurs.size} horodatages : ${[...valeurs].join(", ")}`,
    ).toBeLessThanOrEqual(1);
  });

  it.skipIf(AUCUN_EXPORT)("le marqueur n'est jamais un haché : il se résout tel quel", () => {
    const h = html("index") ?? "";
    // 12 caractères hexadécimaux, c'est la convention du produit que l'évaluateur a faulée.
    expect(
      /data-served-commit="[0-9a-f]{12}"/.test(h),
      "le marqueur a la forme d'un haché tronqué : ni recalculable, ni résoluble",
    ).toBe(false);
  });
});
