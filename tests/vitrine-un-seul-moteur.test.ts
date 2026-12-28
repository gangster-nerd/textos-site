// AUCUNE PAGE DE LA VITRINE NE NOMME UN MOTEUR, SAUF L'ANNEXE CONTRACTUELLE.
//
// Décision de Marc du 20/12/2026. Elle prolonge la correction du `<h1>` du 19/12, et cette garde
// est ce qui la rend DURABLE : une décision qui ne produit aucun code n'est pas implémentée, elle
// est seulement vraie aujourd'hui. Le `<h1>` de l'accueil a nommé ChatGPT, Perplexity et Google
// pendant des mois ; aucune garde ne l'a vu, et six testeurs l'ont trouvé avant nos tests.
//
// POURQUOI UNE EXCEPTION NOMMÉE AU CHEMIN, ET NON UNE LISTE DE MOTS BANNIS PARTOUT.
// `legal/offres-et-tarifs.md` §3 est la SOURCE DE VÉRITÉ de ce qui est dû et de ce qui est à
// venir. Sa table nomme Perplexity comme dû, dit « non » deux fois en gras pour les deux autres,
// et met l'avenir au futur — « lorsqu'il le sera ». Marc a décidé le 12/12 que l'annexe porte la
// vision cible du produit et doit être en avance sur la vérité. Une garde qui interdirait ces
// noms partout supprimerait la portée cible nommée, c'est-à-dire transformerait une vision en
// renoncement. L'annexe est donc exemptée PAR SON CHEMIN, une fois, explicitement.
//
// CE QU'ELLE LIT : LE HTML ENTIER, pas seulement le texte visible. Un nom de moteur dans une
// `<meta name="description">`, dans un JSON-LD ou dans la charge du routeur atteint un lecteur ou
// une machine aussi sûrement qu'un nom dans un paragraphe. MESURÉ le 20/12 : la lecture stricte
// ne coûte rien — sur les 31 pages exportées, elle ne trouve rien de plus que la lecture du seul
// texte visible, et rien en dehors de l'annexe.
//
// POURQUOI UN TÉMOIN POSITIF SUR L'ANNEXE. Sans lui, vider la table de l'annexe rendrait cette
// garde verte tout en faisant perdre au site sa source de vérité : une garde qui surveille une
// liste de noms qui n'apparaissent plus nulle part ne mesure rien. L'exemption doit donc rester
// UTILISÉE pour que l'interdiction reste mesurée.
//
// ÉPREUVE DE RETRAIT, mesurée le 20/12. Rétablir l'ancien `<h1>` dans `app/(fr)/page.tsx` :
//     <h1>Soyez cité par ChatGPT, Perplexity et Google. Sur preuves, pas sur promesses.</h1>
// puis reconstruire. La deuxième assertion rougit et NOMME `index.html` avec les trois noms
// trouvés. Elle rougit pour cette raison-là et pour aucune autre : aucune autre page ne bouge.
//
// DÉPENDANCE ASSUMÉE : cette garde ne peut pas être verte sans la correction du `<h1>`. Elle est
// donc écrite sur une branche issue de `site/h1-accueil-fr`, et non de `main`. Ce n'est pas un
// empilement accidentel — c'est l'ordre des deux faits.
//
// ───────────────────────────────────────────────────────────────────────────────────────────────
// LA SECONDE EXCEPTION, ET LA MESURE QUI L'A IMPOSÉE.
//
// Écrite d'abord avec la seule exception de l'annexe, cette garde a rougi sous `verify:a3r` — qui
// construit en MODE APERÇU, là où j'avais mesuré en mode consommateur. Le mode d'une mesure fait
// partie de la mesure, et je l'avais oublié une fois de plus :
//
//   insights/observatory-not-cms.html → Perplexity 2 · Google 2
//
// L'article est un BROUILLON (`publicationStatus: draft`, `indexingIntent: noindex`), donc absent
// de l'export de production et présent en aperçu. Et sa phrase ne promet rien :
//
//   « Trigger.dev is used precisely for what an observatory needs […] Run the FR panel on
//     Perplexity. Run the EN panel on Google's answer surface. »
//
// C'est la description des TÂCHES PLANIFIÉES d'une architecture, pas une promesse de couverture
// au client. La décision de Marc porte sur ce que la vitrine dit MESURER ; elle ne porte pas sur
// un article d'ingénierie qui dit quel travail tourne où. Réécrire cette phrase serait une
// décision éditoriale sur un brouillon, et elle ne m'appartient pas.
//
// L'EXCEPTION EST DONC CONDITIONNELLE ET S'ÉTEINT TOUTE SEULE. Elle ne vaut que tant que la page
// porte sa bannière de brouillon (`data-role="draft-banner"`) ET une directive `noindex`. Le jour
// où l'article est publié, la bannière disparaît, et cette garde rougit en nommant la page. Une
// exemption qui survit à la condition qui la justifiait est une exemption qui ne mesure plus rien.

import { existsSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

// Les moteurs de réponse nommables. La liste est VOLONTAIREMENT plus large que ce que la vitrine
// nomme aujourd'hui : une garde qui ne connaît que le défaut déjà corrigé ne voit pas le suivant.
// Mesuré le 20/12 : aucun de ces noms n'apparaît ailleurs que dans l'annexe, donc aucun faux
// positif n'est payé pour cette largeur.
const MOTEURS = [
  "ChatGPT",
  "Perplexity",
  "Google",
  "Aperçus IA",
  "AI Overviews",
  "Gemini",
  "Copilot",
  "Bing",
  "Claude",
  "Grok",
  "Mistral",
  "DeepSeek",
] as const;

// L'exception INCONDITIONNELLE, par son chemin d'export : la source de vérité contractuelle.
const ANNEXE = path.join("legal", "offres-et-tarifs.html");

// L'exception CONDITIONNELLE, par son chemin : un article d'ingénierie qui nomme deux moteurs
// pour dire quelles tâches planifiées tournent où. Tolérée tant que la page est servie comme un
// brouillon, et pas une seconde de plus.
const ARTICLE_INGENIERIE = path.join("insights", "observatory-not-cms.html");

// ───────────────────────────────────────────────────────────────────────────────────────────────
// LA TROISIÈME EXCEPTION — LES DEUX ACCUEILS. DÉCISION DE MARC DU 22/12/2026.
//
// Elle REMPLACE, pour ces deux pages seulement, la décision du 20/12 que cette garde portait :
//
//   « GO pour la formulation proposée concernant Perplexity sur les deux accueils français et
//     anglais. […] Perplexity demeure le seul moteur dont la couverture commerciale est
//     actuellement établie. Aucune promesse de couverture supplémentaire, de citation garantie
//     ou de résultat garanti. »
//
// POURQUOI CE N'EST PAS UN RELÂCHEMENT. La règle du 20/12 est née d'un `<h1>` qui nommait TROIS
// moteurs et promettait donc ce que l'annexe ne doit pas. Le 22/12 ne rouvre pas cette porte : il
// autorise UN moteur, celui que l'annexe déclare dû, accompagné de sa limite. L'exception est
// donc plus étroite que les deux autres — l'annexe peut nommer trois moteurs, l'article
// d'ingénierie deux, les accueils UN SEUL.
//
// ET ELLE EST SURVEILLÉE DANS LES DEUX SENS, comme l'annexe : un témoin positif exige que
// Perplexity y soit nommé. Sans lui, retirer la phrase rendrait cette garde verte tout en faisant
// reperdre à la vitrine l'information que Marc vient de décider d'y mettre — une exemption qui
// cesse d'être utilisée est une exemption qui ne mesure plus rien.
//
// ÉTENDUE AUX DEUX FAQ LE 28/12/2026 (`ACQ10-10`, « le lecteur retrouve moteur couvert »), avec les
// mêmes deux bornes : le moteur établi y est nommé, et lui seul. Texte soumis à Marc avant publication.
const ACCUEILS = ["index.html", "en.html", "faq.html", "questions-frequentes.html"] as const;

/** Le seul moteur que les accueils peuvent nommer. Tout autre nom y est une promesse. */
const MOTEUR_ETABLI = "Perplexity";

const OUT = path.join(process.cwd(), "out");

function pagesExportees(): string[] {
  return readdirSync(OUT, { recursive: true })
    .map(String)
    .filter((f) => f.endsWith(".html"));
}

function moteursDe(relatif: string): Record<string, number> {
  const html = readFileSync(path.join(OUT, relatif), "utf8");
  const trouves: Record<string, number> = {};
  for (const nom of MOTEURS) {
    const n = html.split(nom).length - 1;
    if (n > 0) trouves[nom] = n;
  }
  return trouves;
}

describe("la vitrine ne nomme qu'un moteur, et seulement là où le contrat l'exige", () => {
  function exigeUnExport(): string[] {
    expect(
      existsSync(OUT),
      "out/ est absent : cette garde porte sur l'EXPORT et n'a RIEN mesuré. Construire d'abord (`pnpm build`).",
    ).toBe(true);
    const pages = pagesExportees();
    expect(pages.length, "out/ ne contient aucune page : l'export a échoué, la garde n'a rien mesuré.").toBeGreaterThan(
      0,
    );
    return pages;
  }

  it("l'annexe contractuelle est bien exportée — l'exception doit désigner une page réelle", () => {
    exigeUnExport();
    expect(
      existsSync(path.join(OUT, ANNEXE)),
      `${ANNEXE} absent de l'export : l'exemption ne désigne plus rien, et l'interdiction ne mesure plus rien.`,
    ).toBe(true);
  });

  it("aucune autre page servie ne nomme un moteur", () => {
    const pages = exigeUnExport();
    const fautives = pages
      .filter((p) => p !== ANNEXE && p !== ARTICLE_INGENIERIE && !ACCUEILS.includes(p as never))
      .map((p) => ({ page: p, moteurs: moteursDe(p) }))
      .filter((r) => Object.keys(r.moteurs).length > 0);

    expect(
      fautives,
      `pages nommant un moteur hors de l'annexe :\n${fautives
        .map((r) => `  ${r.page} → ${Object.entries(r.moteurs).map(([n, c]) => `${n} ${c}`).join(" · ")}`)
        .join("\n")}`,
    ).toEqual([]);
  });

  it("l'article d'ingénierie n'est exempté que tant qu'il est servi comme un brouillon", () => {
    exigeUnExport();
    const chemin = path.join(OUT, ARTICLE_INGENIERIE);
    if (!existsSync(chemin)) {
      // Absent de l'export de production : l'exemption ne s'applique à rien, et c'est le cas
      // normal. Rien à vérifier, et surtout rien à prétendre avoir vérifié.
      return;
    }
    const html = readFileSync(chemin, "utf8");
    expect(
      html.includes('data-role="draft-banner"'),
      `${ARTICLE_INGENIERIE} est servi SANS bannière de brouillon alors qu'il nomme des moteurs : ` +
        `l'exemption reposait sur son statut de brouillon, et ce statut a changé.`,
    ).toBe(true);
    expect(
      /<meta name="robots" content="noindex/.test(html),
      `${ARTICLE_INGENIERIE} ne refuse plus l'indexation alors qu'il nomme des moteurs.`,
    ).toBe(true);
  });

  it.each(ACCUEILS)("%s nomme le moteur établi — le témoin positif de la décision du 22/12", (accueil) => {
    exigeUnExport();
    const dans = moteursDe(accueil);
    expect(
      dans[MOTEUR_ETABLI] ?? 0,
      `${accueil} ne nomme plus ${MOTEUR_ETABLI} : la vitrine se tait de nouveau sur le moteur mesuré, ` +
        `et l'exemption accordée le 22/12 ne mesure plus rien.`,
    ).toBeGreaterThan(0);
  });

  it.each(ACCUEILS)("%s ne nomme AUCUN autre moteur que celui qui est dû", (accueil) => {
    exigeUnExport();
    const autres = Object.keys(moteursDe(accueil)).filter((n) => n !== MOTEUR_ETABLI);
    expect(
      autres,
      `${accueil} nomme ${autres.join(", ")} en plus de ${MOTEUR_ETABLI} : c'est la promesse de ` +
        `couverture que la décision du 19/12 avait retirée du titre, revenue par une autre porte.`,
    ).toEqual([]);
  });

  it("et l'annexe, elle, les nomme toujours — sinon la vitrine perd sa source de vérité", () => {
    exigeUnExport();
    const dans = moteursDe(ANNEXE);
    // Le témoin positif. Perplexity est le moteur DÛ ; les deux autres sont la portée cible que
    // la décision du 12/12 protège. Leur disparition de l'annexe serait une perte, pas un gain.
    expect(dans.Perplexity ?? 0, "l'annexe ne nomme plus le moteur qui est dû").toBeGreaterThan(0);
    expect(
      Object.keys(dans).length,
      "l'annexe ne nomme plus qu'un seul moteur : la portée cible a disparu de la source de vérité",
    ).toBeGreaterThan(1);
  });
});
