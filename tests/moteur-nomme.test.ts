// LE MOTEUR MESURÉ EST NOMMÉ SUR LES DEUX ACCUEILS — et il est le seul.
//
// GO de Marc du 22/12 : « Perplexity demeure le seul moteur dont la couverture commerciale est
// actuellement établie. Aucune promesse de couverture supplémentaire, de citation garantie ou de
// résultat garanti. »
//
// ## Pourquoi ce banc lit l'ARTEFACT et non les sources
//
// La phrase est une information commerciale servie à un visiteur. Ce qui compte est ce qu'il LIT,
// pas ce qu'un composant déclare : une phrase présente dans le JSX mais perdue dans une branche
// conditionnelle, ou rendue hors du corps de page, satisferait une lecture de source et ne
// dirait rien au lecteur.
//
// ## Les trois étages, et pourquoi aucun ne suffit seul
//
//   A. la phrase EST servie               — sans quoi la vitrine se tait, comme avant le 22/12
//   B. aucun AUTRE moteur n'est nommé     — sans quoi la phrase devient une promesse de couverture
//   C. la limite accompagne la phrase     — sans quoi « Perplexity » seul se lit comme un début
//                                           de liste, et la retenue disparaît
//
// B est le plus important et le moins évident : nommer un moteur de plus ne demande pas de
// réécrire celui-ci, il suffit de l'ajouter ailleurs sur la page. La garde porte donc sur la
// PAGE, pas sur la phrase.

import fs from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

const OUT = path.join(process.cwd(), "out");

/** Texte VISIBLE d'une page exportée : ni script, ni style, ni attribut. */
function texteVisible(fichier: string): string {
  const html = fs.readFileSync(path.join(OUT, fichier), "utf8");
  const corps = /<body[\s\S]*?<\/body>/.exec(html)?.[0] ?? html;
  const sansCode = corps.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, "");
  return sansCode
    .replace(/<[^>]+>/g, " ")
    .replace(/&rsquo;|&#8217;/g, "\u2019")
    .replace(/&mdash;/g, "\u2014")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim();
}

const ACCUEILS = [
  {
    fichier: "index.html",
    url: "/",
    phrase: "Perplexity est le moteur mesur\u00e9 aujourd\u2019hui.",
    limite: "Les autres ne seront nomm\u00e9s qu\u2019une fois leur capture v\u00e9rifi\u00e9e.",
  },
  {
    fichier: "en.html",
    url: "/en",
    phrase: "Perplexity is the engine measured today;",
    limite: "others are named here only once their capture is verified.",
  },
] as const;

/**
 * Les moteurs que l'annexe déclare NON RACCORDÉS, plus ceux qu'on n'a jamais prétendu mesurer.
 * Les nommer sur un accueil serait promettre une couverture que le contrat ne porte pas.
 */
const MOTEURS_NON_COUVERTS = [
  "ChatGPT",
  "Gemini",
  "Copilot",
  "Bing",
  "Google AI Overviews",
  "Aperçus IA",
] as const;

describe.each(ACCUEILS)("$url — le moteur mesuré est nommé", ({ fichier, phrase, limite }) => {
  const texte = texteVisible(fichier);

  it("A. la phrase est servie au visiteur", () => {
    expect(texte).toContain(phrase);
  });

  it("C. et sa limite l'accompagne, dans la même page", () => {
    // Sans cette ligne, « Perplexity est le moteur mesuré aujourd'hui » se lit comme le premier
    // élément d'une liste à venir. C'est la seconde phrase qui en fait un état, pas une promesse.
    expect(texte).toContain(limite);
  });

  it.each(MOTEURS_NON_COUVERTS)("B. « %s » n'est nommé nulle part sur la page", (moteur) => {
    expect(texte.toLowerCase()).not.toContain(moteur.toLowerCase());
  });

  it("B bis. « Perplexity » n'est nommé qu'une fois", () => {
    // Deux mentions signaleraient une seconde affirmation ailleurs sur la page, qui pourrait dire
    // autre chose que celle-ci — c'est ainsi que deux vérités sur le même fait commencent.
    expect(texte.split("Perplexity").length - 1).toBe(1);
  });
});

describe("aucune garantie n'accompagne le moteur nommé", () => {
  // « Aucune promesse de couverture supplémentaire, de citation garantie ou de résultat garanti »
  // — la phrase de Marc, transposée en contrôle.
  //
  // ## CE BANC A D'ABORD ÉTÉ FAUX, ET LA FAUTE EST INSTRUCTIVE
  //
  // Sa première version interdisait les MOTS « garanti » et « guarantee ». Les deux accueils ont
  // rougi — sur ces phrases :
  //
  //     « Publier NE garantit PAS une citation : TextOS remesure pour savoir si… »
  //     « Publishing does NOT guarantee a citation — TextOS re-measures whether… »
  //
  // C'est exactement la retenue que Marc demande, et mon banc la condamnait. Un motif qui cherche
  // un mot ne peut pas distinguer une promesse de sa négation, et une garde qui refuse la phrase
  // la plus prudente de la page pousse à retirer la prudence pour faire passer la garde.
  //
  // La règle juste n'est donc pas « ce mot est interdit » mais « ce mot n'apparaît QUE nié ».
  const INTERDITS_SANS_CONTEXTE = [
    "tous les moteurs",
    "all engines",
    "every engine",
    "bientôt",
    "coming soon",
    "prochainement",
  ] as const;

  /** Mots qui peuvent paraître, à la seule condition d'être niés dans les mots qui précèdent. */
  const SEULEMENT_NIÉS = ["garanti", "guarantee"] as const;
  const NÉGATIONS = /\b(ne|n\u2019|n'|pas|not|never|jamais|without|sans)\b/i;

  it.each(ACCUEILS)("$url ne nomme aucun moteur à venir", ({ fichier }) => {
    const texte = texteVisible(fichier).toLowerCase();
    for (const mot of INTERDITS_SANS_CONTEXTE) {
      expect(texte, `« ${mot} » promet une couverture que le contrat ne porte pas`).not.toContain(
        mot.toLowerCase(),
      );
    }
  });

  it.each(ACCUEILS)("$url n'emploie « garanti » que pour le nier", ({ fichier }) => {
    const texte = texteVisible(fichier);
    for (const mot of SEULEMENT_NIÉS) {
      const motif = new RegExp(mot, "gi");
      for (let m = motif.exec(texte); m !== null; m = motif.exec(texte)) {
        // LA NÉGATION DOIT ÊTRE DANS LA MÊME PROPOSITION, et cette précision n'est pas
        // cosmétique : c'est l'épreuve de retrait qui l'a imposée.
        //
        // Ma première version lisait les quarante caractères précédents. Elle a laissé passer
        // « Publier garantit une citation » — parce que la phrase d'AVANT, « Exemple
        // illustratif, PAS une exécution réelle. », mettait un « pas » dans la fenêtre. La
        // mutation la plus importante des quatre était la seule à ne pas rougir, et le banc
        // paraissait vert en acceptant exactement la promesse qu'il devait refuser.
        //
        // La fenêtre s'arrête donc à la dernière ponctuation forte : une négation d'une autre
        // phrase ne couvre pas celle-ci.
        const debut = texte.slice(0, m.index);
        const borne = Math.max(
          debut.lastIndexOf("."),
          debut.lastIndexOf(":"),
          debut.lastIndexOf(";"),
          debut.lastIndexOf("\u2014"),
          debut.lastIndexOf("!"),
          debut.lastIndexOf("?"),
        );
        const avant = debut.slice(borne + 1);
        expect(
          NÉGATIONS.test(avant),
          `« ${mot} » employé sans négation : «\u00a0…${avant}${m[0]}…\u00a0»`,
        ).toBe(true);
      }
    }
  });
});
