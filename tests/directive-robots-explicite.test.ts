import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";

// LA GARDE DE SOURCE, complémentaire de celle d'artefact.
//
// `tests/insights-directive-explicite.test.ts` groupe C parcourt les pages EXPORTÉES et exige
// de chacune une balise `robots`. Elle est déjà universelle : rien à y élargir. Mais elle ne voit
// qu'une route dont un document existe — une route construite par `generateStaticParams` n'exporte
// que ce que le corpus contient. Une branche de ternaire que nul document n'emprunte encore
// n'apparaît dans aucun artefact, donc dans aucune mesure.
//
// MESURÉ le 12/12/2026 : en mutant un document de méthode en `indexingPolicy: index`, la page
// n'émettait AUCUNE directive, verrou d'indexation fermé comme ouvert. Le défaut du moteur
// s'appliquait, et le verrou était contourné. La garde d'artefact a bien rougi — mais seulement
// une fois la mutation faite. Celle-ci rougit sur la forme, avant qu'un document ne l'emprunte.

const pages = execFileSync(
  "find",
  ["app", "-name", "page.tsx", "-o", "-name", "page.ts"],
  { encoding: "utf-8" },
)
  .split("\n")
  .filter(Boolean)
  .sort();

/**
 * L'expression qui suit `robots:`, jusqu'à la virgule de même profondeur.
 * On lit l'expression entière, pas la ligne : le défaut mesuré s'étalait sur quatre lignes.
 */
function expressionsRobots(source: string): string[] {
  const trouvees: string[] = [];
  const re = /(^|[\s{,])robots\s*:/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(source)) !== null) {
    let i = m.index + m[0].length;
    let profondeur = 0;
    let fin = i;
    for (; fin < source.length; fin += 1) {
      const c = source[fin];
      if (c === "{" || c === "[" || c === "(") profondeur += 1;
      else if (c === "}" || c === "]" || c === ")") {
        if (profondeur === 0) break;
        profondeur -= 1;
      } else if (c === "," && profondeur === 0) break;
    }
    trouvees.push(source.slice(i, fin));
  }
  return trouvees;
}

/** Les commentaires portent les raisons, et les raisons citent ce qu'elles corrigent. */
function sansCommentaires(source: string): string {
  return source.replace(/\/\*[\s\S]*?\*\//g, " ").replace(/\/\/[^\n]*/g, " ");
}

describe("A. l'instrument voit les pages", () => {
  it("trouve les fichiers de page de l'application", () => {
    expect(pages.length).toBeGreaterThan(15);
  });

  it("trouve des déclarations `robots` à surveiller", () => {
    const avec = pages.filter((p) =>
      expressionsRobots(sansCommentaires(readFileSync(p, "utf-8"))).length > 0,
    );
    expect(avec.length).toBeGreaterThan(2);
  });

  it("sait reconnaître la forme fautive quand on la lui donne", () => {
    const fautif = `export const metadata = {
      title: "x",
      robots:
        doc.frontmatter.indexingPolicy === "noindex"
          ? { index: false, follow: true }
          : undefined,
      other: 1,
    };`;
    const [expr] = expressionsRobots(fautif);
    expect(expr).toBeDefined();
    expect(/\bundefined\b/.test(expr)).toBe(true);
  });

  it("ne confond pas une forme correcte avec la forme fautive", () => {
    const correct = `robots: { index: a && b, follow: true },`;
    expect(/\bundefined\b/.test(expressionsRobots(correct)[0] ?? "")).toBe(false);
  });
});

describe("B. aucune route n'émet de directive absente", () => {
  for (const page of pages) {
    const source = sansCommentaires(readFileSync(page, "utf-8"));
    const exprs = expressionsRobots(source);
    if (exprs.length === 0) continue;
    it(`${page} ne peut pas valoir \`undefined\``, () => {
      for (const expr of exprs) {
        expect(
          /\bundefined\b/.test(expr),
          `\`robots\` peut valoir \`undefined\` : aucune balise n'est émise, et le défaut du ` +
            `moteur — « index » — s'applique, verrou fermé comme ouvert. Expression lue : ${expr.trim()}`,
        ).toBe(false);
      }
    });
  }
});

describe("C. aucune route n'indexe sans consulter le verrou", () => {
  for (const page of pages) {
    const source = sansCommentaires(readFileSync(page, "utf-8"));
    const exprs = expressionsRobots(source);
    if (exprs.length === 0) continue;
    it(`${page} compose \`index\` avec le verrou du site`, () => {
      for (const expr of exprs) {
        const index = /index\s*:\s*([^,}]+)/.exec(expr);
        if (!index) continue;
        const valeur = index[1].trim();
        if (valeur === "false") continue; // un refus n'a pas besoin du verrou
        expect(
          /allowIndexing/.test(valeur),
          `\`index\` vaut \`${valeur}\` sans consulter \`siteConfig.allowIndexing\` : la page ` +
            `pourrait s'indexer verrou fermé. Les deux conditions se composent, l'une ne ` +
            `remplace pas l'autre.`,
        ).toBe(true);
      }
    });
  }
});

describe("D. aucune route ne conditionne `follow` au verrou du site", () => {
  // La régression que j'ai commise moi-même dans `9408c31`, et que `insights/topic/[slug]`
  // portait encore le 12/12/2026 : `follow: siteConfig.allowIndexing`.
  //
  // `follow` ne porte pas sur la page qui l'émet. Il porte sur le droit des AUTRES pages à
  // recevoir du signal à travers elle. Le verrou d'indexation du site dit si CE site veut être
  // indexé ; il ne dit rien du droit des pages liées. Les lier revient à couper le signal vers
  // ses propres articles dès que le site se ferme, ce que personne n'a décidé.
  //
  // Un littéral — `true` comme `false` — reste permis : une page « introuvable » refuse les deux
  // à dessein. Ce qui est interdit, c'est de faire dépendre `follow` du verrou.
  for (const page of pages) {
    const source = sansCommentaires(readFileSync(page, "utf-8"));
    const exprs = expressionsRobots(source);
    if (exprs.length === 0) continue;
    it(`${page} décide \`follow\` sans consulter le verrou`, () => {
      for (const expr of exprs) {
        const follow = /follow\s*:\s*([^,}]+)/.exec(expr);
        if (!follow) continue;
        const valeur = follow[1].trim();
        expect(
          /allowIndexing/.test(valeur),
          `\`follow\` vaut \`${valeur}\` : il suit le verrou du site, alors qu'il porte sur le ` +
            `droit des autres pages à recevoir du signal à travers celle-ci. Verrou fermé, la ` +
            `page couperait le signal vers ses propres liens.`,
        ).toBe(false);
      }
    });
  }
});
