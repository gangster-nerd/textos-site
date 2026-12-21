/**
 * LES QUATRE ÉTAPES DU RÉCIT NE SE FONT PLUS PASSER POUR DES ONGLETS — `ACQ10-08`.
 *
 * LE GRIEF : « Absent · Opportunity detected · Draft & approve · Presence observed — quatre étapes
 * qui ressemblent à des onglets inactifs. »
 *
 * CE QUI LE CAUSAIT, mesuré dans `app/globals.css` avant correction :
 *
 *   .value-story__steps li                      bordure · rayon · rembourrage   → l'aspect d'un bouton
 *   .value-story__steps li[data-active="true"]  border-color: --color-action-primary
 *
 * **Le jeton d'ACTION sur un élément qui n'en déclenche aucune.** Les quatre sont des `<li>` : ni
 * focalisables, ni cliquables, sans gestionnaire. La mise en forme promettait une interaction que
 * le balisage ne porte pas, et l'étape courante avait l'air « sélectionnée ».
 *
 * LA RÉPARATION SUIT LE CRITÈRE DANS SA BRANCHE LA MOINS CHÈRE. Le critère dit : « chaque étape est
 * accessible au clavier ET au clic **OU** se lit clairement comme du texte statique ». Construire de
 * vrais onglets pour satisfaire un grief qui demande d'arrêter de faire croire qu'ils le sont
 * aurait été le contresens exact. Donc : du texte, séparé par des chevrons, l'étape courante
 * distinguée par le poids et la couleur du TEXTE.
 *
 * ET LE BALISAGE DIT CE QU'IL EST : un nom accessible qui annonce que la scène se parcourt seule,
 * et `aria-current="step"` — une PROGRESSION, jamais une sélection. Aucun `role` d'onglet n'est
 * ajouté : il faudrait alors les rendre réellement activables.
 */

import { existsSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";

import { describe, expect, test } from "vitest";

const SOURCE_CSS = path.join(process.cwd(), "app/globals.css");
const EXPORT = path.join(process.cwd(), "out/en.html");

function blocCss(selecteur: string): string {
  const css = readFileSync(SOURCE_CSS, "utf8");
  const i = css.indexOf(selecteur);
  if (i === -1) throw new Error(`sélecteur absent de globals.css : ${selecteur}`);
  return css.slice(i, css.indexOf("}", i) + 1);
}

describe("A. la mise en forme ne promet plus d'interaction", () => {
  test("les étiquettes n'ont plus bordure, rayon ni rembourrage de contrôle", () => {
    const bloc = blocCss(".value-story__steps li {");
    for (const promesse of ["border:", "border-radius", "box-shadow", "cursor: pointer"]) {
      expect(bloc, `« ${promesse} » promet un contrôle`).not.toContain(promesse);
    }
  });

  test("et l'étape courante n'emprunte plus le JETON D'ACTION", () => {
    // Le cœur du défaut : `--color-action-primary` sur un élément qui ne déclenche rien. Ce cas
    // rougit si quelqu'un le réintroduit, par distraction ou pour « mieux voir » l'étape.
    const bloc = blocCss('.value-story__steps li[data-active="true"] {');
    expect(
      bloc,
      "le jeton d'action est revenu sur une étiquette qui n'agit pas",
    ).not.toContain("--color-action-primary");
    expect(bloc, "l'étape courante n'est plus distinguée du tout").toMatch(/font-weight|color:/);
  });
});

describe("B. le balisage dit ce qu'il est", () => {
  const html = existsSync(EXPORT) ? readFileSync(EXPORT, "utf8") : "";

  test.skipIf(!existsSync(EXPORT))("la liste servie porte un nom accessible", () => {
    const ol = /<ol class="value-story__steps"[^>]*>/.exec(html)?.[0] ?? "";
    expect(ol, "la liste des étapes n'est plus servie").not.toBe("");
    expect(ol, "la liste ne dit pas ce qu'elle est").toContain("aria-label");
  });

  test.skipIf(!existsSync(EXPORT))("l'étape courante est une PROGRESSION, pas une sélection", () => {
    const bloc = /<ol class="value-story__steps"[\s\S]*?<\/ol>/.exec(html)?.[0] ?? "";
    expect((bloc.match(/aria-current="step"/g) ?? []).length, "une seule étape courante attendue").toBe(1);
    expect(bloc, "un rôle d'onglet a été ajouté sans rendre les étapes activables").not.toContain('role="tab');
    expect(bloc, "un état sélectionné est annoncé alors que rien n'est sélectionnable").not.toContain("aria-selected");
  });

  test.skipIf(!existsSync(EXPORT))("aucune étape n'est focalisable ni cliquable — et c'est cohérent", () => {
    // La moitié qu'il ne faut pas oublier : le grief serait tout aussi vrai si on ajoutait
    // `tabindex` sans comportement. Ce cas interdit la fausse interactivité dans l'autre sens.
    const bloc = /<ol class="value-story__steps"[\s\S]*?<\/ol>/.exec(html)?.[0] ?? "";
    for (const faux of ["tabindex", "onclick", "<button", "<a "]) {
      expect(bloc, `« ${faux} » rend les étapes faussement interactives`).not.toContain(faux);
    }
  });

  test.skipIf(!existsSync(EXPORT))("les quatre étiquettes sont servies, dans l'ordre du récit", () => {
    const bloc = /<ol class="value-story__steps"[\s\S]*?<\/ol>/.exec(html)?.[0] ?? "";
    const labels = [...bloc.matchAll(/<li[^>]*>([^<]+)<\/li>/g)].map((m) => m[1]!.trim());
    expect(labels.length, "le nombre d'étapes a changé").toBe(4);
    expect(labels[0], "le récit ne commence plus par l'absence").toBe("Absent");
    expect(labels[labels.length - 1], "le récit ne finit plus par la présence observée").toBe("Presence observed");
  });
});

describe("C. le CSS servi porte bien la correction", () => {
  const dir = path.join(process.cwd(), "out/_next/static/css");

  test.skipIf(!existsSync(dir))("la feuille servie n'applique plus de contour d'action aux étapes", () => {
    // Le banc A lit la SOURCE ; celui-ci lit ce qui est SERVI. Une source corrigée et une feuille
    // périmée diraient deux choses différentes au visiteur et au relecteur.
    const feuilles = readdirSync(dir).filter((f) => f.endsWith(".css"));
    expect(feuilles.length, "aucune feuille servie").toBeGreaterThan(0);
    const css = feuilles.map((f) => readFileSync(path.join(dir, f), "utf8")).join("\n");
    const regles = [...css.matchAll(/\.value-story__steps li[^{]*\{[^}]*\}/g)].map((m) => m[0]);
    expect(regles.length, "les règles des étapes ne sont plus servies").toBeGreaterThan(0);
    for (const r of regles) {
      expect(r, `règle servie promettant un contrôle : ${r}`).not.toMatch(/border(-radius|:)|action-primary/);
    }
  });
});
