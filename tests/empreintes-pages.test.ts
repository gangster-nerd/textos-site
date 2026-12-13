import { describe, expect, it } from "vitest";
import { comparer, normaliser, type Manifeste } from "../scripts/empreintes-pages";

// L'outil a été écrit parce qu'une comparaison d'octets rendait 40/40 pages différentes entre
// DEUX CONSTRUCTIONS DE LA MÊME RÉFÉRENCE. Ces tests portent sur la normalisation elle-même ;
// la preuve de bout en bout est `pnpm empreintes:verifier` sur deux relevés d'un même commit.

const page = (identifiant: string, chunk: string) =>
  `<!DOCTYPE html><!--${identifiant}--><html><head>` +
  `<script src="/_next/static/chunks/${chunk}.js"></script></head>` +
  `<body><main><h1>Titre</h1></main>` +
  `<script>self.__next_f.push([1,"0:{\\"b\\":\\"${identifiant}\\"}"])</script></body></html>`;

describe("A. la normalisation neutralise ce qui bouge sans que le contenu change", () => {
  it("rend identiques deux constructions du même contenu", () => {
    const a = normaliser(page("FJfoN3ZiGQUZKymSnDfD6", "560-80f8fdba"), "FJfoN3ZiGQUZKymSnDfD6");
    const b = normaliser(page("flEqGTRzyuN2QhRognpqe", "560-9c1aa7e4"), "flEqGTRzyuN2QhRognpqe");
    expect(a).toBe(b);
  });

  it("neutralise l'identifiant partout, pas seulement dans le commentaire de tête", () => {
    const n = normaliser(page("ABCdef123", "x-1"), "ABCdef123");
    expect(n).not.toContain("ABCdef123");
  });

  it("neutralise le commentaire de tête même sans `.next/BUILD_ID`", () => {
    expect(normaliser("<!DOCTYPE html><!--inconnu--><html></html>", null)).toBe(
      "<!DOCTYPE html><html></html>",
    );
  });

  it("neutralise les noms de chunks, qui portent une empreinte du code", () => {
    const n = normaliser(page("id", "560-80f8fdbafefb76cb"), "id");
    expect(n).not.toContain("80f8fdbafefb76cb");
    expect(n).toContain("/_next/CHUNK");
  });
});

describe("B. mais elle NE neutralise PAS un vrai changement de contenu", () => {
  // Sans ce groupe, la normalisation pourrait tout effacer et rendre « identique » toujours.
  it("distingue deux titres différents", () => {
    const un = normaliser(page("id", "c"), "id");
    const deux = normaliser(page("id", "c").replace("Titre", "Autre titre"), "id");
    expect(un).not.toBe(deux);
  });

  it("distingue une directive robots ajoutée", () => {
    const base = page("id", "c");
    const avec = base.replace("</head>", '<meta name="robots" content="noindex"/></head>');
    expect(normaliser(base, "id")).not.toBe(normaliser(avec, "id"));
  });
});

const manifeste = (normalise: Record<string, string>): Manifeste => ({
  brut: normalise,
  normalise,
  identifiantConstruction: "id",
  pages: Object.keys(normalise).length,
});

describe("C. la comparaison nomme ce qui bouge", () => {
  it("compte les ajouts, les retraits et les changements séparément", () => {
    const c = comparer(
      manifeste({ "a.html": "1", "b.html": "2", "parti.html": "3" }),
      manifeste({ "a.html": "1", "b.html": "MODIFIÉ", "neuf.html": "4" }),
    );
    expect(c.ajoutees).toEqual(["neuf.html"]);
    expect(c.retirees).toEqual(["parti.html"]);
    expect(c.changees).toEqual(["b.html"]);
    expect(c.communes).toBe(2);
  });

  it("rend zéro changement sur deux relevés identiques", () => {
    const m = manifeste({ "a.html": "1", "b.html": "2" });
    const c = comparer(m, m);
    expect([c.ajoutees.length, c.retirees.length, c.changees.length]).toEqual([0, 0, 0]);
  });
});
