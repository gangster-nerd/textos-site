/**
 * `<html lang>` — LA LANGUE DU DOCUMENT, VÉRIFIÉE SUR CE QUI EST RENDU.
 *
 * ─── Le défaut remplacé ─────────────────────────────────────────────────────────────────────────
 * `tests/accueil-fr.test.ts` affirmait que la page d'accueil était « déclarée en français » avec :
 *
 *     expect(accueil).toContain('lang="fr"')          // `accueil` = le TEXTE de app/page.tsx
 *
 * C'était vrai, et ça ne protégeait rien. La chaîne existait bien dans le fichier — sur
 * `<main className="wide" lang="fr">` (app/page.tsx:88) — tandis que `app/layout.tsx:45` rendait
 * `<html lang="en">` pour la page entière. Le contrôle mesurait une chaîne dans un fichier source,
 * sur un AUTRE élément que celui qu'il semblait protéger. Un contrôle qui passe n'atteste que ce
 * qu'il regarde.
 *
 * ─── Ce que ce fichier regarde, donc ────────────────────────────────────────────────────────────
 *  A. LE DOCUMENT RENDU : on rend les vrais layouts racine et on LIT l'attribut `lang` de
 *     l'élément `<html>` obtenu. Aucune assertion sur un fichier source.
 *  B. L'ARTEFACT EXPORTÉ : on relit `out/**.html` — le HTML que le visiteur reçoit réellement.
 *     La locale attendue est DÉRIVÉE du groupe de routes qui porte la page (`lib/routes/page-file`),
 *     jamais d'une table écrite à la main qui pourrait rester juste pendant que le site dérive.
 *  C. UN GARDE-FOU DE SOURCE, nommé comme tel et secondaire : aucun littéral `lang="…"` sur un
 *     `<html>`. Il ne prouve rien tout seul — A et B sont la preuve — mais il attrape la
 *     RÉINTRODUCTION du défaut à l'endroit exact où il vivait.
 */
import { existsSync, globSync, readFileSync } from "node:fs";
import path from "node:path";

import * as cheerio from "cheerio";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, test } from "vitest";

import { SiteDocument } from "@/components/site/SiteDocument";
import { LAYOUT_STRINGS } from "@/lib/i18n/layout-strings";
import { CONTENT_LOCALES, type ContentLocale } from "@/lib/i18n/locales";
import { routeLocale } from "@/lib/routes/page-file";

import EnglishRootLayout from "@/app/(en)/layout";
import FrenchRootLayout from "@/app/(fr)/layout";
import NotFound from "@/app/not-found";

const ROOT = process.cwd();
const OUT = path.join(ROOT, "out");
const built = existsSync(OUT);

/** Rend un arbre React en document et renvoie le parseur sur le résultat. */
function renderDocument(element: React.ReactElement) {
  return cheerio.load(renderToStaticMarkup(element));
}

// ── A. Le document rendu ────────────────────────────────────────────────────────────────────────

// UNE GARANTIE QUI NE PEUT PAS ÊTRE MESURÉE ÉCHOUE — elle ne s'ignore pas.
//
// Ces tests portaient `test.skipIf(!built)`, au motif écrit que « la séquence de vérification lance
// vitest AVANT le build ». MESURÉ le 03/12/2026 : c'est faux de TOUTES les séquences du dépôt.
// `verify-a3r.ts` construit ligne 78 et lance vitest ligne 83 ; `verify-a2r.ts` construit ligne 23
// et lance vitest ligne 37 ; `verify-production.ts` ne lance pas vitest du tout. La raison invoquée
// n'existait pas. Elle est pré-existante dans tests/exported-html.test.ts:6, d'où je l'avais reprise
// en la citant — ce fichier-là porte le même énoncé et n'est pas de ce lot.
//
// L'autre raison possible — « un dépôt fraîchement cloné doit pouvoir lancer `pnpm test` » — ne
// tient pas ici : SIX fichiers `a2r-*` le font déjà échouer, par choix déclaré
// (tests/a2r-exact-render-parity.test.ts:7 : « If `out/` is missing, the test FAILS explicitly —
// never `describe.skipIf` »). S'ignorer ne gagnait donc rien, et coûtait la visibilité de dix-neuf
// garanties non mesurées : un résumé « 4 passed » se lit comme « les locales tiennent ».
function exigeExport(): void {
  if (!built) {
    throw new Error(
      "Cette garantie porte sur l'EXPORT STATIQUE et out/ est absent : elle n'a RIEN mesuré. " +
        "Lancez `pnpm verify:a3r`, qui construit avant de mesurer. Un test ignoré n'est pas une preuve.",
    );
  }
}

describe("A. <html lang> sur le document RENDU", () => {
  const roots: ReadonlyArray<{ name: string; locale: ContentLocale; element: React.ReactElement }> = [
    { name: "app/(fr)/layout.tsx", locale: "fr", element: <FrenchRootLayout><p /></FrenchRootLayout> },
    { name: "app/(en)/layout.tsx", locale: "en", element: <EnglishRootLayout><p /></EnglishRootLayout> },
    { name: "app/not-found.tsx", locale: "en", element: <NotFound /> },
  ];

  for (const root of roots) {
    test(`${root.name} rend <html lang="${root.locale}">`, () => {
      const $ = renderDocument(root.element);
      // Exactement UN élément <html> : deux racines imbriquées produiraient un document où le
      // `lang` lu par les lecteurs d'écran ne serait pas celui qu'on croit avoir posé.
      expect($("html")).toHaveLength(1);
      expect($("html").attr("lang")).toBe(root.locale);
    });

    test(`${root.name} ne déclare AUCUNE autre locale sur <html>`, () => {
      const $ = renderDocument(root.element);
      for (const other of CONTENT_LOCALES.filter((l) => l !== root.locale)) {
        expect($("html").attr("lang")).not.toBe(other);
      }
    });

    test(`${root.name} rend le lien d'évitement dans sa locale`, () => {
      const $ = renderDocument(root.element);
      const skip = $('a[href="#content"]');
      expect(skip, "le lien d'évitement doit exister").toHaveLength(1);
      expect(skip.text().trim()).toBe(LAYOUT_STRINGS[root.locale].skipToContent);
      // …et PAS le texte d'une autre locale : c'était l'état du site français, dont le premier
      // élément focusable annonçait « Skip to content ».
      for (const other of CONTENT_LOCALES.filter((l) => l !== root.locale)) {
        expect(skip.text().trim()).not.toBe(LAYOUT_STRINGS[other].skipToContent);
      }
    });

    test(`${root.name} rend l'aria-label de navigation dans sa locale`, () => {
      const $ = renderDocument(root.element);
      const labels = $("nav[aria-label]")
        .map((_, el) => $(el).attr("aria-label"))
        .get();
      expect(labels.length).toBeGreaterThan(0);
      const expected = [
        LAYOUT_STRINGS[root.locale].mainNavLabel,
        LAYOUT_STRINGS[root.locale].legalNavLabel,
      ];
      for (const label of labels) expect(expected).toContain(label);
    });
  }

  // LE garde-fou de dérivation : `SiteDocument` rend la locale qu'on lui DONNE, pour chacune.
  // Un retour à un littéral codé en dur fait échouer au moins une itération — c'est précisément
  // ce qu'un test de chaîne de source ne pouvait pas faire.
  for (const locale of CONTENT_LOCALES) {
    test(`SiteDocument rend la locale reçue (${locale}), sans valeur en dur`, () => {
      const $ = renderDocument(
        <SiteDocument locale={locale}>
          <p>contenu</p>
        </SiteDocument>,
      );
      expect($("html").attr("lang")).toBe(locale);
      expect($('a[href="#content"]').text().trim()).toBe(LAYOUT_STRINGS[locale].skipToContent);
    });
  }
});

// ── B. L'artefact exporté ───────────────────────────────────────────────────────────────────────

/** Segments d'URL d'un fichier exporté. `index.html` → `[]`. */
function segmentsOf(relative: string): string[] {
  return relative
    .replace(/\.html$/, "")
    .split("/")
    .filter((s) => s.length > 0 && s !== "index");
}

describe("B. <html lang> dans l'EXPORT STATIQUE (out/)", () => {
  const pages = built ? globSync("**/*.html", { cwd: OUT }).sort() : [];

  // `skipIf` parce que la séquence de vérification lance vitest AVANT le build. Un `skipped`
  // n'est pas une preuve : le reçu du lot doit montrer la passe POST-BUILD, où ces tests
  // s'exécutent réellement. (Même convention que `tests/exported-html.test.ts`.)
  test("l'export contient des pages", () => {
    exigeExport();
    expect(pages.length).toBeGreaterThan(0);
  });

  test(
    "chaque page exportée déclare la locale du groupe qui la porte",
    () => {
    exigeExport();
      const verdicts: string[] = [];
      for (const relative of pages) {
        const $ = cheerio.load(readFileSync(path.join(OUT, relative), "utf8"));
        const html = $("html");

        // Document d'ERREUR de Next (une route qui appelle `notFound()` à l'export, p. ex. les
        // hubs de sujet vides). On ne l'ignore pas en silence : on l'IDENTIFIE positivement et on
        // vérifie qu'il est bien non indexable. Une exclusion non asseyée serait exactement le
        // trou que ce fichier remplace.
        if (html.attr("id") === "__next_error__") {
          expect($('meta[name="robots"]').attr("content"), relative).toContain("noindex");
          verdicts.push(`${relative}: document d'erreur Next (noindex) — hors périmètre locale`);
          continue;
        }

        const declared = html.attr("lang");
        const expectedLocale =
          relative === "404.html" ? "en" : routeLocale(ROOT, segmentsOf(relative));

        expect(declared, `${relative} : <html> sans attribut lang`).toBeTruthy();
        expect(CONTENT_LOCALES as readonly string[], `${relative} : lang="${declared}" hors CONTENT_LOCALES`).toContain(
          declared,
        );
        expect(
          expectedLocale,
          `${relative} : aucun groupe de locale ne porte cette route`,
        ).not.toBeNull();
        expect(declared, `${relative} : lang déclaré ≠ groupe porteur`).toBe(expectedLocale);
        verdicts.push(`${relative}: lang="${declared}"`);
      }
      // Trace lisible dans le reçu : ce que le test a réellement regardé, page par page.
      console.log(verdicts.join("\n"));
    },
  );

  // Non-régression ciblée. Déplacer `not-found.tsx` dans un groupe de locale lui fait perdre son
  // statut de 404 GLOBAL : `out/404.html` retombe alors sur le 404 interne de Next, sans `lang`.
  // Mesuré, pas supposé.
  test("out/404.html porte le cadre du site et une locale", () => {
    exigeExport();
    const $ = cheerio.load(readFileSync(path.join(OUT, "404.html"), "utf8"));
    expect($("html").attr("lang")).toBe("en");
    expect($('a[href="#content"]')).toHaveLength(1);
    expect($("body").text()).toContain("Page not found");
  });

  // Le 404 global n'a AUCUN layout parent : rien ne lui transmet le gabarit de titre,
  // `og:description` ni `og:locale`. Il les reprend explicitement de `rootMetadata`.
  //
  // Régression mesurée en comparant l'export de production à celui de la branche, pas en relisant
  // le fichier : le suffixe « | TextOS » et `og:description` avaient disparu, parce que
  // `title.template` ne s'applique qu'aux segments ENFANTS d'un layout.
  // LA PARADE GÉNÉRALE, et c'est elle qui compte plus que les trois assertions ci-dessous.
  //
  // `app/not-found.tsx` n'a AUCUN layout parent : tout ce qu'un layout racine fournit, il ne l'a
  // pas. Cette propriété a déjà produit trois incidents — `<html lang>`, puis `og:locale`, puis le
  // gabarit de titre et `og:description` — chacun trouvé par la mesure, aucun par la relecture.
  //
  // Vérifier les trois valeurs connues n'attraperait pas la quatrième. On compare donc la SURFACE :
  // le 404 ne doit manquer aucune clé de métadonnée présente sur une page servie par un layout
  // racine. La prochaine propriété qu'un layout fournira sera signalée sans que personne y pense.
  test("out/404.html ne manque aucune métadonnée d'une page à layout racine", () => {
    exigeExport();
    const clesDe = (file: string) => {
      const $ = cheerio.load(readFileSync(file, "utf8"));
      return new Set(
        $("meta")
          .map((_, el) => $(el).attr("property") ?? $(el).attr("name"))
          .get()
          .filter((k): k is string => typeof k === "string" && k.length > 0),
      );
    };
    // `/en` est servie par `app/(en)/layout.tsx` : elle porte donc tout ce qu'une racine fournit.
    const reference = clesDe(path.join(OUT, "en.html"));
    const quatreCentQuatre = clesDe(path.join(OUT, "404.html"));
    expect(reference.size, "page de référence sans métadonnée").toBeGreaterThan(5);
    const manquantes = [...reference].filter((k) => !quatreCentQuatre.has(k)).sort();
    console.log(`référence /en : ${[...reference].sort().join(", ")}`);
    console.log(`404           : ${[...quatreCentQuatre].sort().join(", ")}`);
    expect(manquantes, "clés présentes sur une page à layout racine et absentes du 404").toEqual([]);
  });

  test("out/404.html garde les métadonnées que la racine lui donnait", () => {
    exigeExport();
    const $ = cheerio.load(readFileSync(path.join(OUT, "404.html"), "utf8"));
    expect($("title").text()).toBe("Page not found | TextOS");
    expect($('meta[property="og:description"]').attr("content")).toBe(
      "Measure authority presence in AI answer engines — reproducibly and defensibly.",
    );
    expect($('meta[property="og:locale"]').attr("content")).toBe("en_US");
  });

  // Les trois pages françaises mesurées sur l'export au SHA 6c3add64, où elles déclaraient toutes
  // `lang="en"`. Nommées une à une : c'est le défaut en vigueur sur la surface publique.
  test("les pages françaises déclarent fr (défaut d'origine)", () => {
    exigeExport();
    for (const file of ["index.html", "legal.html", path.join("legal", "cgv.html")]) {
      const $ = cheerio.load(readFileSync(path.join(OUT, file), "utf8"));
      expect($("html").attr("lang"), file).toBe("fr");
    }
  });
});

// ── C. Garde-fou de source, SECONDAIRE et nommé comme tel ───────────────────────────────────────

describe("C. garde-fou de source (secondaire) : aucun lang en dur sur <html>", () => {
  test("aucun fichier de app/ ou components/ ne code <html lang=\"…\"> en dur", () => {
    const files = [
      ...globSync("app/**/*.{ts,tsx}", { cwd: ROOT }),
      ...globSync("components/**/*.{ts,tsx}", { cwd: ROOT }),
    ].sort();
    expect(files.length).toBeGreaterThan(0);

    const offenders: string[] = [];
    for (const relative of files) {
      const source = readFileSync(path.join(ROOT, relative), "utf8");
      // On ne regarde que du JSX, pas les commentaires : les en-têtes de ce dépôt CITENT le
      // défaut (`<html lang="en">`) pour expliquer ce qui a été corrigé, et interdire la citation
      // reviendrait à effacer la trace du défaut.
      const withoutComments = source
        .replace(/\/\*[\s\S]*?\*\//g, "")
        .replace(/^\s*\/\/.*$/gm, "");
      if (/<html[^>]*\slang=["'][a-z]/i.test(withoutComments)) offenders.push(relative);
    }
    expect(offenders, `lang codé en dur sur <html> : ${offenders.join(", ")}`).toEqual([]);
  });
});
