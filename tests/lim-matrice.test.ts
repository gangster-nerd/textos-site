/**
 * LA MATRICE DE RÉFÉRENCE — décision de Marc du 20/12/2026 (`LIM`).
 *
 * « Une seule matrice de référence, maintenue à jour et vérifiable. »
 *
 * CE QUE CE BANC ATTESTE, et pourquoi il n'exige PAS que la matrice soit verte :
 *
 *  A. L'INSTRUMENT, avant son sujet. Trois cas synthétiques : une annonce servie et autorisée, un
 *     fragment absent de la page, une capacité absente du manifeste. Sans ce groupe, les suivants
 *     passeraient pour la mauvaise raison — un vérificateur qui rendrait toujours le même verdict
 *     serait vert partout.
 *  B. LA MATRICE MESURE ENCORE. Aucune déclaration périmée, aucune page absente. C'est la seule
 *     chose que ce banc EXIGE, et c'est la bonne : une matrice dont les fragments ont pourri
 *     cesse de mesurer sans le dire, et on s'y fie quand même. Elle est alors pire qu'absente.
 *  C. L'ÉTAT CONNU DES ÉCARTS. Les annonces refusées et orphelines sont NOMMÉES ici. Ce banc ne
 *     demande pas qu'il n'y en ait aucune — l'accueil promet quatre capacités `internal_only` et
 *     un dépôt WordPress sans entité, et corriger cette prose est une décision de Marc, pas un
 *     correctif. Il demande que la LISTE ne change pas sans qu'on le sache.
 *
 * DONC CE BANC ROUGIT QUAND L'ACCUEIL EST CORRIGÉ. C'est voulu, et c'est écrit dans son message
 * d'échec : le jour où Marc tranche, la liste change et quelqu'un doit la remettre à jour. Un banc
 * qui tolérerait silencieusement l'évolution de cette liste ne surveillerait rien.
 *
 * CE BANC N'EST PAS `pnpm lim:matrice`. Le script RAPPORTE et sort en 1 sur les écarts, parce
 * qu'un rapport qui ne peut pas échouer n'est pas une vérification ; il n'est donc PAS câblé dans
 * `ci:local` tant que les écarts ne sont pas tranchés. Ce banc, lui, tient l'invariant qui doit
 * être vrai aujourd'hui.
 */

import { execFileSync } from "node:child_process";

import { describe, expect, test } from "vitest";

import { ANNONCES, SURFACES_SANS_ANNONCE } from "@/lib/lim/annonces";
import { etiquetteEpinglage } from "@/lib/lim/fraicheur";
import { capacitesNonCouvertes, texteVisible, verifierAnnonces } from "@/lib/lim/verifier-annonces";
import { loadPinnedManifest } from "@/lib/product-manifest/manifest-schema";

const manifest = loadPinnedManifest(process.cwd());
const resultats = verifierAnnonces({ annonces: ANNONCES, manifest, racineExport: `${process.cwd()}/out` });

// ── A. l'instrument ─────────────────────────────────────────────────────────────────────────────

describe("A. le vérificateur, avant ce qu'il vérifie", () => {
  test("le texte visible exclut les scripts", () => {
    const html = '<p>visible</p><script>{"x":"cachée"}</script><p>aussi</p>';
    expect(texteVisible(html)).toBe("visible aussi");
  });

  test("il décode les entités que la copie utilise réellement", () => {
    expect(texteVisible("<p>l&rsquo;écart</p>")).toBe("l\u2019écart");
    expect(texteVisible("<p>a &mdash; b</p>")).toBe("a \u2014 b");
  });

  test("les trois verdicts se distinguent", () => {
    const base = { surface: "homepage", page: "index.html", locale: "fr", promesse: "p" } as const;
    const rendus = verifierAnnonces({
      annonces: [
        { ...base, capabilityId: "observe-authority-presence", fragment: "TextOS mesure" },
        { ...base, capabilityId: "observe-authority-presence", fragment: "ZZZ phrase qui n'existe pas ZZZ" },
        { ...base, capabilityId: null, fragment: "TextOS mesure" },
      ],
      manifest,
      racineExport: `${process.cwd()}/out`,
    }).map((r) => r.verdict);
    expect(rendus).toEqual(["annoncee_et_autorisee", "declaration_perimee", "annoncee_sans_capacite"]);
  });

  test("une page absente de l'export se dit, au lieu de passer", () => {
    const [r] = verifierAnnonces({
      annonces: [
        {
          capabilityId: "observe-authority-presence",
          surface: "homepage",
          page: "page-qui-nexiste-pas.html",
          locale: "fr",
          fragment: "peu importe",
          promesse: "p",
        },
      ],
      manifest,
      racineExport: `${process.cwd()}/out`,
    });
    expect(r.verdict).toBe("page_absente");
  });
});

// ── B. la matrice mesure encore ─────────────────────────────────────────────────────────────────

describe("B. aucune déclaration n'a pourri", () => {
  test("l'export existe et porte des pages — sinon ce banc ne mesure rien", () => {
    expect(resultats.length, "aucune annonce déclarée").toBeGreaterThan(0);
    expect(
      resultats.filter((r) => r.verdict === "page_absente").map((r) => r.annonce.page),
      "pages déclarées absentes de l'export : construire d'abord (`pnpm build`)",
    ).toEqual([]);
  });

  test("chaque fragment déclaré est TOUJOURS servi", () => {
    const perimees = resultats
      .filter((r) => r.verdict === "declaration_perimee")
      .map((r) => `${r.annonce.page} « ${r.annonce.fragment} »`);
    expect(
      perimees,
      `déclarations périmées : la phrase a changé sur la page, la matrice ne la mesure plus.\n${perimees.join("\n")}`,
    ).toEqual([]);
  });
});

// ── C. l'état connu des écarts ──────────────────────────────────────────────────────────────────

describe("C. les écarts sont nommés, pas tolérés en silence", () => {
  const MESSAGE =
    "La liste des annonces en défaut a changé. Si c'est parce que Marc a tranché la prose de " +
    "l'accueil, mets cette liste à jour ET dis-le dans le message de commit. Si ce n'est pas " +
    "voulu, une promesse publique vient d'apparaître ou de disparaître sans décision.";

  // LA PORTÉE DE CES LISTES, ÉPINGLÉE AVANT ELLES.
  //
  // Le 20/12/2026 j'ai présenté les verdicts ci-dessous comme l'état du produit. Ils étaient
  // calculés contre un manifeste du 2026-08-08 dont j'avais vérifié la somme et l'intégrité, et
  // jamais l'actualité. Contre l'épinglage du 2026-12-19 que ce dépôt porte déjà sur une branche
  // d'import non fusionnée, SEPT des dix verdicts changent : `structured-generation` et
  // `re-observation-plan` passent de REFUSÉE à autorisée sur `homepage`, et le « déposé dans votre
  // WordPress » cesse d'être ORPHELINE — une capacité l'implémente et la publie.
  //
  // Ce témoin ne demande PAS que l'épinglage soit à jour : le réépinglage existe, poussé, et sa
  // fusion est une décision de Marc. Il demande que les listes ne puissent pas rester en place en
  // silence pendant que le manifeste sous elles change. Si ce cas rougit, les trois listes de ce
  // groupe sont à recalculer AVANT d'être présentées à qui que ce soit.
  test("ces listes valent contre UN épinglage, et c'est celui-ci", () => {
    expect(manifest.snapshotCommit.slice(0, 9), "le manifeste épinglé a changé").toBe("87510cea8");
    expect(manifest.snapshotCommittedAt, "la date du manifeste épinglé a changé").toBe("2026-12-19");
    expect(manifest.entities.length, "le nombre d'entités du manifeste épinglé a changé").toBe(40);
    expect(manifest.statusVocabularyVersion, "le vocabulaire du manifeste épinglé a changé").toBe(4);
  });

  test("les annonces NON AUTORISÉES sont exactement celles que l'on connaît", () => {
    const refusees = resultats
      .filter((r) => r.verdict === "annoncee_et_non_autorisee")
      .map((r) => `${r.annonce.page}:${r.annonce.capabilityId}`)
      .sort();
    expect(refusees, MESSAGE).toEqual([
      // LE SEUL REFUS QUI TRAVERSE LES DEUX ÉPINGLAGES. `opportunity-brief` est `internal_only`
      // avec zéro surface autorisée en août comme en décembre : l'accueil promet au présent une
      // capacité que le produit ne publie nulle part.
      "index.html:opportunity-brief",
      // LES DEUX LIGNES DE L'ANNEXE restent refusées pour une autre raison : la capacité est
      // `public_beta` et autorise `homepage`, mais PAS `sales_copy`. Ce ne sont pas des promesses
      // de page, ce sont des lignes de QUOTA d'un document qui engage — « c'est ce document qui
      // définit ce qui est dû », dit-il lui-même.
      "legal/offres-et-tarifs.html:re-observation-plan",
      "legal/offres-et-tarifs.html:structured-generation",
    ]);
  });

  test("les annonces ORPHELINES sont exactement celles que l'on connaît", () => {
    const orphelines = resultats
      .filter((r) => r.verdict === "annoncee_sans_capacite")
      .map((r) => `${r.annonce.page} « ${r.annonce.fragment} »`)
      .sort();
    // PLUS AUCUNE ORPHELINE. « déposé dans votre WordPress » l'était parce qu'aucune capacité
    // n'existait au manifeste d'août. L'épinglage de décembre en porte une, et `annonces.ts` la
    // nomme désormais. Si une orpheline réapparaît, c'est qu'une prose publique s'est écrite sans
    // qu'on sache quoi du produit la soutient.
    expect(orphelines, MESSAGE).toEqual([]);
  });

  test("AUCUNE capacité n'autorise la surface `pricing` — donc aucune prose de capacité n'y a sa place", () => {
    // Mesuré le 20/12 : les surfaces réellement utilisées par le manifeste sont `faq`, `homepage`,
    // `product_article` et `sales_copy`. Si une capacité venait à autoriser `pricing`, ce témoin
    // rougit — et c'est le bon moment pour relire ce que les pages de tarifs ont le droit de dire.
    const autorisantPricing = manifest.entities
      .filter((e) => e.kind === "capability" && (e.allowedSurfaces ?? []).includes("pricing"))
      .map((e) => e.id);
    expect(
      autorisantPricing,
      "une capacité autorise désormais `pricing` : relire ce que /tarifs et /pricing annoncent",
    ).toEqual([]);
  });

  test("les pages de tarifs n'annoncent AUCUNE capacité — résultat mesuré, pas trou", () => {
    // `SURFACES_SANS_ANNONCE` consigne un zéro VÉRIFIÉ : ces pages ne portent que des noms
    // d'offres, des montants et des quantités. Le témoin empêche de confondre « rien à déclarer »
    // avec « pas encore regardé ».
    for (const page of SURFACES_SANS_ANNONCE) {
      expect(
        ANNONCES.filter((a) => a.page === page),
        `${page} a maintenant une annonce déclarée : retirer la page de SURFACES_SANS_ANNONCE`,
      ).toEqual([]);
    }
  });

  test("et la matrice dit ce qu'elle ne couvre PAS", () => {
    // Une matrice incomplète qui se présenterait comme complète serait pire que pas de matrice.
    const nonCouvertes = capacitesNonCouvertes({ annonces: ANNONCES, manifest });
    expect(nonCouvertes.length, "la matrice prétend couvrir toutes les capacités : vérifier").toBeGreaterThan(0);
    expect(nonCouvertes).toContain("quality-ledger");
  });
});

// ── D. le rapport rendu ─────────────────────────────────────────────────────────────────────────

describe("D. chaque verdict RENDU porte l'épinglage contre lequel il vaut", () => {
  // On mesure ici le RAPPORT, pas les fonctions qui le nourrissent. Un verdict se cite seul :
  // collé dans un message, repris dans une passation, relu six semaines plus tard. S'il ne porte
  // pas sa date, il ne dit plus contre quoi il vaut, et il devient plus difficile à réfuter —
  // c'est la partie coûteuse de la faute, pas l'erreur elle-même.
  const etiquette = etiquetteEpinglage({
    snapshotCommit: manifest.snapshotCommit,
    snapshotCommittedAt: manifest.snapshotCommittedAt,
    vocabulaire: manifest.statusVocabularyVersion,
    entites: manifest.entities.length,
  });

  function rendu(): string {
    try {
      return execFileSync("node_modules/.bin/tsx", ["scripts/lim-matrice.ts"], {
        cwd: process.cwd(),
        encoding: "utf8",
        stdio: ["ignore", "pipe", "pipe"],
      });
    } catch (error) {
      // La matrice sort en 1 tant qu'une annonce est en défaut : c'est son travail, pas une panne.
      const e = error as { stdout?: string; stderr?: string; status?: number | null };
      if (typeof e.stdout !== "string" || e.stdout.length === 0) {
        throw new Error(`lim:matrice n'a rien rendu (code ${e.status}) : ${e.stderr ?? ""}`);
      }
      return e.stdout;
    }
  }

  const sortie = rendu();
  const lignes = sortie.split("\n");
  // Les libellés sont RENDUS alignés sur neuf colonnes (`OK      `, `REFUSÉE `), donc le nombre
  // d'espaces qui suit varie. Une première version exigeait deux espaces : elle ne reconnaissait
  // qu'ORPHELINE, seul libellé long de neuf caractères. Le cas qui compte les verdicts l'a dit tout
  // de suite — sans lui, le cas suivant aurait vérifié l'étiquette sur UNE ligne sur dix et serait
  // passé au vert.
  const VERDICT = /^ {2}(OK|REFUSÉE|ORPHELINE|PÉRIMÉE|SANS PAGE) +\S/u;

  test("le rapport porte bien un verdict par annonce déclarée — sinon ce cas ne mesure rien", () => {
    expect(lignes.filter((l) => VERDICT.test(l)).length).toBe(ANNONCES.length);
  });

  test("l'étiquette suit CHAQUE verdict, ORPHELINE comprise", () => {
    // ORPHELINE n'a pas de ligne « manifeste : » — aucune capacité ne lui répond — et c'est
    // justement le verdict qui a basculé entre les deux épinglages. L'étiquette doit donc tenir sur
    // une ligne qui s'imprime toujours, pas sur celle que le manifeste alimente.
    const sans: string[] = [];
    lignes.forEach((ligne, i) => {
      if (!VERDICT.test(ligne)) return;
      if (!(lignes[i + 1] ?? "").includes(`contre   : ${etiquette}`)) sans.push(ligne.trim());
    });
    expect(sans, "des verdicts rendus ne disent pas contre quel épinglage ils valent").toEqual([]);
  });

  test("l'en-tête et le récapitulatif la portent aussi", () => {
    expect(sortie).toContain(`épinglage : ${etiquette}`);
    expect(sortie).toContain(`contre l'épinglage                 ${etiquette}`);
  });
});
