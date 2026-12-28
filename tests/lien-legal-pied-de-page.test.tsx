/**
 * LE LIEN DU PIED DE PAGE VERS `/legal`, ET LA LANGUE DE SON LIBELLÉ.
 *
 * CE QUI MANQUAIT : `/legal` existait et n'était atteignable depuis AUCUNE page du site — mesuré
 * par `grep -rn 'href="/legal"'` qui ne rendait rien. Un index de documents légaux que seul celui
 * qui connaît l'URL peut ouvrir n'est pas publié, il est hébergé.
 *
 * CE QUE CE BANC ATTESTE, et pourquoi chaque groupe existe :
 *
 *  A. L'INSTRUMENT. `labelLang` avant ce qu'il mesure : les quatre paires, dont les deux
 *     diagonales. Si l'instrument rendait toujours `undefined`, les groupes B et C passeraient
 *     pour la mauvaise raison.
 *  B. LE DOCUMENT RENDU, pour CHAQUE locale. Le lien existe, son libellé est exact, et son
 *     marquage de langue DIFFÈRE d'un document à l'autre. C'est la différence qui prouve quelque
 *     chose : deux documents marqués pareil se contrediraient l'un l'autre sans rougir.
 *  C. L'EXPORT RÉEL. Mesuré sur le fichier HTML, pas sur le composant : un lien juste dans le
 *     composant et absent de l'export ne sert personne. Les paires (locale, URL) viennent de
 *     `LOCALISED_DOCUMENTS`, jamais écrites en dur ici.
 *  D. LE LIBELLÉ SUIT LA PAGE. L'attente n'est pas la chaîne « Documents légaux » recopiée : elle
 *     est LUE dans le `<h1>` de `app/(fr)/legal/page.tsx`. Le jour où la page se renomme, ce banc
 *     rougit — c'est précisément la règle de `layout-strings.ts` (« le libellé suit la page »)
 *     rendue mesurable. Un banc qui recopierait la chaîne attesterait sa cohérence avec lui-même.
 *
 * LE MODE DE CONSTRUCTION DE `out/` N'EST PAS UNE CONDITION DE CE BANC, et c'est voulu : le
 * groupe C lit les deux pages d'accueil, exportées par le build consommateur comme par le build
 * `CONTENT_PREVIEW_MODE`. Les suites `a2r-*` et `insights-html-invariants`, elles, exigent le
 * second (elles lisent `out/insights/*.html`) : lancer `vitest` seul derrière un build
 * consommateur les fait rougir sur des `ENOENT` qui ne disent rien du code — `scripts/verify-a3r.ts`
 * l'écrit en tête et construit avant de tester. Ce banc-ci n'ajoute pas cette dépendance.
 *
 * Les attributs sont lus par cheerio, jamais par `toContain` sur du texte d'attribut : React peut
 * écrire l'ordre et la casse qu'il veut, et une garde sensible à la casse a déjà failli me faire
 * déclarer absent un `hrefLang` qui était là.
 */
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

import * as cheerio from "cheerio";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, test } from "vitest";

import { SiteDocument } from "@/components/site/SiteDocument";
import { LOCALISED_DOCUMENTS } from "@/lib/i18n/alternates";
import { labelLang } from "@/lib/i18n/layout-strings";
import { CONTENT_LOCALES, type ContentLocale } from "@/lib/i18n/locales";
import { resolvePageFile } from "@/lib/routes/page-file";

const ROOT = process.cwd();
const OUT = path.join(ROOT, "out");

/** Le nom que la page `/legal` se donne elle-même, lu dans son `<h1>`. */
function nomQueLaPageSeDonne(): string {
  const file = resolvePageFile(ROOT, ["legal"]);
  if (file === null) throw new Error("route /legal introuvable dans tout groupe de locale");
  const src = readFileSync(file, "utf8");
  const h1 = /<h1>([^<]+)<\/h1>/.exec(src);
  if (h1 === null) throw new Error(`aucun <h1> littéral dans ${file} : l'attente ne peut plus être dérivée`);
  return h1[1].trim();
}

/**
 * Le nom que l'annexe des offres se donne, lu dans le DOCUMENT CONTRACTUEL et non dans la page.
 *
 * `app/(fr)/legal/offres-et-tarifs/page.tsx` ne porte aucun `<h1>` littéral : elle rend le Markdown
 * de `legal/offres-et-tarifs.md`, dont le premier titre devient le `<h1>` servi. La source de
 * vérité est donc le document, et c'est le bon domicile — c'est lui qui fait partie du contrat.
 */
function nomQueLAnnexeSeDonne(): string {
  const md = readFileSync(path.join(ROOT, "legal", "offres-et-tarifs.md"), "utf8");
  const titre = /^#\s+(.+)$/m.exec(md);
  if (titre === null) {
    throw new Error("legal/offres-et-tarifs.md : aucun titre de niveau 1, l'attente ne peut plus être dérivée");
  }
  return titre[1].trim();
}

/**
 * LES ENTRÉES LÉGALES DU PIED DE PAGE, chacune avec le domicile de son nom.
 *
 * LA RELATION EST « CONTENU DANS », pas l'égalité, et c'est une concession assumée : l'annexe
 * s'intitule « TextOS — Annexe "Offres et tarifs" », et un libellé de pied de page n'a pas à
 * répéter le nom de la marque ni le mot « Annexe ». Exiger l'égalité imposerait au libellé la forme
 * du titre du document ; exiger l'inclusion laisse le libellé court tout en interdisant qu'il
 * désigne autre chose que sa page. Le jour où l'annexe se renomme sans garder « Offres et tarifs »,
 * ce banc rougit.
 */
const ENTREES_LEGALES = [
  { href: "/legal/offres-et-tarifs", libelle: "Offres et tarifs", libelleAnglais: "Contractual plan details (in French)", nomDeLaPage: nomQueLAnnexeSeDonne },
  { href: "/legal", libelle: "Documents légaux", libelleAnglais: "Legal documents (in French)", nomDeLaPage: nomQueLaPageSeDonne },
] as const;

/** Pied de page du document rendu pour cette locale, chargé pour interrogation d'attributs. */
function piedDePageRendu(locale: ContentLocale) {
  const markup = renderToStaticMarkup(
    <SiteDocument locale={locale}>
      <p />
    </SiteDocument>,
  );
  return cheerio.load(markup)(".site-footer");
}

// ── A. L'instrument ─────────────────────────────────────────────────────────────────────────────

describe("A. labelLang — avant ce qu'il mesure", () => {
  test("une langue identique à celle du document ne se déclare pas", () => {
    expect(labelLang("fr", "fr")).toBeUndefined();
    expect(labelLang("en", "en")).toBeUndefined();
  });

  test("les DEUX diagonales se déclarent, chacune dans sa langue", () => {
    expect(labelLang("en", "fr")).toBe("en");
    expect(labelLang("fr", "en")).toBe("fr");
  });

  test("elle ne connaît pas de langue étrangère privilégiée", () => {
    // La version à un paramètre rendait toujours `"en" | undefined` : ce test-ci aurait été
    // impossible à écrire, et c'est la raison de la généralisation.
    const rendus = new Set(
      CONTENT_LOCALES.flatMap((label) => CONTENT_LOCALES.map((doc) => labelLang(label, doc))),
    );
    expect(rendus).toEqual(new Set([undefined, "en", "fr"]));
  });
});

// ── B. Le document rendu ────────────────────────────────────────────────────────────────────────

describe("B. le lien vers /legal dans le document rendu", () => {
  const attendu = nomQueLaPageSeDonne();

  test.each([...CONTENT_LOCALES])("document %s : le lien existe et porte le nom de la page", (locale) => {
    const lien = piedDePageRendu(locale).find('a[href="/legal"]');
    expect(lien.length, `document ${locale} : aucun lien vers /legal`).toBe(1);
    // En anglais, le libellé est traduit ET dit la langue de la page.
    expect(lien.text().trim()).toBe(locale === "fr" ? attendu : "Legal documents (in French)");
  });

  test("le marquage de langue du libellé DIFFÈRE selon le document", () => {
    const marquages = new Map(
      CONTENT_LOCALES.map((locale) => [
        locale,
        piedDePageRendu(locale).find('a[href="/legal"]').attr("hreflang"),
      ]),
    );
    // Dans le document français, le libellé est dans la langue du document : rien à déclarer.
    expect(marquages.get("fr")).toBeUndefined();
    // Dans le document anglais, la page de destination est française : le lien la déclare.
    expect(marquages.get("en")).toBe("fr");
    // Et il est bien DISTINCT du marquage des libellés anglais du même pied de page.
    const anglais = piedDePageRendu("en").find('a[href="/privacy"]').attr("hreflang");
    expect(anglais).toBeUndefined();
    const anglaisDansFr = piedDePageRendu("fr").find('a[href="/privacy"]').attr("hreflang");
    expect(anglaisDansFr).toBe("en");
  });

  test("le libellé anglais dit toujours que la page est en français", () => {
    const en = piedDePageRendu("en").find('a[href="/legal"]').text();
    expect(en, "un libellé anglais seul promettrait une page anglaise").toMatch(/^Legal documents \(in French\)$/u);
  });
});

// ── C. L'export réel ────────────────────────────────────────────────────────────────────────────

describe("C. le lien dans l'export", () => {
  const homepage = LOCALISED_DOCUMENTS.find((d) => d.id === "homepage");
  if (homepage === undefined) throw new Error("LOCALISED_DOCUMENTS ne déclare plus `homepage`");

  const paires = CONTENT_LOCALES.flatMap((locale) => {
    const url = homepage.urls[locale];
    return url === undefined ? [] : [{ locale, url }];
  });

  test("le banc a bien deux locales à comparer", () => {
    expect(paires.length).toBe(2);
  });

  test.each(paires.map((p) => [p.locale, p.url] as const))(
    "export %s (%s) : le lien vers /legal est présent, marqué selon le document",
    (locale, url) => {
      const clean = url.replace(/^\//, "");
      const file = path.join(OUT, clean === "" ? "index.html" : `${clean}.html`);
      expect(existsSync(file), `export absent : ${file} — lancer \`pnpm build\``).toBe(true);
      const lien = cheerio.load(readFileSync(file, "utf8"))('.site-footer a[href="/legal"]');
      expect(lien.length, `${url} : aucun lien vers /legal dans le pied de page exporté`).toBe(1);
      expect(lien.attr("hreflang")).toBe(labelLang("fr", locale));
    },
  );
});

// ── D. La route derrière le lien ────────────────────────────────────────────────────────────────

describe("D. la destination existe et se nomme comme le libellé", () => {
  test("/legal est une route réelle, et c'est une page FRANÇAISE", () => {
    const file = resolvePageFile(ROOT, ["legal"]);
    expect(file).not.toBeNull();
    // Le groupe de routes porte la locale du document : `/legal` vit sous `app/(fr)/`, donc son
    // libellé est français. Si la page déménageait sous `(en)`, ce test rougirait AVANT que le
    // libellé ne devienne un mensonge.
    expect(file).toContain(`${path.sep}(fr)${path.sep}`);
  });

  test("le nom dérivé n'est pas vide — sans quoi le groupe B ne mesurerait rien", () => {
    const nom = nomQueLaPageSeDonne();
    expect(nom.length).toBeGreaterThan(3);
    // Témoin d'anti-vacuité : la dérivation lit bien le `<h1>` et non une chaîne par défaut.
    expect(nom).not.toBe("");
    expect(nom.toLowerCase()).not.toContain("todo");
  });
});

// ── E. L'ENTRÉE D'OFFRE ─────────────────────────────────────────────────────────────────────────
//
// La recette CPO du 12/12/2026 a reçu l'accès aux offres puis relevé l'écart : « le libellé
// "Documents légaux" n'annonce pas les tarifs ». Le lien marchait, le mot ne disait pas ce qu'il y
// avait derrière. La preuve attendue : « une lecture des tarifs clairement accessible SOUS UN
// LIBELLÉ D'OFFRE ».

describe("E. les deux entrées légales nomment chacune SA page", () => {
  test("chaque libellé est contenu dans le nom que sa page se donne", () => {
    for (const entree of ENTREES_LEGALES) {
      const nom = entree.nomDeLaPage();
      expect(nom.length, `${entree.href} : nom dérivé vide`).toBeGreaterThan(3);
      expect(
        nom,
        `le libellé « ${entree.libelle} » n'est pas dans le nom de ${entree.href} (« ${nom} »)`,
      ).toContain(entree.libelle);
    }
  });

  test.each([...CONTENT_LOCALES])("document %s : les deux entrées sont présentes, une seule fois", (locale) => {
    const pied = piedDePageRendu(locale);
    for (const entree of ENTREES_LEGALES) {
      const lien = pied.find(`a[href="${entree.href}"]`);
      expect(lien.length, `document ${locale} : ${entree.href}`).toBe(1);
      expect(lien.text().trim()).toBe(locale === "fr" ? entree.libelle : entree.libelleAnglais);
    }
  });

  test("les deux déclarent `hreflang=\"fr\"` dans le document anglais, et nues dans le français", () => {
    for (const entree of ENTREES_LEGALES) {
      expect(piedDePageRendu("en").find(`a[href="${entree.href}"]`).attr("hreflang")).toBe("fr");
      expect(piedDePageRendu("fr").find(`a[href="${entree.href}"]`).attr("hreflang")).toBeUndefined();
    }
  });

  test("l'entrée d'offre PRÉCÈDE l'index — c'est elle que cherche un prospect venu pour un prix", () => {
    const hrefs = piedDePageRendu("fr")
      .find("a")
      .toArray()
      .map((a) => (a as unknown as { attribs: Record<string, string> }).attribs.href);
    const offre = hrefs.indexOf("/legal/offres-et-tarifs");
    const index = hrefs.indexOf("/legal");
    expect(offre, "entrée d'offre absente").toBeGreaterThanOrEqual(0);
    expect(index, "index légal absent").toBeGreaterThanOrEqual(0);
    expect(offre).toBeLessThan(index);
  });

  test("et dans l'export, les deux entrées sont servies", () => {
    for (const page of ["index.html", "en.html"]) {
      const html = readFileSync(path.join(OUT, page), "utf8");
      for (const entree of ENTREES_LEGALES) {
        expect(html, `${page} ne sert pas ${entree.href}`).toContain(`href="${entree.href}"`);
      }
    }
  });

  test("le libellé anglais ne promet jamais une page anglaise", () => {
    const texte = piedDePageRendu("en").find('a[href="/legal/offres-et-tarifs"]').text();
    expect(texte).toContain("(in French)");
    for (const traduction of ["Pricing", "Plans and pricing", "Offers and pricing"]) {
      expect(texte, `libellé traduit : ${traduction} promettrait une page anglaise`).not.toContain(traduction);
    }
  });
});
