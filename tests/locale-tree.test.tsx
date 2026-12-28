/**
 * L'ARBORESCENCE DE LOCALES ET LE SÉLECTEUR — vérifiés sur le rendu et sur l'export réel (lot L2).
 *
 * Trois choses sont attestées ici, et la troisième est celle qui manquait au lot D1 :
 *
 *  A. LA TABLE ne se contredit pas, et chaque URL qu'elle déclare EXISTE dans l'export.
 *  B. LE SÉLECTEUR est rendu là où il y a un choix, absent là où il n'y en a pas, et ses liens
 *     mènent à des pages réelles.
 *  C. LA LANGUE DÉCLARÉE EST CELLE DU TEXTE. D1 vérifiait que `<html lang>` vaut la locale du
 *     GROUPE DE ROUTES — vrai, et presque tautologique : le groupe choisit le layout, le layout
 *     écrit le `lang`. Une page anglaise rangée par erreur sous `app/(fr)/` aurait déclaré `fr` et
 *     les 19 tests de D1 seraient restés verts. Ici la langue attendue vient du TEXTE EXPORTÉ.
 *
 * Les fixtures de C sont du texte réellement exporté, jamais une phrase composée depuis les listes
 * de mots qu'elle teste — c'est la leçon de
 * `textos-v0:docs/missions/CONSTAT-DETECTION-LANGUE-ESPAGNOL-20261202.md` (tronc `b450886`) :
 * « Un banc dont les fixtures sont tirées de l'objet testé prouve la cohérence de cet objet avec
 * lui-même, jamais sa justesse. »
 */
import { existsSync, globSync, readFileSync } from "node:fs";
import path from "node:path";

import * as cheerio from "cheerio";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, test } from "vitest";

import { LocaleSwitcher } from "@/components/site/LocaleSwitcher";
import {
  alternateLanguagesFor,
  alternatesFor,
  declaredLocaleOf,
  localeTreeViolations,
  LOCALISED_DOCUMENTS,
} from "@/lib/i18n/alternates";
import { detectContentLanguage } from "@/lib/i18n/detect-content-language";
import { LAYOUT_STRINGS } from "@/lib/i18n/layout-strings";
import { CONTENT_LOCALES, type ContentLocale } from "@/lib/i18n/locales";
import { rootMetadata } from "@/lib/config/root-metadata";
import { siteConfig } from "@/lib/config/site";

const ROOT = process.cwd();
const OUT = path.join(ROOT, "out");
const built = existsSync(OUT);

/** Fichier exporté d'une URL. `/` → `out/index.html`, `/en` → `out/en.html`. */
function exportedFile(url: string): string {
  const clean = url.replace(/^\//, "");
  return path.join(OUT, clean === "" ? "index.html" : `${clean}.html`);
}

function load(file: string) {
  return cheerio.load(readFileSync(file, "utf8"));
}

/** Toutes les paires (locale, URL) déclarées. */
const declared = LOCALISED_DOCUMENTS.flatMap((doc) =>
  CONTENT_LOCALES.flatMap((locale) => {
    const url = doc.urls[locale];
    return url === undefined ? [] : [{ id: doc.id, locale, url }];
  }),
);

// ── A. La table ─────────────────────────────────────────────────────────────────────────────────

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

describe("A. la table des locales ne se contredit pas", () => {
  test("aucun défaut structurel", () => {
    expect(localeTreeViolations()).toEqual([]);
  });

  test("elle déclare au moins un document, et chaque document au moins deux langues", () => {
    expect(declared.length).toBeGreaterThan(0);
    for (const doc of LOCALISED_DOCUMENTS) {
      const langues = CONTENT_LOCALES.filter((l) => doc.urls[l] !== undefined);
      expect(langues.length, doc.id).toBeGreaterThanOrEqual(2);
    }
  });

  test("les deux sens concordent : A alterne vers B ⇒ B alterne vers A", () => {
    for (const { locale, url } of declared) {
      for (const alternate of alternatesFor(url)) {
        const retour = alternatesFor(alternate.url);
        expect(
          retour.some((r) => r.locale === locale && r.url === url),
          `${url} → ${alternate.url} sans retour`,
        ).toBe(true);
      }
    }
  });

  test("chaque URL déclarée EXISTE dans l'export", () => {
    exigeExport();
    for (const { id, locale, url } of declared) {
      const file = exportedFile(url);
      expect(existsSync(file), `${id}/${locale} → ${url} : ${file} absent`).toBe(true);
    }
  });

  test("la locale déclarée vaut le <html lang> de la page exportée", () => {
    exigeExport();
    for (const { locale, url } of declared) {
      expect(load(exportedFile(url))("html").attr("lang"), url).toBe(locale);
    }
  });
});

// ── B. Le sélecteur ─────────────────────────────────────────────────────────────────────────────

describe("B. le sélecteur de langue", () => {
  test("rend null quand la page n'a aucune contrepartie", () => {
    // `/privacy` n'est pas dans la table : 26 des 28 pages exportées sont dans ce cas.
    expect(alternatesFor("/privacy")).toEqual([]);
    expect(renderToStaticMarkup(<LocaleSwitcher locale="en" currentUrl="/privacy" />)).toBe("");
  });

  for (const { locale, url } of declared) {
    test(`${url} : rend la langue courante et un lien par alternative`, () => {
      const $ = cheerio.load(
        renderToStaticMarkup(<LocaleSwitcher locale={locale} currentUrl={url} />),
      );
      expect($(".locale-switcher__current").text().trim()).toBe(LAYOUT_STRINGS[locale].endonym);
      // « Vous êtes ici », pour qui n'a pas l'œil : l'entrée courante n'est pas un lien (visible)
      // ET porte `aria-current` (audible). Les deux, parce qu'ils ne s'adressent pas au même
      // visiteur.
      expect($(".locale-switcher__current").attr("aria-current")).toBe("true");
      expect($(".locale-switcher__current").is("a")).toBe(false);
      expect($(".locale-switcher a").length).toBe(alternatesFor(url).length);

      const liens = $(".locale-switcher__link");
      const attendues = alternatesFor(url);
      expect(liens).toHaveLength(attendues.length);
      for (const alternate of attendues) {
        const lien = $(`a[href="${alternate.url}"]`);
        expect(lien, `${url} → ${alternate.url}`).toHaveLength(1);
        // ENDONYME : « Français », jamais « French ». Un visiteur cherche le nom de sa langue dans
        // sa langue — c'est le seul libellé qu'il reconnaît à coup sûr.
        expect(lien.text().trim()).toBe(LAYOUT_STRINGS[alternate.locale].endonym);
        expect(lien.attr("hreflang")).toBe(alternate.locale);
        expect(lien.attr("lang")).toBe(alternate.locale);
      }
    });
  }

  test("il est présent dans l'export de CHAQUE page déclarée", () => {
    exigeExport();
    // Le sélecteur est monté par la page, pas par le layout : sous `output: "export"` un layout ne
    // connaît pas son URL sans JavaScript client, et le sélecteur doit exister dans le HTML
    // statique. Ce test rend ce câblage impossible à oublier.
    for (const { url } of declared) {
      const $ = load(exportedFile(url));
      expect($("nav.locale-switcher"), url).toHaveLength(1);
      for (const alternate of alternatesFor(url)) {
        expect($(`nav.locale-switcher a[href="${alternate.url}"]`), `${url} → ${alternate.url}`)
          .toHaveLength(1);
      }
    }
  });

  test("absent des pages hors table, et aucun lien mort", () => {
    exigeExport();
    const declaredUrls = new Set(declared.map((d) => d.url));
    for (const file of ["out/request-measurement.html", "out/privacy.html", "out/legal.html"]) {
      const $ = load(path.join(ROOT, file));
      expect($("nav.locale-switcher"), file).toHaveLength(0);
    }
    // Tout lien de sélecteur, où qu'il soit, pointe vers une URL déclarée ET exportée.
    for (const { url } of declared) {
      const $ = load(exportedFile(url));
      $("nav.locale-switcher a").each((_, el) => {
        const href = $(el).attr("href") ?? "";
        expect(declaredUrls.has(href), `lien ${href} hors table`).toBe(true);
        expect(existsSync(exportedFile(href)), `lien ${href} sans page exportée`).toBe(true);
      });
    }
  });
});

// ── C. La langue DÉCLARÉE est celle du TEXTE ────────────────────────────────────────────────────

describe("C. la langue déclarée est celle du texte rendu", () => {
  /** Le texte visible du `<main>` d'une page exportée — ce que le visiteur lit réellement. */
  function mainText(file: string): string {
    const $ = load(file);
    $("script, style").remove();
    return $("main").text().replace(/\s+/g, " ").trim();
  }

  test("le détecteur tranche sur du texte réellement exporté", () => {
    exigeExport();
    // Fixtures = l'export. Jamais une phrase écrite depuis les listes de mots testées : un banc
    // dont les fixtures viennent de l'objet testé ne prouve que sa cohérence avec lui-même.
    const francais = mainText(path.join(OUT, "legal", "cgv.html"));
    const anglais = mainText(path.join(OUT, "methodology", "authority-presence.html"));
    expect(francais.length, "CGV : texte vide").toBeGreaterThan(500);
    expect(anglais.length, "méthodologie : texte vide").toBeGreaterThan(500);

    const vf = detectContentLanguage(francais);
    const va = detectContentLanguage(anglais);
    console.log(`CGU/CGV            → ${vf.locale} ${JSON.stringify(vf.markers)}`);
    console.log(`methodology pilier → ${va.locale} ${JSON.stringify(va.markers)}`);
    expect(vf.locale).toBe("fr");
    expect(va.locale).toBe("en");
  });

  test(
    "chaque page déclarée dans la table est RÉELLEMENT dans la langue qu'elle déclare",
    () => {
    exigeExport();
      for (const { locale, url } of declared) {
        const text = mainText(exportedFile(url));
        const verdict = detectContentLanguage(text);
        console.log(`${url} déclare ${locale} → détecté ${verdict.locale} ${JSON.stringify(verdict.markers)}`);
        // Un verdict `null` est une ABSENCE de verdict, jamais un accord : on exige qu'il tranche,
        // sinon ce contrôle exempterait en silence exactement ce qu'il doit vérifier.
        expect(verdict.locale, `${url} : le texte ne tranche pas`).not.toBeNull();
        expect(verdict.locale, `${url} déclare ${locale}`).toBe(locale);
      }
    },
  );

  test(
    "les trois pages françaises du site sortent fr, les pages anglaises sortent en",
    () => {
    exigeExport();
      const attendu: ReadonlyArray<[string, ContentLocale]> = [
        ["index.html", "fr"],
        ["legal.html", "fr"],
        [path.join("legal", "cgv.html"), "fr"],
        ["en.html", "en"],
        ["faq.html", "en"],
        [path.join("methodology", "direct-indirect-total.html"), "en"],
        [path.join("faq", "does-textos-automatically-verify-claims.html"), "en"],
      ];
      const trace: string[] = [];
      for (const [file, locale] of attendu) {
        const full = path.join(OUT, file);
        const text = mainText(full);
        const verdict = detectContentLanguage(text);
        trace.push(`${file}: attendu ${locale}, détecté ${verdict.locale} ${JSON.stringify(verdict.markers)}`);
        expect(verdict.locale, `${file} (${text.length} car.)`).toBe(locale);
        expect(load(full)("html").attr("lang"), file).toBe(locale);
      }
      console.log(trace.join("\n"));
    },
  );
});

// ── D. Les métadonnées dérivent de la table, elles ne la recopient pas ──────────────────────────

describe("D. hreflang dérivé de la table", () => {
  test("alternateLanguagesFor rend toutes les langues du document, la courante comprise", () => {
    for (const { url } of declared) {
      const languages = alternateLanguagesFor(url);
      expect(languages, url).toBeDefined();
      expect(Object.keys(languages as Record<string, string>).sort()).toEqual(
        [...CONTENT_LOCALES].filter((l) => declaredLocaleOf(url) === l || alternatesFor(url).some((a) => a.locale === l)).sort(),
      );
    }
  });

  test("une page hors table ne déclare aucune alternative", () => {
    expect(alternateLanguagesFor("/privacy")).toBeUndefined();
    expect(declaredLocaleOf("/privacy")).toBeNull();
  });

  // L'ÉMISSION DÉPEND DU MODE DE L'EXPORT, et le mode se VÉRIFIE au lieu de se déduire.
  //
  // Ce contrôle disait auparavant : `expect(emis.length === 0 || emis.length === attendu)`. Une
  // disjonction dont le premier terme est « zéro » passe dans les DEUX cas — elle restait verte
  // qu'un export indexable émette ses annotations ou qu'il les ait toutes perdues. Un contrôle qui
  // accepte l'absence n'est pas plus permissif qu'un autre : il ne contrôle rien.
  //
  // `siteConfig.allowIndexing` est LU, pas supposé. L'ancienne version expliquait l'absence par le
  // verrou sans jamais l'éprouver : conclure la cause de son propre silence est la même faute que
  // conclure sans ouvrir.
  test("l'émission des hreflang correspond au MODE de l'export", () => {
    exigeExport();
    const attendu = Object.keys(alternateLanguagesFor("/") ?? {}).length;
    const emisSur = (url: string) => load(exportedFile(url))('link[rel="alternate"][hreflang]').length;
    console.log(
      `allowIndexing=${siteConfig.allowIndexing} · hreflang émis : / → ${emisSur("/")} · /en → ${emisSur("/en")} · attendu si indexable : ${attendu}`,
    );
    expect(attendu, "la table ne déclare aucune alternative pour /").toBeGreaterThan(1);

    if (siteConfig.allowIndexing) {
      // Export destiné à être INDEXÉ : les annotations sont OBLIGATOIRES sur les deux accueils.
      // Leur disparition doit faire échouer, et c'est le seul cas où ce test mord aujourd'hui.
      for (const { url } of declared) {
        expect(emisSur(url), `${url} : export indexable SANS hreflang`).toBe(attendu);
      }
    } else {
      // Export volontairement NON indexable : l'absence est attendue — et on vérifie que le
      // verrou fait bien ce qu'on lui attribue, au lieu de le supposer depuis l'absence.
      for (const { url } of declared) {
        expect(emisSur(url), `${url} : hreflang émis alors que l'indexation est verrouillée`).toBe(0);
      }
      expect(load(exportedFile("/"))('meta[name="robots"]').attr("content")).toContain("noindex");
    }
  });
});

// ── E. Les métadonnées Open Graph suivent la locale du document ─────────────────────────────────

describe("E. og:locale et og:title suivent la langue de la page", () => {
  function meta(file: string, property: string): string | undefined {
    return load(file)(`meta[property="${property}"]`).attr("content");
  }

  test("chaque page déclarée porte l'og:locale de sa langue", () => {
    exigeExport();
    const attendu: Readonly<Record<ContentLocale, string>> = { fr: "fr_FR", en: "en_US" };
    for (const { locale, url } of declared) {
      expect(meta(exportedFile(url), "og:locale"), url).toBe(attendu[locale]);
    }
  });

  test(
    "les pages FRANÇAISES n'héritent plus d'un og:title anglais",
    () => {
    exigeExport();
      // Défaut mesuré : `rootMetadata` posait `og:title` et `og:description` EN DUR, en anglais,
      // pour toutes les locales, et ils écrasaient ceux des pages. `/legal` et `/legal/cgv` —
      // deux pages françaises — émettaient « TextOS — Authority Intelligence System ».
      const ANGLAIS_RACINE = "TextOS — Authority Intelligence System";
      for (const file of ["index.html", "legal.html", path.join("legal", "cgv.html")]) {
        const full = path.join(OUT, file);
        expect(meta(full, "og:locale"), file).toBe("fr_FR");
        expect(meta(full, "og:title"), file).not.toBe(ANGLAIS_RACINE);
        // Et l'og:title vaut le titre de la page : dérivé, jamais recopié.
        const titre = load(full)("title").text();
        expect(titre.length).toBeGreaterThan(0);
        expect(meta(full, "og:title"), file).toBe(titre);
      }
    },
  );

  test(
    "la copie publique ANGLAISE est inchangée — aucune accroche n'a été réécrite",
    () => {
    exigeExport();
      // Le remède au défaut ci-dessus n'était pas de traduire l'accroche (décision éditoriale)
      // mais de ne pas en imposer une aux pages françaises. Côté anglais, les deux chaînes du
      // SHA 6c3add64 sont conservées au caractère près — ce test les épingle.
      for (const file of ["en.html", "faq.html"]) {
        const full = path.join(OUT, file);
        expect(meta(full, "og:locale"), file).toBe("en_US");
        expect(meta(full, "og:title"), file).toBe("TextOS — Authority Intelligence System");
        expect(meta(full, "og:description"), file).toBe(
          "Measure authority presence in AI answer engines — reproducibly and defensibly.",
        );
      }
    },
  );
});

// ── F. TOUTES les pages exportées, pas seulement celles de la table ─────────────────────────────

describe("F. og:locale sur CHAQUE page exportée", () => {
  const OG_DE: Readonly<Record<ContentLocale, string>> = { fr: "fr_FR", en: "en_US" };

  test(
    "aucune page exportée ne perd son og:locale, et il s'accorde à <html lang>",
    () => {
    exigeExport();
      // POURQUOI SUR TOUTES, et pas sur les deux pages de la table : **Next.js ne fusionne pas
      // `openGraph` en profondeur.** Une page qui compose le sien REMPLACE entièrement celui de
      // son layout racine, et perd `locale` sans que rien ne le signale. Mesuré : quatre pages
      // sortaient sans `og:locale` — les trois `reference-preview/*`, qui composent le leur, et
      // `404.html`, qui vit hors de tout groupe. Un contrôle limité à la table ne les voyait pas.
      const trace: string[] = [];
      const manquantes: string[] = [];
      const incoherentes: string[] = [];
      for (const relative of globSync("**/*.html", { cwd: OUT }).sort()) {
        const $ = load(path.join(OUT, relative));
        if ($("html").attr("id") === "__next_error__") continue;
        const lang = $("html").attr("lang");
        const og = $('meta[property="og:locale"]').attr("content");
        trace.push(`${relative}: lang=${lang} og:locale=${og ?? "(ABSENT)"}`);
        if (og === undefined) {
          manquantes.push(relative);
          continue;
        }
        const attendu = CONTENT_LOCALES.find((l) => l === lang);
        if (attendu === undefined || og !== OG_DE[attendu]) {
          incoherentes.push(`${relative} (lang=${lang}, og:locale=${og})`);
        }
      }
      console.log(trace.join("\n"));
      expect(trace.length, "aucune page non-erreur dans l'export").toBeGreaterThan(10);
      expect(manquantes, "pages sans og:locale").toEqual([]);
      expect(incoherentes, "og:locale en désaccord avec <html lang>").toEqual([]);
    },
  );
});

// ── G. hreflang : ce qui sera émis le jour de la publication ───────────────────────────────────

describe("G. hreflang — les deux exigences qui font IGNORER les annotations", () => {
  // Source lue, pas citée de mémoire : documentation Google « Localized versions of your page ».
  //   réciprocité  « Each language version must list itself as well as all other language
  //                  versions », et « If two pages don't both point to each other, the tags
  //                  will be ignored. »
  //   URL absolues « Alternate URLs must be fully-qualified, including the transport method »
  //
  // Ces deux-là ne dégradent pas : elles ANNULENT. Une annotation non réciproque, ou relative,
  // ne vaut pas moins qu'une bonne — elle ne vaut rien, en silence.

  test("metadataBase est posée et absolue : c'est ELLE qui rend les hreflang qualifiés", () => {
    // Next.js résout `alternates.languages` contre `metadataBase`. Sans elle, les href sortiraient
    // relatifs et Google ignorerait les annotations. Mesuré sur un export construit avec
    // l'indexation activée : href=https://…/ et https://…/en, absolues.
    for (const locale of CONTENT_LOCALES) {
      const base = rootMetadata(locale).metadataBase;
      expect(base, `metadataBase absente pour ${locale}`).toBeInstanceOf(URL);
      expect((base as URL).protocol, locale).toMatch(/^https?:$/);
    }
  });

  test("la table est réciproque et chaque version se liste elle-même", () => {
    // L'exigence de Google porte sur ce qui est ÉMIS ; la table en est la source unique, donc
    // c'est ici que l'invariant se tient. L'émission elle-même est vérifiée ci-dessous dès
    // qu'elle a lieu.
    for (const { locale, url } of declared) {
      const langues = alternateLanguagesFor(url);
      expect(langues, url).toBeDefined();
      const table = langues as Record<string, string>;
      expect(table[locale], `${url} ne se liste pas elle-même`).toBe(url);
      for (const alternate of alternatesFor(url)) {
        expect(table[alternate.locale], `${url} n'annonce pas ${alternate.locale}`).toBe(alternate.url);
        const retour = alternateLanguagesFor(alternate.url) as Record<string, string>;
        expect(retour?.[locale], `${alternate.url} ne renvoie pas vers ${url}`).toBe(url);
      }
    }
  });

  // CONDITION REPORTÉE, et c'est un SKIP déclaré, pas une preuve : `siteConfig.allowIndexing` est
  // faux hors build approuvé, donc l'export courant n'émet AUCUN `<link rel="alternate">`.
  // Ce test dort aujourd'hui et se réveille le jour de la publication — c'est précisément le jour
  // où il faut qu'il soit déjà écrit.
  //
  // Mesuré à la main sur un export construit avec l'indexation activée :
  //   /    hreflang=fr https://…/     hreflang=en https://…/en    absolues, réciproques
  //   /en  hreflang=fr https://…/     hreflang=en https://…/en    absolues, réciproques
  test("tout hreflang ÉMIS est absolu, réciproque, et se liste lui-même", () => {
    exigeExport();
    const parPage = new Map<string, Array<{ hl: string; href: string }>>();
    for (const relative of globSync("**/*.html", { cwd: OUT }).sort()) {
      const $ = load(path.join(OUT, relative));
      if ($("html").attr("id") === "__next_error__") continue;
      // `.map().get()` APLATIT en cheerio — `toArray()` garde les paires. Mon premier relevé
      // destructurait des CARACTÈRES et annonçait une rupture totale qui n'existait pas.
      const liens = $('link[rel="alternate"][hreflang]')
        .toArray()
        .map((el) => ({ hl: $(el).attr("hreflang") ?? "", href: $(el).attr("href") ?? "" }));
      if (liens.length > 0) {
        parPage.set("/" + relative.replace(/\.html$/, "").replace(/^index$/, ""), liens);
      }
    }
    // Le mode est LU, pas déduit de l'absence. Cette branche retournait auparavant SANS AUCUNE
    // ASSERTION en écrivant que le verrou était actif — elle expliquait son propre silence par une
    // hypothèse qu'elle n'éprouvait pas, et serait restée verte si un export indexable avait perdu
    // toutes ses annotations.
    if (parPage.size === 0) {
      expect(
        siteConfig.allowIndexing,
        "aucun hreflang émis alors que l'export est indexable : les annotations ont disparu",
      ).toBe(false);
      console.log("aucun hreflang émis, et le verrou d'indexation est VÉRIFIÉ faux");
      return;
    }
    expect(siteConfig.allowIndexing, "hreflang émis sur un export non indexable").toBe(true);
    const chemin = (href: string) => {
      const p = href.replace(/^https?:\/\/[^/]+/, "");
      return p === "" || p === "/" ? "/" : p.replace(/\/$/, "");
    };
    for (const [page, liens] of parPage) {
      for (const { href } of liens) {
        expect(href.startsWith("http"), `${page} : href relatif « ${href} » — Google l'ignorerait`).toBe(true);
      }
      const cibles = liens.map((l) => chemin(l.href));
      expect(cibles, `${page} ne se liste pas elle-même`).toContain(page);
      for (const cible of cibles) {
        if (cible === page) continue;
        const retour = parPage.get(cible);
        expect(retour, `${cible} n'émet aucun hreflang alors que ${page} le cite`).toBeDefined();
        expect(
          (retour ?? []).map((l) => chemin(l.href)),
          `${cible} ne renvoie pas vers ${page} — les annotations des DEUX pages sont ignorées`,
        ).toContain(page);
      }
    }
  });
});

// ── E. La langue du texte, sur TOUTES les pages exportées ──────────────────────────────────────

/**
 * Pourquoi cette section s'ajoute aux listes littérales de la section C plutôt que de les remplacer.
 *
 * Les tests de la section C sont des FIXTURES À RÉPONSE CONNUE : on sait que les CGV sont en
 * français et qu'un pilier de méthodologie est en anglais, et on l'exige nommément. Ça vaut d'être
 * gardé — c'est le témoin positif qui prouve que le détecteur tranche vraiment.
 *
 * Mais ces listes ne sont pas un INVENTAIRE. Mesuré : elles couvrent **8 fichiers**, quand l'export
 * en porte 19 en mode consommateur et **39** sous `CONTENT_PREVIEW_MODE=true`, le mode dans lequel
 * `verify:a3r` construit. Les douze brouillons d'`insights` et leurs huit pages de sujet n'étaient
 * donc jamais vérifiés comme étant RÉELLEMENT dans la langue qu'ils déclarent : ils étaient verts
 * parce qu'ils DÉCLARENT une langue, ce qui est presque tautologique — le groupe de routes décide
 * du `lang`.
 *
 * C'est la faute que `detect-content-language.ts` nomme dans son en-tête, restée ouverte sur 31
 * des 39 pages : le module existait, le contrôle ne couvrait qu'une liste écrite à la main.
 * L'énumération ci-dessous est DÉRIVÉE de l'export, donc elle grandit avec le site au lieu
 * d'attendre qu'on pense à l'allonger.
 *
 * ## Les deux modes de construction ont été mesurés, et c'est la condition du plancher
 *
 * Une garde écrite en ne regardant qu'un seul mode aurait exactement le défaut qu'elle corrige.
 * Les deux ont donc été construits et le parcours passe dans les deux :
 *
 * ```
 * CONTENT_PREVIEW_MODE=true   39 fichiers .html   39 porteurs de langue   0 désaccord
 * construction consommateur   28 fichiers .html   19 porteurs de langue   0 désaccord
 * ```
 *
 * Le plancher `> 15` est calé sur le mode le PLUS ÉTROIT, pas sur le plus large : il sert à
 * refuser un parcours vide ou réduit à une poignée, et il garde sa marge dans la construction
 * consommateur. Un compte de couverture i18n ne vaut rien sans son mode de construction — c'est
 * la même erreur, en plus petit, que d'annoncer « 19 pages » sans dire laquelle des deux.
 */
describe("E. toute page exportée est dans la langue qu'elle déclare", () => {
  /** Toutes les pages de l'export, hors fragments de build. */
  function pagesExportees(): string[] {
    return globSync("**/*.html", { cwd: OUT })
      .filter((p) => !p.startsWith("_next/"))
      .sort();
  }

  function texteVisible(fichier: string): string {
    const $ = load(fichier);
    $("script, style").remove();
    return $("main").text().replace(/\s+/g, " ").trim();
  }

  test("aucune page ne rend une langue autre que celle qu'elle déclare", () => {
    exigeExport();
    const pages = pagesExportees();
    // Un parcours vide passerait toutes les assertions suivantes en se croyant vert.
    expect(pages.length, "aucune page .html dans l'export").toBeGreaterThan(15);

    const desaccords: string[] = [];
    const sansVerdict: string[] = [];
    let examinees = 0;

    for (const rel of pages) {
      const $ = load(path.join(OUT, rel));
      const declare = $("html").attr("lang");
      // Les documents d'erreur de Next n'ont pas de `<html lang>` : ils ne sont pas dans la table,
      // et les compter ici ferait échouer un contrôle de LANGUE sur un défaut de STRUCTURE, déjà
      // mesuré ailleurs.
      if (declare === undefined) continue;
      examinees += 1;

      const verdict = detectContentLanguage(texteVisible(path.join(OUT, rel)));
      if (verdict.locale === null) sansVerdict.push(rel);
      else if (verdict.locale !== declare) {
        desaccords.push(`${rel} déclare ${declare}, rend ${verdict.locale}`);
      }
    }

    expect(examinees, "aucune page porteuse de langue examinée").toBeGreaterThan(15);
    expect(desaccords, `pages qui rendent une autre langue :\n${desaccords.join("\n")}`).toEqual([]);

    // ÉPINGLE, pas seuil. Aujourd'hui le détecteur tranche sur les 39 pages, y compris celles de
    // 109 caractères. Un `toBe(0)` rend visible le jour où une page cesse de trancher : ce serait
    // une page trop courte ou trop pauvre en mots-outils, donc une page que ce contrôle
    // exempterait en silence si on tolérait la croissance.
    expect(sansVerdict.length, `pages sans verdict de langue : ${sansVerdict.join(", ")}`).toBe(0);
  });

  test("le contrôle couvre STRICTEMENT plus que les listes littérales de la section C", () => {
    exigeExport();
    // Si un remaniement réduisait le parcours à la liste écrite à la main, ce test le dirait.
    const LISTES_LITTERALES = 8;
    const porteuses = pagesExportees().filter(
      (rel) => load(path.join(OUT, rel))("html").attr("lang") !== undefined,
    );
    expect(porteuses.length).toBeGreaterThan(LISTES_LITTERALES);
  });
});
