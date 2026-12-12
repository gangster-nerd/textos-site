/**
 * AUCUNE PAGE PUBLIQUE N'ANNONCE UN PÉRIMÈTRE PLUS LARGE QUE CELUI QUE L'ANNEXE DOIT.
 *
 * CE QUI ÉTAIT FAUX, mesuré sur les octets servis de `0c3893d` : la page d'accueil française
 * portait « Soyez cité par ChatGPT, Perplexity et Google. Sur preuves, pas sur promesses. », tandis
 * que `legal/offres-et-tarifs.md` §3 déclarait — en se disant « volontairement restrictive » —
 * Perplexity observé, ChatGPT non, Aperçus IA de Google non, et concluait : « Ce qui est dû
 * aujourd'hui porte donc sur Perplexity. » L'accroche promettait trois moteurs ; le contrat en
 * devait un.
 *
 * LA RÈGLE QUE CE BANC FERME, et elle est étroite exprès : une page publique qui NOMME un moteur
 * que l'annexe déclare non encore observé doit, SUR LA MÊME PAGE, porter une déclaration de
 * périmètre. Nommer un moteur à venir sans dire ce qui est dû aujourd'hui est la faute ; nommer les
 * deux, en les distinguant, est ce que le contrat fait lui-même.
 *
 * POURQUOI PAS LA RÈGLE PLUS SIMPLE. Mon premier jet exigeait qu'une page nommant un moteur non
 * observé nomme aussi un moteur observé. Elle aurait laissé passer l'accroche d'origine, qui
 * nommait les trois d'un même souffle — c'est l'absence de DISTINCTION qui était fautive, pas
 * l'absence du nom. Une garde qui ne rougit pas sur le défaut qui la motive ne vaut rien ; l'acte 1
 * de `scripts/epreuve-perimetre-moteurs.sh` remet cette accroche et exige qu'elle rougisse.
 *
 * AUCUN NOM DE MOTEUR N'EST ÉCRIT ICI. Ils viennent de l'annexe, via `lib/i18n/engine-scope.ts`.
 * Faire passer ChatGPT de « non » à « oui » dans le contrat change donc ce que ce banc exige.
 *
 * L'ARBRE `/legal/` EST EXEMPT, et par une propriété et non par une liste : ces pages SONT le
 * contrat, donc elles déclarent le périmètre au lieu d'avoir à s'y conformer. L'exemption porte sur
 * le préfixe d'URL, pas sur des noms de fichiers tenus à la main.
 *
 * UNE GARDE EXISTANTE M'A REPRIS, ET ELLE AVAIT RAISON. `tests/accueil-fr.test.ts` interdit
 * `/garanti/i` dans la SOURCE de la page d'accueil française, et ne dépouille que les commentaires
 * `//`, pas les blocs JSX. Le commentaire que j'ai écrit sur cette accroche employait un mot de
 * cette famille pour expliquer pourquoi la promesse d'une citation est fautive — et il a fait
 * rougir la garde. Deux fois, parce que ma première correction contenait une parenthèse disant
 * qu'elle évitait le mot, en l'employant pour le dire.
 *
 * J'ai reformulé plutôt qu'élargi le dépouillement de cette garde. Une garde de vérité publique qui
 * lit la source entière est stricte à dessein : la desserrer pour y faire tenir une explication
 * aurait échangé une portée réelle contre une commodité de rédaction. L'explication, elle, se lit
 * ici — c'est son domicile, puisqu'elle parle de la garde et non de la page.
 *
 * LIMITE, à lire avant de se fier au vert : le marqueur atteste qu'une déclaration de périmètre
 * EXISTE, pas qu'elle est juste — c'est écrit dans `engine-scope.ts` et ce n'est pas une
 * concession, c'est la frontière de ce qu'un motif peut dire.
 */
import { existsSync, globSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

import { describe, expect, test } from "vitest";

import {
  ANNEXE_OFFRES,
  MARQUEUR_PERIMETRE,
  moteursDeclares,
  moteursNonObserves,
  moteursObserves,
} from "@/lib/i18n/engine-scope";

const ROOT = process.cwd();
const OUT = path.join(ROOT, "out");

/** Texte rendu d'une page exportée, balises retirées, espaces normalisés. */
function texteRendu(fichier: string): string {
  return readFileSync(fichier, "utf8")
    .replace(/<script[\s\S]*?<\/script>/g, " ")
    .replace(/<style[\s\S]*?<\/style>/g, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&[a-z]+;|&#x?[0-9a-f]+;/gi, " ")
    .replace(/\s+/g, " ");
}

/** URL servie d'un fichier exporté. `out/index.html` → `/`. */
function urlDe(fichier: string): string {
  const rel = path.relative(OUT, fichier).replace(/\\/g, "/").replace(/\.html$/, "");
  return rel === "index" ? "/" : `/${rel}`;
}

/** Les pages soumises à la règle : tout l'export, sauf l'arbre du contrat lui-même. */
function pagesSoumises(): readonly string[] {
  return globSync(path.join(OUT, "**/*.html")).filter((f) => !urlDe(f).startsWith("/legal"));
}

describe("A. l'instrument, avant ce qu'il mesure", () => {
  test("l'annexe est lisible et son tableau n'est pas dégénéré", () => {
    expect(existsSync(path.join(ROOT, ANNEXE_OFFRES))).toBe(true);
    expect(moteursDeclares().length).toBeGreaterThanOrEqual(2);
  });

  test("elle déclare au moins un moteur observé ET au moins un non observé", () => {
    // Sans les deux, la règle ne peut rien distinguer et le banc passerait à vide.
    expect(moteursObserves().length).toBeGreaterThan(0);
    expect(moteursNonObserves().length).toBeGreaterThan(0);
  });

  test("une annexe dont tous les moteurs seraient observés rend la règle muette, et ça se voit", () => {
    // Le contrat est la référence : si un jour il déclarait tout observé, il n'y aurait plus de
    // moteur « à venir » à qualifier et la règle n'aurait plus d'objet. On le vérifie sur une annexe
    // FABRIQUÉE, jamais en mutant `legal/offres-et-tarifs.md` : le contrat ne se touche pas, même
    // le temps d'un test.
    const faux = mkdtempSync(path.join(tmpdir(), "annexe-"));
    mkdirSync(path.join(faux, "legal"), { recursive: true });
    writeFileSync(
      path.join(faux, ANNEXE_OFFRES),
      "| Moteur | Observé aujourd'hui | Pondération |\n|---|---|---|\n| **A** | **oui** | 1 |\n| B | **oui** | 1 |\n",
    );
    expect(moteursDeclares(faux).length).toBe(2);
    expect(moteursNonObserves(faux)).toEqual([]);
  });

  test("une annexe sans tableau lève, au lieu de rendre une liste vide", () => {
    // Une liste vide ferait passer la règle sur TOUTES les pages : c'est le pire résultat possible
    // pour une garde de périmètre, et il ressemble à un succès.
    const faux = mkdtempSync(path.join(tmpdir(), "annexe-"));
    mkdirSync(path.join(faux, "legal"), { recursive: true });
    writeFileSync(path.join(faux, ANNEXE_OFFRES), "# Annexe sans aucun tableau de moteurs\n");
    expect(() => moteursDeclares(faux)).toThrow(/moteur\(s\) lu\(s\)/);
  });

  test("l'export existe et le banc a des pages à interroger", () => {
    expect(existsSync(OUT), "lancer `pnpm build`").toBe(true);
    expect(pagesSoumises().length).toBeGreaterThan(10);
  });
});

describe("B. la règle : nommer un moteur à venir oblige à dire ce qui est dû", () => {
  test("aucune page hors /legal ne nomme un moteur non observé sans déclarer son périmètre", () => {
    const nonObserves = moteursNonObserves();
    const fautives: string[] = [];
    for (const fichier of pagesSoumises()) {
      const brut = readFileSync(fichier, "utf8");
      const texte = texteRendu(fichier);
      const nommes = nonObserves.filter((m) => texte.includes(m));
      if (nommes.length === 0) continue;
      if (!brut.includes(MARQUEUR_PERIMETRE)) {
        fautives.push(`${urlDe(fichier)} nomme ${nommes.join(" et ")} sans déclaration de périmètre`);
      }
    }
    expect(fautives, fautives.join(" · ")).toEqual([]);
  });

  test("là où une déclaration existe, elle nomme ce qui EST observé", () => {
    const observes = moteursObserves();
    let vues = 0;
    for (const fichier of pagesSoumises()) {
      if (!readFileSync(fichier, "utf8").includes(MARQUEUR_PERIMETRE)) continue;
      vues += 1;
      const texte = texteRendu(fichier);
      for (const m of observes) {
        expect(texte, `${urlDe(fichier)} déclare un périmètre sans nommer ${m}`).toContain(m);
      }
    }
    // Témoin : si aucune page ne porte de déclaration, ce test n'a rien mesuré, et il doit le dire.
    expect(vues, "aucune page ne porte de déclaration de périmètre : ce test n'a rien mesuré").toBeGreaterThan(0);
  });

  test("une déclaration ne porte ni date ni échéance", () => {
    // L'annexe renvoie à l'article 3.2 : une feuille de route n'est pas un engagement. Une page qui
    // daterait l'arrivée d'un moteur promettrait ce que le contrat refuse de promettre.
    const interdits = [/\bbientôt\b/i, /\bdisponible (le|dès|en)\b/i, /\b(20\d\d)\b/, /\bQ[1-4]\b/];
    for (const fichier of pagesSoumises()) {
      const brut = readFileSync(fichier, "utf8");
      if (!brut.includes(MARQUEUR_PERIMETRE)) continue;
      const m = /data-role="engine-scope"[^>]*>([\s\S]*?)<\/p>/.exec(brut);
      expect(m, `${urlDe(fichier)} : déclaration de périmètre illisible`).not.toBeNull();
      const dedans = m![1].replace(/<[^>]+>/g, " ");
      for (const motif of interdits) {
        expect(motif.test(dedans), `${urlDe(fichier)} : la déclaration contient ${motif}`).toBe(false);
      }
    }
  });
});

describe("C. l'accroche française ne promet plus un résultat", () => {
  test("elle ne dit plus « soyez cité »", () => {
    const accueil = path.join(OUT, "index.html");
    expect(existsSync(accueil)).toBe(true);
    const texte = texteRendu(accueil).toLowerCase();
    // La règle cardinale du produit, affichée plus bas sur cette même page, nie la garantie de
    // citation. Une accroche qui la promet contredit la page qui la porte.
    expect(texte).not.toContain("soyez cité");
  });

  // LA NUANCE QUI NIE LA GARANTIE N'EST PAS VÉRIFIÉE ICI, et c'est délibéré.
  //
  // J'avais écrit un test l'exigeant, et il a rougi : j'attendais la chaîne ANGLAISE
  // « does not guarantee a citation » sur la page FRANÇAISE, qui porte sa propre traduction
  // (« Publier ne garantit pas une citation »). J'avais tendu vers la constante que je
  // connaissais au lieu de celle de la locale que je mesurais.
  //
  // En cherchant la bonne, j'ai trouvé que l'invariant est DÉJÀ asservi deux fois :
  // `tests/value-story.test.ts` l'exige sur la page française, et `tests/accueil-fr.test.ts`
  // interdit toute autre garantie dans sa source. Une troisième assertion du même fait ne le rend
  // pas plus vrai ; elle rend la suite plus difficile à faire évoluer, et la mienne était la plus
  // faible des trois.
});
