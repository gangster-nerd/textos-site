/**
 * `/insights` DÉCLARE SA DIRECTIVE, DANS LES DEUX ÉTATS DU VERROU.
 *
 * LE PIÈGE QUI ÉTAIT ARMÉ, mesuré le 11/12/2026 sur un build verrou ouvert de `main` @ `13c462f` :
 *
 *     robots: siteConfig.allowIndexing ? undefined : { index: false, follow: true },
 *
 * Verrou fermé → `noindex`, juste. Verrou OUVERT → `undefined` → AUCUNE balise `meta robots`
 * → indexable par le défaut du moteur. Et le contenu visible de la page était, en entier :
 * « Nothing to show yet — No articles are currently published in this section. »
 *
 * Ce n'était pas un défaut ce jour-là : le verrou était fermé. C'était un défaut qui se
 * déclenchait AU MOMENT de la décision d'ouverture — le pire moment pour en découvrir un, parce
 * qu'il se mêle à la décision et qu'on croit que c'est elle qui a mal tourné.
 *
 * CE QUI A CHANGÉ : la directive suit ce que la page LISTE, pas l'état du verrou. Les deux
 * conditions se composent. Le verrou décide si le SITE est indexable ; il n'a jamais décidé si
 * CETTE page méritait de l'être.
 *
 * LE GROUPE C EST LE PLUS IMPORTANT, et il n'est pas une liste. Il interroge TOUTES les pages
 * exportées et exige qu'AUCUNE n'omette sa directive. Un recensement nommant les pages connues
 * aurait laissé passer la suivante ; c'est d'ailleurs par une absence, et non par une valeur
 * fausse, que ce défaut-ci s'était glissé — `grep` sur `allowIndexing ?` le trouvait, mais
 * seulement parce qu'il avait cette forme-là. Une page qui omettrait sa directive autrement y
 * échapperait.
 *
 * LE CHOIX DE PRODUIT EST ICI, ET IL EST À MARC : verrou ouvert et section vide, faut-il
 * `noindex` (une page vide n'entre pas dans l'index) ou `index` (l'URL s'installe dès le premier
 * jour) ? Le dépôt porte `noindex`, et le groupe D l'atteste. Si Marc tranche autrement, CE banc
 * rougit, et il rougit à l'endroit exact où la décision se change. C'est voulu.
 */
import { existsSync, globSync, readFileSync } from "node:fs";
import path from "node:path";

import { afterEach, describe, expect, test, vi } from "vitest";

import { listInsightEntries } from "@/lib/content-surface-engine/site-integration";

const ROOT = process.cwd();
const OUT = path.join(ROOT, "out");

/** Directive `robots` d'une page exportée. `null` quand la page n'en déclare AUCUNE. */
function directive(fichier: string): string | null {
  const m = /<meta name="robots" content="([^"]*)"/.exec(readFileSync(fichier, "utf8"));
  return m === null ? null : m[1];
}

function pagesExportees(): readonly string[] {
  return globSync(path.join(OUT, "**/*.html"));
}

// ── A. L'instrument ─────────────────────────────────────────────────────────────────────────────

describe("A. de quoi ce banc parle", () => {
  test("aucun document du corpus n'est publié aujourd'hui — la branche VIDE est celle qui vit", () => {
    const publies = listInsightEntries().filter(
      (e) => e.document.truth.publicationStatus === "published",
    );
    // Si cette attente rougit, c'est que le premier article a été publié : la page doit alors
    // devenir indexable d'elle-même, et c'est le groupe D qui le dit.
    expect(publies.length).toBe(0);
  });

  test("l'export existe, et il contient la page", () => {
    expect(existsSync(path.join(OUT, "insights.html")), "lancer `pnpm build`").toBe(true);
    expect(pagesExportees().length).toBeGreaterThan(10);
  });
});

// ── B. La page elle-même ────────────────────────────────────────────────────────────────────────

describe("B. /insights déclare sa directive", () => {
  test("elle en déclare une, et ce n'est pas une absence", () => {
    const d = directive(path.join(OUT, "insights.html"));
    expect(d, "aucune balise robots : le défaut du moteur s'appliquerait, et il vaut « index »").not.toBeNull();
  });

  test("la section est vide, donc la page ne demande pas à être indexée", () => {
    const d = directive(path.join(OUT, "insights.html"));
    expect(d).toContain("noindex");
  });

  test("mais elle laisse passer le signal : `follow`", () => {
    // `follow` ne porte pas sur cette page : il porte sur le droit des AUTRES pages à recevoir du
    // signal à travers elle. Ce droit ne dépend pas de ce que celle-ci liste aujourd'hui.
    expect(directive(path.join(OUT, "insights.html"))).toContain("follow");
    expect(directive(path.join(OUT, "insights.html"))).not.toContain("nofollow");
  });

  test("le corps et les métadonnées ne se contredisent pas", () => {
    const html = readFileSync(path.join(OUT, "insights.html"), "utf8");
    const vide = html.includes('data-empty-state="insights"');
    const demandeIndexation = !(directive(path.join(OUT, "insights.html")) ?? "").includes("noindex");
    expect(
      vide && demandeIndexation,
      "la page affiche « rien à montrer » ET demande à être indexée : elle se contredit",
    ).toBe(false);
  });
});

// ── C. L'invariant absolu, sur TOUTES les pages ─────────────────────────────────────────────────

describe("C. aucune page exportée n'omet sa directive", () => {
  test("toutes déclarent `robots`, sans exception nommée", () => {
    const muettes = pagesExportees()
      .filter((f) => directive(f) === null)
      .map((f) => path.relative(OUT, f));
    expect(
      muettes,
      `page(s) sans directive robots — le défaut du moteur (« index ») s'y appliquerait : ${muettes.join(", ")}`,
    ).toEqual([]);
  });

  test("et le banc a bien interrogé tout l'export, pas trois fichiers", () => {
    // Anti-vacuité : un `globSync` qui ne rend rien ferait passer le test précédent.
    expect(pagesExportees().length).toBeGreaterThan(20);
  });
});

// ── D. Le verrou OUVERT — l'état qu'aucun test n'exerçait ───────────────────────────────────────

describe("D. les quatre combinaisons (verrou × contenu)", () => {
  afterEach(() => {
    vi.resetModules();
    vi.doUnmock("@/lib/config/site");
    vi.doUnmock("@/lib/content-surface-engine/site-integration");
    vi.doUnmock("@/lib/config/preview-visibility");
  });

  async function robotsPour(verrouOuvert: boolean, nombreDArticles: number) {
    vi.resetModules();
    vi.doMock("@/lib/config/site", () => ({
      siteConfig: { allowIndexing: verrouOuvert, origin: "https://epreuve.invalid" },
    }));
    vi.doMock("@/lib/config/preview-visibility", () => ({
      previewVisibility: { showDraftContent: false },
    }));
    vi.doMock("@/lib/content-surface-engine/site-integration", () => ({
      listInsightEntries: () =>
        Array.from({ length: nombreDArticles }, (_, i) => ({
          slug: `faux-${i}`,
          document: {
            identity: { title: `Faux ${i}`, description: "d" },
            truth: { publicationStatus: "published" },
          },
        })),
    }));
    const mod = await import("@/app/(en)/insights/page");
    const meta = mod.generateMetadata();
    return meta.robots as { index: boolean; follow: boolean };
  }

  test("verrou FERMÉ, section vide → noindex", async () => {
    expect(await robotsPour(false, 0)).toEqual({ index: false, follow: true });
  });

  test("verrou FERMÉ, articles publiés → noindex quand même : le site n'est pas ouvert", async () => {
    expect(await robotsPour(false, 3)).toEqual({ index: false, follow: true });
  });

  test("verrou OUVERT, section VIDE → noindex — c'est ici que le piège se déclenchait", async () => {
    // Avant ce lot, cette combinaison rendait `undefined` : aucune directive, donc indexable.
    expect(await robotsPour(true, 0)).toEqual({ index: false, follow: true });
  });

  test("verrou OUVERT, articles publiés → index : la page devient indexable d'elle-même", async () => {
    expect(await robotsPour(true, 2)).toEqual({ index: true, follow: true });
  });

  test("la directive n'est JAMAIS `undefined`, dans aucune des quatre", async () => {
    for (const verrou of [false, true]) {
      for (const n of [0, 2]) {
        const r = await robotsPour(verrou, n);
        expect(r, `verrou=${verrou} articles=${n}`).toBeDefined();
        expect(typeof r.index, `verrou=${verrou} articles=${n}`).toBe("boolean");
      }
    }
  });
});
