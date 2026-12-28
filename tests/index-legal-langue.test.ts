/**
 * AUCUN LIEN DU SITE NE MÈNE À UNE AUTRE LANGUE SANS LE DIRE.
 *
 * LE DÉFAUT, mesuré le 21/12/2026 sur l'export :
 *
 *   out/legal.html          <html lang="fr">   index juridique français
 *     → <a href="/privacy">Politique de confidentialité</a>        AUCUN marqueur
 *   out/privacy.html        <html lang="en">   titre « Privacy »
 *
 * Un lecteur francophone cliquait un intitulé **français** pour atterrir sur un document
 * **anglais**, sans avertissement. C'était **le seul lien du site** dans ce cas :
 *
 *   en-tête, pages FR   <a lang="en" href="/insights">   ·   <a lang="en" href="/faq">
 *   pied, pages EN      <a href="/legal" lang="fr">      ·   l'annexe de même
 *   pied de /legal      <a href="/privacy" lang="en">    ← déjà correct deux lignes plus bas
 *
 * LA CORRECTION N'INVENTE AUCUNE PRATIQUE : elle applique celle du dépôt — porter le titre PROPRE
 * du document et déclarer sa langue. Elle ne traduit rien : il n'existe aucune politique de
 * confidentialité française, et en écrire une serait de la rédaction contractuelle.
 *
 * ─── CE QUE CE BANC GARDE, ET POURQUOI PAS PLUS LARGE ─────────────────────────────────────────
 *
 * Ma première version exigeait un `lang` sur TOUT lien interne menant à une autre langue. Elle a
 * rougi sur six liens de plus — et en les lisant, cinq n'étaient pas des défauts :
 *
 *   <a href="/faq">Questions sur la façon dont TextOS mesure (EN ANGLAIS) →</a>
 *       l'avertissement est DANS LE TEXTE
 *   <a href="/methodology/authority-presence">What Authority Presence measures</a>
 *       le libellé est EN ANGLAIS : la langue se voit sans attribut
 *   <a href="/" class="site-header__mark">TextOS</a>
 *       une marque, pas un titre de document
 *
 * **Le site avertit de trois façons, et toutes les trois sont honnêtes** : l'attribut, la mention
 * dans le texte, ou le titre propre du document. L'index juridique n'en employait AUCUNE — un
 * intitulé français, sans attribut, sans mention. C'est ce cas-là qui est un défaut, pas le fait
 * de ne pas porter d'attribut.
 *
 * Ce banc garde donc le CORPUS JURIDIQUE, où l'enjeu est réel et l'ensemble petit. La règle plus
 * large — « avertir par l'un des trois moyens » — n'est pas armée ici : détecter la langue d'un
 * libellé demanderait de deviner, et un banc qui devine classe mal. Elle est écrite ici pour qui
 * voudra l'armer autrement.
 */

import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

import { describe, expect, test } from "vitest";

const OUT = path.join(process.cwd(), "out");

function page(nom: string): string {
  const p = path.join(OUT, nom);
  return existsSync(p) ? readFileSync(p, "utf8") : "";
}

/** La langue qu'un document servi déclare dans son `<html lang>`. */
function langueDe(nom: string): string | null {
  const h = page(nom);
  if (h === "") return null;
  return /<html[^>]*lang="([^"]+)"/.exec(h)?.[1] ?? null;
}

/** Les liens internes d'une page, avec le `lang` qu'ils déclarent — ou `null`. */
function liensInternes(nom: string): readonly { href: string; lang: string | null }[] {
  const h = page(nom);
  return [...h.matchAll(/<a\b([^>]*)href="(\/[^"#?]*)"([^>]*)>/g)]
    .map((m) => ({
      href: m[2]!,
      // `hreflang` (langue de la destination) ou `lang` (langue du texte du lien) : l'un des deux suffit.
      lang: /(?:href)?lang="([^"]+)"/i.exec(`${m[1]!} ${m[3]!}`)?.[1] ?? null,
    }))
    .filter((l) => !l.href.startsWith("/_next"));
}

/** La page exportée qui sert une route, si elle existe. */
function fichierDe(href: string): string | null {
  const base = href === "/" ? "index" : href.replace(/^\//, "").replace(/\/$/, "");
  for (const candidat of [`${base}.html`, `${base}/index.html`]) {
    if (existsSync(path.join(OUT, candidat))) return candidat;
  }
  return null;
}

const PAGES_TESTEES = ["legal.html", "index.html", "en.html", "tarifs.html", "pricing.html"];

/** Le corpus juridique : les documents dont un lecteur doit savoir la langue AVANT de les ouvrir. */
const CORPUS_JURIDIQUE = /^\/(legal(\/.*)?|privacy)$/;

describe("A. l'instrument : les pages et leurs langues sont lisibles", () => {
  test("les pages testées sont exportées et déclarent une langue", () => {
    const presentes = PAGES_TESTEES.filter((p) => page(p) !== "");
    expect(presentes.length, "aucune page exportée : ce banc ne mesure rien").toBeGreaterThan(0);
    for (const p of presentes) {
      expect(langueDe(p), `${p} ne déclare pas de langue`).toMatch(/^(fr|en)$/);
    }
  });

  test("et elles portent des liens internes — sinon il n'y a rien à vérifier", () => {
    for (const p of PAGES_TESTEES.filter((x) => page(x) !== "")) {
      expect(liensInternes(p).length, `${p} : aucun lien interne`).toBeGreaterThan(0);
    }
  });
});

describe("B. un lien vers une autre langue la DÉCLARE", () => {
  test("aucun lien vers un DOCUMENT JURIDIQUE d'une autre langue n'est muet", () => {
    const muets: string[] = [];
    for (const nom of PAGES_TESTEES) {
      const source = langueDe(nom);
      if (source === null) continue;
      for (const lien of liensInternes(nom)) {
        if (!CORPUS_JURIDIQUE.test(lien.href)) continue;
        const cible = fichierDe(lien.href);
        if (cible === null) continue;
        const langueCible = langueDe(cible);
        if (langueCible === null || langueCible === source) continue;
        if (lien.lang !== langueCible) {
          muets.push(`${nom} → ${lien.href} (${source} → ${langueCible}, lang=${lien.lang ?? "absent"})`);
        }
      }
    }
    expect(
      muets,
      "des liens mènent à une autre langue sans la déclarer : un lecteur y atterrit sans avertissement",
    ).toEqual([]);
  });

  test("le cas qui a motivé ce banc est servi corrigé", () => {
    // Non-vacuité : si l'index cessait de lier `/privacy`, le cas ci-dessus passerait sans rien
    // mesurer de ce défaut-là.
    const index = page("legal.html");
    expect(index, "l'index juridique n'est plus exporté").not.toBe("");
    const vers = [...index.matchAll(/<a\b[^>]*href="\/privacy"[^>]*>/g)].map((m) => m[0]);
    expect(vers.length, "l'index ne lie plus la politique de confidentialité").toBeGreaterThan(0);
    for (const a of vers) {
      expect(a, `lien non marqué : ${a}`).toMatch(/(?:href)?lang="en"/i);
    }
  });
});
