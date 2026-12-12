/**
 * LE SUFFIXE DE TITRE A UN SEUL PROPRIÉTAIRE.
 *
 * CE QUI ÉTAIT FAUX, mesuré le 11/12/2026 sur l'export de `main` @ `13c462f` :
 * **13 pages sur 28** portaient la marque deux fois dans leur `<title>` —
 * `Documents légaux — TextOS | TextOS`, `Insights — TextOS | TextOS`,
 * `Marc Prempain — TextOS | TextOS`, et neuf `Page not found | TextOS | TextOS`.
 * Visible dans l'onglet du navigateur, et dans les résultats de recherche le jour où
 * l'indexation s'ouvre.
 *
 * DEUX CAUSES, et elles ne se corrigent pas de la même façon :
 *
 *  (a) QUATRE PAGES écrivaient `— TextOS` dans leur propre titre, alors que
 *      `lib/config/root-metadata.ts` ajoute déjà `template: "%s | TextOS"`. Elles ont cessé : le
 *      suffixe appartient au gabarit, et à lui seul.
 *
 *  (b) LE 404 GLOBAL portait le suffixe en toutes lettres, pour une raison juste — il vit hors de
 *      tout groupe de locale, donc aucun gabarit parent ne l'atteint, et `out/404.html` était
 *      correct. Mais le même fichier sert `notFound()` appelé depuis des routes QUI ont un parent,
 *      et là le gabarit s'appliquait par-dessus. `{ absolute }` ne TESTE pas cette condition, il en
 *      SUPPRIME la dépendance : la valeur vaut telle quelle, avec parent comme sans.
 *
 * LE GROUPE B EST L'INVARIANT, et ce n'est pas une liste. Nommer les treize pages connues aurait
 * laissé passer la quatorzième.
 *
 * LE GROUPE C EST MA PROPRE FAUTE D'INSTRUMENT, devenue un test. Mon premier recensement comptait
 * les occurrences du mot `TextOS` et donnait 15 pages : il prenait `/faq`
 * (« Questions about how TextOS measures | TextOS ») et sa page fille, qui portent la marque DANS
 * LEUR PHRASE et non en suffixe. Un prédicat qui les signalerait à nouveau est faux, et ce groupe
 * le dira.
 */
import { existsSync, globSync, readFileSync } from "node:fs";
import path from "node:path";

import { describe, expect, test } from "vitest";

const ROOT = process.cwd();
const OUT = path.join(ROOT, "out");

/** Le suffixe, LU dans le gabarit — jamais recopié ici. */
function suffixe(): string {
  const src = readFileSync(path.join(ROOT, "lib", "config", "root-metadata.ts"), "utf8");
  const m = /template:\s*"%s\s*\|\s*([^"]+)"/.exec(src);
  expect(m, "le gabarit de titre a changé de forme : revérifier ce banc").not.toBeNull();
  return m![1].trim();
}

function titre(fichier: string): string | null {
  const m = /<title>([^<]*)<\/title>/.exec(readFileSync(fichier, "utf8"));
  if (m === null) return null;
  return m[1]
    .replace(/&#x27;/g, "'")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .trim();
}

/**
 * Le titre porte-t-il la marque DEUX FOIS en position de suffixe ?
 *
 * On retire le suffixe final, puis on regarde si ce qui reste finit ENCORE par la marque précédée
 * d'un séparateur. La marque au milieu d'une phrase n'est donc pas comptée — c'est exactement ce
 * que mon premier prédicat confondait.
 */
function suffixeDouble(t: string): boolean {
  const marque = suffixe();
  const sansDernier = t.replace(new RegExp(`\\s*\\|\\s*${marque}$`), "");
  return new RegExp(`(—|\\|)\\s*${marque}$`).test(sansDernier);
}

function pagesExportees(): readonly string[] {
  return globSync(path.join(OUT, "**/*.html"));
}

describe("A. l'instrument", () => {
  test("le suffixe est lu dans le gabarit, et il n'est pas vide", () => {
    expect(suffixe()).toBe("TextOS");
  });

  test("le prédicat distingue un suffixe doublé d'une marque dans la phrase", () => {
    expect(suffixeDouble("Documents légaux — TextOS | TextOS")).toBe(true);
    expect(suffixeDouble("Page not found | TextOS | TextOS")).toBe(true);
    expect(suffixeDouble("Documents légaux | TextOS")).toBe(false);
    expect(suffixeDouble("Questions about how TextOS measures | TextOS")).toBe(false);
    expect(suffixeDouble("TextOS — Authority Intelligence System")).toBe(false);
  });

  test("l'export existe et compte assez de pages pour que B dise quelque chose", () => {
    expect(existsSync(OUT), "lancer `pnpm build`").toBe(true);
    expect(pagesExportees().length).toBeGreaterThan(20);
  });
});

describe("B. l'invariant : aucune page ne porte la marque deux fois", () => {
  test("zéro page au suffixe doublé, sans exception nommée", () => {
    const fautives = pagesExportees()
      .filter((f) => {
        const t = titre(f);
        return t !== null && suffixeDouble(t);
      })
      .map((f) => `${path.relative(OUT, f)} → « ${titre(f)} »`);
    expect(fautives, `suffixe doublé : ${fautives.join(" · ")}`).toEqual([]);
  });

  test("et chaque page exportée a bien un titre à examiner", () => {
    const muettes = pagesExportees().filter((f) => titre(f) === null);
    expect(muettes.map((f) => path.relative(OUT, f))).toEqual([]);
  });
});

describe("C. le prédicat ne signale pas la marque employée dans une phrase", () => {
  test("/faq et sa page fille ne sont PAS fautives", () => {
    // C'est ma faute d'instrument du 11/12/2026, devenue une garantie : un recensement qui
    // compterait les occurrences du mot les signalerait, et il aurait tort.
    for (const page of ["faq.html", "faq/does-textos-automatically-verify-claims.html"]) {
      const f = path.join(OUT, page);
      if (!existsSync(f)) continue;
      const t = titre(f)!;
      expect(t, `${page} doit contenir la marque dans sa phrase`).toContain(suffixe());
      expect(suffixeDouble(t), `${page} signalée à tort`).toBe(false);
    }
  });
});

describe("D. le 404 garde son suffixe — avec parent comme sans", () => {
  test("le 404 global, qui n'a aucun layout parent, le porte", () => {
    const t = titre(path.join(OUT, "404.html"));
    expect(t).toBe(`Page not found | ${suffixe()}`);
  });

  test("toute page « Page not found » le porte UNE SEULE FOIS, où qu'elle soit rendue", () => {
    // C'est la situation que le suffixe en dur servait mal : sous un layout parent, le gabarit
    // s'applique, et `{ absolute }` l'empêche de s'ajouter une seconde fois.
    //
    // CE TEST A D'ABORD EXIGÉ `sous.length > 1`, comme témoin d'anti-vacuité — et il a rougi dans
    // `verify:a3r`, qui construit en `CONTENT_PREVIEW_MODE`. La raison est instructive : en mode
    // preview les douze articles sont exportés, donc les huit hubs de sujet ONT du contenu et ne
    // sont plus des 404. Il n'en reste qu'un, `out/404.html`. Les neuf 404 imbriqués sont un fait
    // du BUILD CONSOMMATEUR — c'est-à-dire de ce que voit un visiteur — pas de tout build.
    //
    // L'exigence était donc dépendante du mode, et le mode de construction fait partie de la
    // mesure. Ce test assure désormais ce qui vaut dans LES DEUX modes : chaque page 404, quelle
    // qu'elle soit, porte son suffixe une seule fois. Le CONTRASTE entre le 404 global et les 404
    // imbriqués est prouvé ailleurs — acte 4 de `scripts/epreuve-titre-suffixe.sh`, qui construit
    // en mode consommateur, où ces pages existent.
    const sous = pagesExportees().filter((f) => {
      const t = titre(f);
      return t !== null && t.startsWith("Page not found");
    });
    expect(sous.length, "aucune page « Page not found » : le banc ne mesurerait rien").toBeGreaterThan(0);
    for (const f of sous) {
      expect(titre(f), path.relative(OUT, f)).toBe(`Page not found | ${suffixe()}`);
    }
  });
});

describe("E. le suffixe n'a qu'un propriétaire, dans la source", () => {
  test("aucune page ne réécrit la marque en suffixe dans son propre `title`", () => {
    // Garde subordonnée : c'est le groupe B, mesuré sur l'export, qui fait foi. Celle-ci ferme la
    // porte à l'écriture plutôt qu'au rendu, pour que la faute se voie en relecture.
    const marque = suffixe();
    const fautifs = globSync(path.join(ROOT, "app", "**/*.tsx"))
      .filter((f) => new RegExp(`title:\\s*"[^"]*(—|\\|)\\s*${marque}"`).test(readFileSync(f, "utf8")))
      .map((f) => path.relative(ROOT, f));
    expect(fautifs, `écrivent le suffixe elles-mêmes : ${fautifs.join(", ")}`).toEqual([]);
  });
});
