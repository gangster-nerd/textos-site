/**
 * LE STORYBOARD SANS JAVASCRIPT — trois étiquettes qui nommaient des états inatteignables.
 *
 * CE QUI ÉTAIT FAUX, mesuré dans Chromium le 11/12/2026 sur `out/en.html` servi en HTTP :
 * JS coupé, le storyboard restait figé à l'étape 1 après 5,4 s — plus de deux périodes du
 * minuteur — et les trois étiquettes `Opportunity detected`, `Draft & approve`,
 * `Presence observed` s'affichaient sans que rien ne puisse les activer. Elles ne sont pas
 * cliquables : seul `setInterval` les fait avancer, et il ne démarre jamais sans JS.
 *
 * LA RÈGLE N'A PAS CHANGÉ, elle a été branchée au bon endroit. `app/globals.css` l'écrit depuis
 * l'origine, juste au-dessus de `.value-story__static` : « les quatre états visibles à la fois,
 * jamais un seul frame figé en plein milieu d'une transition qui ne jouera pas. » Elle était
 * conditionnée à la PRÉFÉRENCE du visiteur (`prefers-reduced-motion`) alors qu'elle parle de la
 * TRANSITION. Sans JS, la transition ne joue pas non plus.
 *
 * CE BANC MESURE L'EXPORT, jamais le composant : un `<noscript>` juste dans le TSX et absent du
 * HTML servi ne protège personne. Et il lit la sous-chaîne `<noscript>…</noscript>` brute plutôt
 * qu'un arbre analysé, parce que les analyseurs HTML traitent diversement le contenu de
 * `<noscript>` — tantôt des nœuds, tantôt du texte. La sous-chaîne, elle, est ce que le navigateur
 * reçoit.
 *
 * LES QUATRE LIBELLÉS NE SONT PAS RECOPIÉS ICI : ils viennent de `VALUE_STORY_FRAMES`. Ajouter un
 * cinquième état à la fixture sans l'inclure dans la voie sans-JS fait rougir ce banc.
 */
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

import { describe, expect, test } from "vitest";

import { VALUE_STORY_FRAMES } from "@/lib/product-proof/value-story-example";

const PAGE = path.join(process.cwd(), "out", "en.html");

function page(): string {
  expect(existsSync(PAGE), `export absent : ${PAGE} — lancer \`pnpm build\``).toBe(true);
  return readFileSync(PAGE, "utf8");
}

/** La sous-chaîne `<noscript>…</noscript>`, telle que le navigateur la reçoit. */
function noscript(html: string): string {
  const m = /<noscript>([\s\S]*?)<\/noscript>/.exec(html);
  expect(m, "aucun <noscript> dans la page exportée").not.toBeNull();
  return m![1];
}

describe("A. le banc a de quoi mesurer", () => {
  test("la fixture déclare plus d'un état — sinon « étiquettes mortes » n'a pas de sens", () => {
    expect(VALUE_STORY_FRAMES.length).toBeGreaterThan(2);
  });

  test("la page exportée contient bien le storyboard", () => {
    expect(page()).toContain('class="value-story"');
  });
});

describe("B. sans JavaScript, les quatre états sont montrés", () => {
  test("le <noscript> porte les QUATRE libellés de la fixture", () => {
    const ns = noscript(page());
    for (const frame of VALUE_STORY_FRAMES) {
      // `&` est échappé dans le HTML servi (`Draft &amp; approve`) : on compare sur la forme reçue.
      const attendu = frame.label.replace(/&/g, "&amp;");
      expect(ns, `état « ${frame.label} » absent de la voie sans-JS`).toContain(attendu);
    }
  });

  test("il masque la scène animée, pas seulement les étiquettes", () => {
    // Trois étiquettes grises sous une scène disparue diraient encore moins que rien : c'est le
    // conteneur entier qui s'efface, `<ol>` compris.
    expect(noscript(page())).toContain(".value-story__stage-wrap{display:none}");
  });

  test("la grille statique est DANS le <noscript>, pas ailleurs dans la page", () => {
    const html = page();
    const ns = noscript(html);
    expect(ns).toContain('class="value-story__static"');
    // Hors `<noscript>`, la grille ne doit pas être servie : elle le serait à tout le monde, et
    // c'est précisément le saut de mise en page que le composant refuse d'imposer à chaque visite.
    const horsNoscript = html.replace(/<noscript>[\s\S]*?<\/noscript>/g, "");
    expect(horsNoscript).not.toContain('class="value-story__static"');
  });
});

describe("C. avec JavaScript, rien n'a changé", () => {
  test("la scène animée et sa liste d'étapes sont toujours servies", () => {
    const horsNoscript = page().replace(/<noscript>[\s\S]*?<\/noscript>/g, "");
    expect(horsNoscript).toContain('class="value-story__stage-wrap"');
    expect(horsNoscript).toContain('class="value-story__steps"');
  });

  test("l'étape 1 est active et les autres non — l'état initial du minuteur", () => {
    const horsNoscript = page().replace(/<noscript>[\s\S]*?<\/noscript>/g, "");
    // LE 21/12 : cette expression exigeait `>` IMMÉDIATEMENT après `data-active`. Quand
    // `ACQ10-08` a ajouté `aria-current="step"` sur l'étape courante, elle a cessé de la
    // reconnaître et n'a plus compté que trois `<li>` sur quatre — un banc qui lit la FORME du
    // balisage au lieu de la propriété qu'il garde. La propriété, elle, n'a pas changé.
    const actifs = [...horsNoscript.matchAll(/<li\b[^>]*\bdata-active="(true|false)"/g)].map((m) => m[1]);
    expect(actifs.length).toBe(VALUE_STORY_FRAMES.length);
    expect(actifs.filter((a) => a === "true").length).toBe(1);
    expect(actifs[0]).toBe("true");
  });
});

describe("D. pourquoi le <noscript> est nécessaire : les étiquettes sont inertes", () => {
  test("aucune étiquette n'est cliquable — rien d'autre que le minuteur ne peut les activer", () => {
    const src = readFileSync(
      path.join(process.cwd(), "components", "product", "ValueStory.tsx"),
      "utf8",
    );
    // Même correction, même cause : l'ancre exigeait que `<ol>` ne porte QUE sa classe. `ACQ10-08`
    // lui a ajouté un nom accessible, et l'expression a rendu `null` — le message disait justement
    // « la liste d'étapes a changé de forme : revérifier ce raisonnement », et c'est ce que j'ai
    // fait : les étiquettes restent inertes, c'est la lecture qui était trop étroite.
    const ol = /<ol\b[^>]*className="value-story__steps"[^>]*>([\s\S]*?)<\/ol>/.exec(src);
    expect(ol, "la liste d'étapes a changé de forme : revérifier ce raisonnement").not.toBeNull();
    for (const interactif of ["<button", "<a ", "onClick", "onKeyDown", "role=\"button\"", "role=\"tab", "tabIndex"]) {
      expect(
        ol![1],
        `la liste d'étapes contient ${interactif} : si les étapes deviennent actionnables, la voie sans-JS doit être repensée, pas conservée telle quelle`,
      ).not.toContain(interactif);
    }
  });
});
