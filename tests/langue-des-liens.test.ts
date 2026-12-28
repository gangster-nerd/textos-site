// UN LIEN VERS UNE PAGE D'UNE AUTRE LANGUE LE DÉCLARE — EN BALISAGE, PAS SEULEMENT EN MOTS.
//
// MESURÉ le 25/12/2026 sur la production. La vitrine française lie trois pages anglaises et les
// déclare par `lang="en"` : `/insights`, `/privacy`, et un des liens vers `/faq`. Un quatrième ne
// le faisait pas :
//
//     <Link href="/faq">Questions sur la façon dont TextOS mesure (en anglais) →</Link>
//
// L'information ÉTAIT là — « (en anglais) » — mais pour un lecteur qui voit seulement. Un lecteur
// d'écran annonçait la destination en prononciation française ; le navigateur n'avait rien à lire.
//
// CE BANC NE SE DONNE AUCUNE LISTE. La langue de chaque page est lue dans l'export, sur le
// `<html lang>` que le groupe de routes écrit — donc ni ce banc ni aucune déclaration ne peut
// mentir sur la langue d'une page sans que la page elle-même change. La carte route → langue est
// construite à partir de l'artefact servi, puis chaque lien interne est vérifié contre elle.
//
// CE QU'IL N'EXIGE PAS : un marqueur visible. Dire « (en anglais) » dans le texte est un choix
// éditorial qui appartient à Marc ; déclarer la langue de destination est du balisage.

import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";

import * as cheerio from "cheerio";
import { describe, expect, it } from "vitest";

const SITE_ROOT = new URL("..", import.meta.url).pathname;
const OUT = path.join(SITE_ROOT, "out");
const AUCUN_EXPORT = !existsSync(path.join(OUT, "index.html"));

/** Toutes les pages exportées, par leur route servie. */
function pagesExportees(racine = OUT, prefixe = ""): Array<{ route: string; fichier: string }> {
  if (!existsSync(racine)) return [];
  return readdirSync(racine).flatMap((entree) => {
    const complet = path.join(racine, entree);
    if (entree === "_next") return [];
    if (statSync(complet).isDirectory()) return pagesExportees(complet, `${prefixe}/${entree}`);
    if (!entree.endsWith(".html")) return [];
    const route = entree === "index.html" ? `${prefixe}/` : `${prefixe}/${entree.replace(/\.html$/, "")}`;
    return [{ route: route.replace(/^\/\//, "/"), fichier: complet }];
  });
}

/** La langue qu'une page DÉCLARE, lue sur son `<html lang>`. */
function langueDe(fichier: string): string | null {
  const m = /<html[^>]*\blang="([^"]{2,5})"/.exec(readFileSync(fichier, "utf8"));
  return m === null ? null : m[1].slice(0, 2).toLowerCase();
}

describe("les liens internes déclarent la langue de leur destination", () => {
  it.skipIf(AUCUN_EXPORT)("l'instrument voit des pages et leurs langues", () => {
    const pages = pagesExportees();
    expect(pages.length, "aucune page exportée trouvée").toBeGreaterThan(5);
    const langues = new Set(pages.map((p) => langueDe(p.fichier)).filter(Boolean));
    // TÉMOIN : s'il ne voyait qu'une langue, il ne pourrait rien détecter de ce qu'il cherche.
    expect(langues.size, `une seule langue vue : ${[...langues]}`).toBeGreaterThan(1);
  });

  it.skipIf(AUCUN_EXPORT)("aucun lien ne traverse une frontière de langue en silence", () => {
    const pages = pagesExportees();
    const langueParRoute = new Map(pages.map((p) => [p.route, langueDe(p.fichier)]));

    const muets: string[] = [];
    for (const page of pages) {
      const source = langueDe(page.fichier);
      if (source === null) continue;
      // LA LANGUE EFFECTIVE S'HÉRITE, et ma première version l'ignorait.
      //
      // Elle ne lisait que les attributs de la balise `<a>` elle-même. Elle a donc signalé quatre
      // liens de l'accueil français vers les pages de méthode — alors que la page porte
      // `lang="en"` sur la CARTE qui les contient, ce qui est plus complet : la description
      // anglaise y est marquée aussi. La page avait raison, ma mesure avait tort.
      //
      // `lang` est un attribut qui descend : la langue effective d'un nœud est celle du plus
      // proche ancêtre — ou de lui-même — qui la déclare. C'est pourquoi ce banc analyse le
      // document au lieu de lire des balises à la ficelle.
      const $ = cheerio.load(readFileSync(page.fichier, "utf8"));
      $("a[href^='/']").each((_i, el) => {
        const href = ($(el).attr("href") ?? "").split(/[#?]/)[0];
        if (href === "" || href.startsWith("/_next")) return;
        const cible = langueParRoute.get(href) ?? langueParRoute.get(href.replace(/\/$/, ""));
        if (cible === undefined || cible === null) return;
        // `hreflang` nomme la DESTINATION ; à défaut, la langue du texte la déclare, comme avant.
        const effective = ($(el).attr("hreflang") ?? $(el).closest("[lang]").attr("lang") ?? source).slice(0, 2).toLowerCase();
        if (effective !== cible) {
          muets.push(`${page.route} → ${href} : annoncé « ${effective} », sert « ${cible} »`);
        }
      });
    }

    expect(
      [...new Set(muets)],
      `Lien(s) dont la langue annoncée n'est pas celle de la destination :\n  ${[...new Set(muets)].join("\n  ")}\n` +
        "Un lien qui hérite d'une langue et mène à une autre est pire qu'un lien sans langue : " +
        "il en déclare une fausse. Un texte qui dit « (en anglais) » ne le dit qu'à qui voit.",
    ).toEqual([]);
  });
});
