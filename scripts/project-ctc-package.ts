/**
 * Produit la PROJECTION PUBLIABLE d'un paquet CTC reçu.
 *
 * ## Pourquoi ce script existe
 *
 * Le 03/12/2026 j'ai commité les six fichiers bruts d'un paquet CTC dans `textos-site`, qui est un
 * dépôt **public**, par un `git add -A` dans le commit même dont le message annonçait que je
 * retirais les références internes **du rendu**. Mesuré sur la branche : 33 empreintes sha256,
 * 3 sha1, 17 jetons hexadécimaux courts et une occurrence du nom du dépôt privé. Et
 * `content-document.json` portait en clair les cinq titres de sources que la page, elle, masquait.
 *
 * **Une protection du rendu ne protège pas les fichiers d'un dépôt public.** La règle du site ne
 * parlait que du DOM et du JSON-LD ; son périmètre s'arrêtait avant le danger.
 *
 * ## Ce que la projection garde, et ce qu'elle refuse
 *
 * Elle garde EXACTEMENT ce que la page de revue rend : les deux verdicts de garde avec leurs
 * remarques, le canal de publication, le verdict TruthCheck, la conformité CMO v2, le fait qu'une
 * version produit est épinglée (un booléen, jamais la valeur), les références de preuves et le
 * document de l'article avec ses titres de sources retirés.
 *
 * Elle refuse toute empreinte — sha256, sha1, hash de plan, de prompt, de réponse ou de figure —
 * et le nom du dépôt privé. Le paquet de preuve complet reste du côté privé ; c'est là que se
 * vérifie la correspondance, en rejouant ce script et en comparant à la projection publiée.
 *
 * ## Ce que la projection NE FAIT PAS
 *
 * Elle n'efface rien. Les six fichiers bruts restent dans l'historique de la branche, qui est
 * public. Les retirer de l'historique est un geste sortant qui appartient à Marc.
 *
 * Usage : `pnpm tsx scripts/project-ctc-package.ts <dossier-du-paquet> <nom-du-run>`
 *
 * Le nom du run est DONNÉ, jamais déduit du nom du dossier : rejouer la projection depuis une
 * copie du paquet rangée ailleurs doit redonner le même octet. Mesuré : avec le nom dérivé du
 * chemin, une reproduction depuis un autre dossier différait sur ce seul champ — la
 * correspondance dépendait de l'endroit, pas du contenu.
 */
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const RETENU = "Title withheld from this page";

function lire(dossier: string, nom: string): Record<string, unknown> {
  return JSON.parse(readFileSync(path.join(dossier, nom), "utf8")) as Record<string, unknown>;
}

/** Les remarques d'une garde : code, sévérité, sujet, message. Rien d'autre. */
function remarques(brut: unknown): unknown[] {
  if (!Array.isArray(brut)) return [];
  return brut.map((f) => {
    const o = f as Record<string, unknown>;
    return {
      code: String(o.code ?? "—"),
      severity: String(o.severity ?? "—"),
      subject: o.subject === null || o.subject === undefined ? null : String(o.subject),
      message: String(o.message ?? ""),
    };
  });
}

/** Les quatre objets du paquet dont la projection est tirée. */
export interface PaquetRecu {
  readonly document: Record<string, unknown>;
  readonly revue: Record<string, unknown>;
  readonly recu: Record<string, unknown>;
  readonly seconde: Record<string, unknown>;
}

/**
 * LA PROJECTION, comme fonction pure — pour qu'un test l'exerce sans le paquet privé.
 *
 * Propriété que `tests/ctc-projection.test.ts` verrouille : par rapport au document reçu, le
 * document projeté ne diffère QUE sur les titres des blocs `source` et sur
 * `provenance.sourceEvidenceDigest`. Rien d'autre ne bouge — ni la prose, ni la ponctuation, ni
 * une espace. Une projection qui changerait autre chose ferait plus que ce qu'elle annonce, et la
 * dérive entrerait sans se voir.
 */
export function projeter(paquet: PaquetRecu, run: string): Record<string, unknown> {
  const { document, revue, recu, seconde } = paquet;

  const qualite = (revue.editorialQuality ?? {}) as Record<string, unknown>;

  // Les titres de sources sortent du DOCUMENT, pas seulement du rendu.
  const body = (document.body as { kind: string; data?: Record<string, unknown> }[]).map((b) => {
    if (b.kind !== "source" || typeof b.data?.title !== "string") return b;
    const ref = typeof b.data.ref === "string" && b.data.ref !== "" ? ` (${b.data.ref})` : "";
    return { ...b, data: { ...b.data, title: `${RETENU}${ref}` } };
  });

  // `provenance.sourceEvidenceDigest` est une empreinte sha256 des preuves : elle sort.
  // Le `src` de la figure, lui, RESTE : c'est le chemin d'un fichier servi sous `public/`, que tout
  // visiteur de la page voit dans son navigateur. Son nom porte une empreinte, mais cette empreinte
  // est déjà publique par construction — la retirer casserait la figure sans rien protéger.
  const provenance = { ...(document.provenance as Record<string, unknown>) };
  delete provenance.sourceEvidenceDigest;

  const projection = {
    projectionVersion: 1,
    avertissement:
      "Projection publiable d'un paquet CTC. Les empreintes, le nom du dépôt privé et les titres " +
      "de sources internes sont retenus du côté privé. Ce fichier ne prouve pas la réception des " +
      "octets : cette preuve est dans le paquet complet, qui n'est pas publié.",
    run,
    document: { ...document, provenance, body },
    gardeDuRecu: {
      gateVersion: String(qualite.gateVersion ?? "—"),
      contract: qualite.contract === undefined ? null : String(qualite.contract),
      scope: qualite.scope === undefined ? null : String(qualite.scope),
      verdict: String(qualite.verdict ?? "—"),
      findings: remarques(qualite.findings),
    },
    gardeSeconde: {
      gateVersion: String(seconde.gateVersion ?? "—"),
      contract: seconde.contract === undefined ? null : String(seconde.contract),
      scope: seconde.scope === undefined ? null : String(seconde.scope),
      verdict: String(seconde.verdict ?? "—"),
      roleBasis: seconde.roleBasis === undefined ? null : String(seconde.roleBasis),
      role: seconde.role === undefined ? null : String(seconde.role),
      findings: remarques(seconde.findings),
    },
    truthCheckVerdict: String(recu.truthCheckVerdict ?? "—"),
    cmoV2Passed: Boolean((recu.cmoV2 as Record<string, unknown> | undefined)?.passed),
    publicationChannel: String(recu.publicationChannel ?? "—"),
    // BOOLÉEN, jamais la valeur : « une version produit est épinglée » est ce que la page dit.
    canonicalProductShaPresent:
      typeof recu.canonicalProductSha === "string" && recu.canonicalProductSha.length > 0,
    sources: (Array.isArray(revue.sources) ? revue.sources : []).map((s) => ({
      ref: String((s as Record<string, unknown>).ref ?? "—"),
    })),
  };

  return projection;
}

function main(): void {
  const dossier = process.argv[2];
  const run = process.argv[3];
  if (dossier === undefined || run === undefined) {
    throw new Error("Usage : project-ctc-package.ts <dossier-du-paquet> <nom-du-run>");
  }
  const projection = projeter(
    {
      document: lire(dossier, "content-document.json"),
      revue: lire(dossier, "article-review.json"),
      recu: lire(dossier, "receipt.json"),
      seconde: lire(dossier, "editorial-quality.json"),
    },
    run,
  );
  const sortie = path.join(dossier, "projection.json");
  writeFileSync(sortie, `${JSON.stringify(projection, null, 2)}\n`, "utf8");
  console.log(`projection écrite : ${sortie}`);
}

// Ce module est AUSSI importé par son test, qui exerce `projeter` sans paquet privé. Sans ce
// garde, l'import exécutait `main()` et le test échouait avant d'avoir rien mesuré.
if (process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main();
}
