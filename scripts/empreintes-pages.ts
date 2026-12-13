// EMPREINTES COMPARABLES DE PAGES SERVIES.
//
// Pourquoi cet outil existe, et ce qu'il corrige.
//
// Comparer deux publications en hachant les octets des pages NE MARCHE PAS, et l'erreur est
// silencieuse : elle rend « tout a changé », ce qui se lit comme un verdict alors que c'est un
// artefact. MESURÉ le 12/12/2026, en construisant DEUX FOIS LA MÊME RÉFÉRENCE :
//
//   deux constructions de main, empreinte BRUTE        40/40 pages différentes
//   deux constructions de main, empreinte NORMALISÉE    0/40 pages différentes
//
// Deux causes, toutes deux sans rapport avec le contenu :
//
//   1. L'IDENTIFIANT DE CONSTRUCTION de Next, aléatoire à chaque build, inscrit dans un
//      commentaire juste après `<!DOCTYPE html>` et dans la charge du routeur :
//        construction 1 : <!DOCTYPE html><!--FJfoN3ZiGQUZKymSnDfD6-->
//        construction 2 : <!DOCTYPE html><!--flEqGTRzyuN2QhRognpqe-->
//   2. Les NOMS DE CHUNKS, qui portent une empreinte du code : un changement dans `lib/` les
//      déplace TOUS, donc un lot qui ne touche aucune page paraît toutes les toucher.
//
// Le cas 2 est précisément celui qu'on veut mesurer — un lot de moteur. Sans normalisation, la
// mesure dit le contraire de la vérité, et un GO de publication devient indemandable sur un
// artefact d'instrument.
//
// L'outil impose donc sa propre vérification : `--verifier` exige que deux manifestes de la MÊME
// référence ne diffèrent sur AUCUNE page normalisée. Un instrument qu'on n'a pas vu discriminer
// ne mesure rien.
//
// ───────────────────────────────────────────────────────────────────────────────────────────────
// SA LIMITE, MESURÉE LE 13/12/2026 — il SUR-rapporte, et c'est le bon sens de l'erreur.
//
// Sur le lot des tarifs, l'outil a rendu « 29 pages changées sur 29 ». C'est exact et trompeur si
// on s'arrête là : en comparant le contenu normalisé de deux pages SANS RAPPORT avec les tarifs —
// `privacy.html` et `legal/cgv.html` — la seule différence de contenu est le lien de pied ajouté.
// Tout le reste est la RENUMÉROTATION des références internes de la charge du routeur de Next
// (`$L8` → `$L9`, `a` → `b` …), qu'un élément de plus dans l'arbre décale en cascade.
//
// Cette charge n'est pas neutralisée, et à dessein : elle porte aussi du contenu réel, donc
// l'effacer rendrait l'outil aveugle à une différence rendue côté client. Le résultat est qu'un
// ajout d'élément partagé — une entrée de pied de page, un lien de navigation — fait rendre
// « toutes les pages » là où une seule ligne a bougé sur chacune.
//
// SUR-RAPPORTER EST LE SENS SÛR pour une décision de publication : l'outil ne cache jamais un
// changement. Mais un « 29/29 » ne vaut que lu avec sa cause. Donc : quand `comparer` rend un
// grand nombre, allez voir CE qui diffère sur une page sans rapport avec le lot, avant de
// conclure. « Toutes les pages ont changé » n'est rassurant que si l'on sait pourquoi.
// ───────────────────────────────────────────────────────────────────────────────────────────────
//
// Usage :
//   tsx scripts/empreintes-pages.ts relever <sortie.json>
//   tsx scripts/empreintes-pages.ts comparer <avant.json> <apres.json>
//   tsx scripts/empreintes-pages.ts verifier <ref-1.json> <ref-2.json>

import { createHash } from "node:crypto";
import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import path from "node:path";

const RACINE_EXPORT = "out";
const CHEMIN_BUILD_ID = path.join(".next", "BUILD_ID");

export interface Manifeste {
  /** Haché sur les octets tels quels — change à chaque construction, gardé pour mémoire. */
  brut: Record<string, string>;
  /** Haché après neutralisation de l'identifiant de construction et des noms de chunks. */
  normalise: Record<string, string>;
  identifiantConstruction: string | null;
  pages: number;
}

function pagesExportees(racine: string): string[] {
  const trouvees: string[] = [];
  const descendre = (dossier: string) => {
    for (const e of readdirSync(dossier, { withFileTypes: true })) {
      const p = path.join(dossier, e.name);
      if (e.isDirectory()) descendre(p);
      else if (e.name.endsWith(".html")) trouvees.push(p);
    }
  };
  if (existsSync(racine)) descendre(racine);
  return trouvees.sort();
}

export function normaliser(html: string, identifiantConstruction: string | null): string {
  let n = html;
  if (identifiantConstruction) {
    n = n.split(identifiantConstruction).join("IDENTIFIANT-DE-CONSTRUCTION");
  }
  // Le commentaire de tête porte l'identifiant même quand `.next/BUILD_ID` est absent.
  n = n.replace(/^(<!DOCTYPE html>)<!--[^>]*-->/i, "$1");
  n = n.replace(/\/_next\/static\/[A-Za-z0-9_\-/.]+/g, "/_next/CHUNK");
  return n;
}

function hacher(s: string): string {
  return createHash("sha256").update(s).digest("hex").slice(0, 16);
}

export function relever(racine = RACINE_EXPORT): Manifeste {
  const identifiantConstruction = existsSync(CHEMIN_BUILD_ID)
    ? readFileSync(CHEMIN_BUILD_ID, "utf-8").trim()
    : null;
  const brut: Record<string, string> = {};
  const normalise: Record<string, string> = {};
  for (const p of pagesExportees(racine)) {
    const html = readFileSync(p, "utf-8");
    const cle = path.relative(racine, p);
    brut[cle] = hacher(html);
    normalise[cle] = hacher(normaliser(html, identifiantConstruction));
  }
  return { brut, normalise, identifiantConstruction, pages: Object.keys(brut).length };
}

export interface Comparaison {
  ajoutees: string[];
  retirees: string[];
  changees: string[];
  communes: number;
}

export function comparer(avant: Manifeste, apres: Manifeste): Comparaison {
  const a = avant.normalise;
  const b = apres.normalise;
  const clesA = new Set(Object.keys(a));
  const clesB = new Set(Object.keys(b));
  const communes = [...clesA].filter((k) => clesB.has(k));
  return {
    ajoutees: [...clesB].filter((k) => !clesA.has(k)).sort(),
    retirees: [...clesA].filter((k) => !clesB.has(k)).sort(),
    changees: communes.filter((k) => a[k] !== b[k]).sort(),
    communes: communes.length,
  };
}

function lire(f: string): Manifeste {
  return JSON.parse(readFileSync(f, "utf-8")) as Manifeste;
}

function principal(): number {
  const [commande, ...args] = process.argv.slice(2);

  if (commande === "relever") {
    const sortie = args[0];
    if (!sortie) {
      console.error("usage: relever <sortie.json>");
      return 2;
    }
    const m = relever();
    if (m.pages === 0) {
      console.error(
        `❌ aucune page dans ${RACINE_EXPORT}/ — construire avant de relever, sinon ` +
          `la comparaison portera sur le vide et le dira « identique ».`,
      );
      return 2;
    }
    writeFileSync(sortie, JSON.stringify(m, null, 1));
    console.log(
      `✅ ${m.pages} pages relevées → ${sortie} ` +
        `(identifiant de construction : ${m.identifiantConstruction ?? "absent"})`,
    );
    return 0;
  }

  if (commande === "comparer" || commande === "verifier") {
    const [fa, fb] = args;
    if (!fa || !fb) {
      console.error(`usage: ${commande} <a.json> <b.json>`);
      return 2;
    }
    const avant = lire(fa);
    const apres = lire(fb);
    const c = comparer(avant, apres);

    if (commande === "verifier") {
      // Les deux manifestes viennent de la MÊME référence : toute différence est un défaut de
      // l'instrument, pas du contenu.
      const bruteDiff = Object.keys(avant.brut).filter(
        (k) => avant.brut[k] !== apres.brut[k],
      ).length;
      console.log(`  empreinte brute       : ${bruteDiff}/${c.communes} pages différentes`);
      console.log(`  empreinte normalisée  : ${c.changees.length}/${c.communes} pages différentes`);
      if (c.ajoutees.length || c.retirees.length) {
        console.error("❌ les deux relevés ne portent pas sur le même ensemble de pages");
        return 1;
      }
      if (c.changees.length > 0) {
        console.error(
          `❌ L'INSTRUMENT NE DISCRIMINE PAS : ${c.changees.length} pages diffèrent entre deux ` +
            `constructions de la même référence. Une comparaison faite avec lui dirait « tout a ` +
            `changé » et ce serait un artefact. Pages : ${c.changees.slice(0, 5).join(", ")}`,
        );
        return 1;
      }
      if (bruteDiff === 0) {
        console.error(
          "❌ TÉMOIN VIDE : l'empreinte brute ne diffère pas non plus, donc ce relevé ne prouve " +
            "rien — les deux manifestes viennent probablement de la MÊME construction.",
        );
        return 1;
      }
      console.log("✅ instrument vérifié : il neutralise la construction et discrimine le contenu.");
      return 0;
    }

    console.log(`  pages avant / après : ${avant.pages} / ${apres.pages}`);
    console.log(`  ajoutées : ${c.ajoutees.length}`);
    for (const p of c.ajoutees) console.log(`      + ${p}`);
    console.log(`  retirées : ${c.retirees.length}`);
    for (const p of c.retirees) console.log(`      - ${p}`);
    console.log(`  CHANGÉES : ${c.changees.length}`);
    for (const p of c.changees) console.log(`      ~ ${p}`);
    return 0;
  }

  console.error(
    "usage: tsx scripts/empreintes-pages.ts relever|comparer|verifier …\n" +
      "  relever  <sortie.json>          relève l'export courant\n" +
      "  comparer <avant.json> <apres.json>   différence de contenu entre deux publications\n" +
      "  verifier <ref1.json> <ref2.json>     deux relevés de la MÊME référence : 0 attendu",
  );
  return 2;
}

if (process.argv[1]?.endsWith("empreintes-pages.ts")) {
  process.exit(principal());
}
