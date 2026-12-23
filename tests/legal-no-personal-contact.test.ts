// AUCUNE COORDONNÉE PERSONNELLE DANS LES PAGES LÉGALES, NI DANS CE QUI EST SERVI.
//
// C'est arrivé deux fois dans la même journée. Cette garde existe pour qu'il n'y ait pas de
// troisième fois.
//
// ## Elle ne contient aucune donnée personnelle, et c'est une exigence de sa conception
//
// Les motifs sont construits par FORME — forme d'une adresse de courriel, forme d'un code postal —
// jamais par la chaîne cherchée. Écrire la valeur dans le test la publierait dans ce dépôt public
// exactement comme le fichier qu'elle contrôle : **un contrôle qui expose ce qu'il protège ne
// protège rien.** C'est la faute que j'ai commise le 03/12 en transcrivant un motif de `grep` dans
// deux fiches. La valeur de preuve est le COMPTE.
//
// ## Pourquoi le contrôle porte sur le DOMAINE et jamais sur la partie locale
//
// Une page légale a besoin d'une adresse de contact réelle : interdire toute adresse serait
// interdire la page. Ce qui identifie une personne, c'est la PARTIE LOCALE ; le domaine, lui, est
// public — il est déjà dans le texte légal, et le nommer ici n'expose rien. La garde compare donc
// l'ENSEMBLE des domaines présents à une liste déclarée, et ne lit, n'affiche et ne stocke jamais
// une partie locale.
//
// LIMITE, nommée plutôt que tue : une adresse personnelle sur le domaine de l'organisation
// passerait. Aucun contrôle mécanique ne distingue « contact@ » de l'adresse privée de quelqu'un sur
// le même domaine. Ce que cette garde attrape, c'est l'adresse chez un fournisseur grand public —
// la forme qu'avait l'incident réel.

import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, test } from "vitest";

const RACINE = process.cwd();
const LEGAL = path.join(RACINE, "legal");
const OUT = path.join(RACINE, "out");

/** Forme d'une adresse de courriel. Construite, jamais une valeur. */
const COURRIEL = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;
/** Forme d'un code postal français : cinq chiffres isolés. */
const CODE_POSTAL = /(?<!\d)\d{5}(?!\d)/g;

/**
 * Les SEULS domaines de courriel autorisés dans les pages légales.
 *
 * C'est un PIN, pas une politique : la liste enregistre une décision prise. Le jour où les
 * coordonnées professionnelles changent de domaine, ce test échoue et quelqu'un revient ici —
 * c'est le but. Une liste permissive accepterait silencieusement la prochaine adresse.
 *
 * `example.*` et `invalid` sont réservés à la documentation (RFC 2606) : une adresse d'exemple dans
 * un document est licite.
 */
/**
 * MESURÉ le 03/12/2026 par DNS-sur-HTTPS, avec `gmail.com` comme TÉMOIN pour vérifier
 * l'instrument avant la chose mesurée :
 *
 *     gmail.com  MX  NOERROR  5 réponses   <- l'instrument voit les MX
 *     textos.io  MX  NOERROR  0 réponse    <- aucun MX
 *     textos.io  A   NOERROR  1 réponse    (répartiteur web)
 *     textos.xyz     NXDOMAIN              <- n'existe pas
 *
 * Le résolveur de nos conteneurs ne répond QU'AUX enregistrements A : il rend `ENODATA` sur MX
 * pour `gmail.com` comme pour n'importe quoi. Une conclusion « aucun MX » tirée de là ne porte
 * pas sur le domaine — c'est l'erreur qui a failli faire publier une adresse morte.
 *
 * Conséquence : AUCUN domaine réel n'est autorisé ici, parce qu'aucun n'est établi comme recevant
 * du courrier. Il ne reste que les domaines réservés à la documentation (RFC 2606). Le jour où un
 * domaine recevant du courrier est décidé, il s'ajoute ICI, et ce test force ce passage.
 */
/**
 * `pageverb.com` AJOUTÉ LE 23/12/2026 — le passage que le commentaire ci-dessus annonçait.
 *
 * Remesuré ici, pas repris d'un relevé : `dns.google` rend 3 MX chez OVH, `AD=true`, avec
 * `gmail.com` (5 MX) comme témoin de l'instrument et `textos.io` (0 MX) comme contrôle négatif,
 * qui concorde avec le relevé du 03/12 ci-dessus. Le détail vit dans `lib/legal/coordonnees.ts`.
 *
 * CE PIN PORTE SUR LE DOMAINE, et c'est tout ce qu'un MX établit. Que la boîte `contact@` reçoive
 * et réponde reste non vérifié, et c'est la condition que Marc a posée à toute AFFIRMATION DE
 * DISPONIBILITÉ — pas à l'écriture de l'adresse.
 */
const DOMAINES_AUTORISES = ["example.com", "example.org", "example.net", "invalid", "pageverb.com"];

function fichiersDe(racine: string, extensions: readonly string[]): string[] {
  if (!existsSync(racine)) return [];
  return readdirSync(racine).flatMap((entree) => {
    const complet = path.join(racine, entree);
    if (statSync(complet).isDirectory()) return fichiersDe(complet, extensions);
    return extensions.some((e) => complet.endsWith(e)) ? [complet] : [];
  });
}

/** Les domaines distincts des adresses d'un texte. JAMAIS les parties locales. */
function domainesDe(contenu: string): string[] {
  const domaines = (contenu.match(COURRIEL) ?? []).map((a) => a.slice(a.indexOf("@") + 1).toLowerCase());
  return [...new Set(domaines)].sort();
}

function domainesNonAutorises(contenu: string): string[] {
  return domainesDe(contenu).filter(
    (d) => !DOMAINES_AUTORISES.some((a) => d === a || d.endsWith(`.${a}`)),
  );
}

describe("les pages légales ne portent aucune coordonnée personnelle", () => {
  const fichiers = fichiersDe(LEGAL, [".md", ".mdx", ".txt", ".html"]);

  test("legal/ contient bien des documents — sinon cette garde ne garde rien", () => {
    expect(fichiers.length).toBeGreaterThan(0);
  });

  test("DÉCISIF : aucun domaine de courriel hors de la liste déclarée", () => {
    for (const fichier of fichiers) {
      const hors = domainesNonAutorises(readFileSync(fichier, "utf8"));
      expect(hors, `${path.relative(RACINE, fichier)} : domaine(s) non déclaré(s) → ${hors.join(", ")}`).toEqual([]);
    }
  });

  test("le code postal restant est EXACTEMENT celui d'une décision en attente", () => {
    // PIN, pas approbation. Une seule séquence de cinq chiffres subsiste dans `legal/` : le code
    // postal de la clause d'identification de l'Éditeur. Retirer l'établissement d'une page légale
    // est une DÉCISION DE PUBLICATION, qui n'appartient pas à cette garde — elle ne l'efface donc
    // pas et ne prétend pas que tout est propre.
    //
    // Ce que le pin fait quand même : il refuse toute adresse SUPPLÉMENTAIRE, et il force la mise à
    // jour de ce test le jour où la décision est rendue. Un `toBeLessThanOrEqual` accepterait le
    // statu quo en silence ; `toBe` oblige à revenir ici.
    //
    // PORTÉE LIMITÉE À `legal/` À DESSEIN : « cinq chiffres isolés » a de vrais faux positifs — un
    // nombre de caractères, une année, un identifiant. Mesuré : une fiche de ce dépôt en contenait
    // un. Étendue au dépôt, la garde serait bruyante, donc désactivée, donc inutile.
    const total = fichiers.reduce(
      (somme, fichier) => somme + (readFileSync(fichier, "utf8").match(CODE_POSTAL) ?? []).length,
      0,
    );
    expect(total, `séquences de 5 chiffres dans legal/ : ${total}`).toBe(1);
  });
});

describe("ce qui est SERVI n'en porte pas davantage", () => {
  // Convention de tests/a2r-exact-render-parity.test.ts:7 — si `out/` manque, le test ÉCHOUE
  // explicitement. Une garantie sur le rendu qui s'ignore faute de construction ne garantit rien.
  function exigeExport(): void {
    if (!existsSync(OUT)) {
      throw new Error(
        "Cette garantie porte sur l'EXPORT et out/ est absent : elle n'a RIEN mesuré. " +
          "Lancez `pnpm verify:a3r`, qui construit avant de mesurer.",
      );
    }
  }

  test("DÉCISIF : aucun domaine de courriel non déclaré dans l'export", () => {
    exigeExport();
    // `legal/cgv.md` est rendu par une page ET figé dans une charge RSC `.txt` : corriger le
    // markdown sans regarder l'export ne corrigerait rien. D'où le balayage de tout `out/`.
    const servis = fichiersDe(OUT, [".html", ".txt", ".json"]);
    expect(servis.length).toBeGreaterThan(0);
    const porteurs: string[] = [];
    for (const fichier of servis) {
      const hors = domainesNonAutorises(readFileSync(fichier, "utf8"));
      if (hors.length > 0) porteurs.push(`${path.relative(OUT, fichier)} → ${hors.join(", ")}`);
    }
    expect(porteurs, `fichiers servis portant un domaine non déclaré : ${porteurs.join(" · ")}`).toEqual([]);
  });
});
