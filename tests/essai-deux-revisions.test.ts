// L'ESSAI DES DEUX RÉVISIONS.
//
// Le geste : livrer deux versions du même article dans l'ordre inverse de leur
// production, et exiger que le site montre la bonne et refuse l'ancienne.
//
// Pourquoi ce geste et pas un affichage correct avec une seule révision
// --------------------------------------------------------------------
// La sélection était `entries.find((e) => e.slug === slug)` — le premier document dont le
// slug correspond, dans l'ordre alphabétique des fichiers. Avec une seule révision,
// « montrer la bonne » et « montrer la première trouvée » donnent le MÊME écran : aucune
// observation ne les distingue. On ne retire donc rien ; on casse délibérément l'ordre, et
// on exige que le rendu le voie. La section E le mesure en contraste : le même corpus,
// l'ancien comportement, et l'ancienne révision qui passe.
//
// Ce que l'essai ne pouvait pas faire sans deux pièces posées d'abord
// ------------------------------------------------------------------
// 1. Il fallait un signal qui DIFFÈRE entre les deux révisions. `revisionNumber` vaut 0
//    partout et n'atteint le HTML que derrière un CTA ; la signature de composition est
//    aveugle quand les identifiants de blocs sont portés par l'entrée. D'où
//    `renderedSurfaceDigest` (tests/condense-surface-rendue.test.ts).
// 2. Il fallait fabriquer le sujet : mesure faite, le corpus porte 12 documents et AUCUN
//    slug en double. Le défaut était possible, pas réalisé.

import { describe, expect, it } from "vitest";

import { RevisionAmbigueError, RevisionIncoherenteError, choisirRevisions, seDeclareRemplace } from "@/lib/content-surface-engine/site-integration/insights-catalog";
import { loadManagedCorpus } from "@/lib/content-surface-engine/conformance/corpus-loader";
import { resolveContentSurface } from "@/lib/content-surface-engine/composition/resolve-content-surface";
import { jsonCanonique, renderedSurfaceDigest } from "@/lib/content-surface-engine/renderer/rendered-surface-digest";
import { textosArticleReferencePolicy } from "@/lib/content-surface-engine/surface-policy";
import type { ContentDocument } from "@/lib/content-surface-engine/contract/content-document";

const SLUG = "essai-deux-revisions";
const ID_R1 = `textos-insight:${SLUG}@r1`;
const ID_R2 = `textos-insight:${SLUG}@r2`;

/**
 * Fabrique une révision à partir d'un document réel du corpus — ainsi le document reste
 * valide au regard du schéma et résoluble par la politique, et l'essai ne mesure pas une
 * fabrication approximative.
 */
function fabriquerRevision(opts: {
  documentId: string;
  texte: string;
  revisionNumber: number;
  remplacePar?: string;
}): ContentDocument {
  const base = loadManagedCorpus()[0];
  expect(base, "le corpus doit porter au moins un document").toBeDefined();
  const revision = structuredClone(base!) as ContentDocument;

  (revision.identity as { slug: string }).slug = SLUG;
  (revision.identity as { documentId: string }).documentId = opts.documentId;
  (revision.seo as { canonicalPath?: string }).canonicalPath = `/insights/${SLUG}`;

  const i = revision.body.findIndex((b) => b.kind === "paragraph");
  expect(i, "le document de base doit porter un paragraphe").toBeGreaterThanOrEqual(0);
  (revision.body[i] as unknown as { data: { mdast: { children: unknown[] } } }).data.mdast.children =
    [{ type: "text", value: opts.texte }];

  (revision.lifecycle as { revisionNumber?: number }).revisionNumber = opts.revisionNumber;
  if (opts.remplacePar !== undefined) {
    (revision.lifecycle as { supersededBy?: string }).supersededBy = opts.remplacePar;
  }
  return revision;
}

/** La révision 1, produite en premier, et qui se déclare remplacée par la 2. */
function revisionAncienne(): ContentDocument {
  return fabriquerRevision({
    documentId: ID_R1,
    texte: "ANCIEN TEXTE : cette revision a ete remplacee.",
    revisionNumber: 1,
    remplacePar: ID_R2,
  });
}

/** La révision 2, produite ensuite, et qui ne se déclare pas remplacée. */
function revisionCourante(): ContentDocument {
  return fabriquerRevision({
    documentId: ID_R2,
    texte: "NOUVEAU TEXTE : cette revision est la courante.",
    revisionNumber: 2,
  });
}

function condense(document: ContentDocument): string {
  return renderedSurfaceDigest(resolveContentSurface(document, textosArticleReferencePolicy));
}

describe("A — l'instrument, avant l'essai", () => {
  it("les deux révisions portent le même slug et des condensés différents", () => {
    // Sans ceci, l'essai pourrait « réussir » parce que les deux révisions sont en fait
    // le même document, ou parce que rien ne les distingue à l'écran.
    const r1 = revisionAncienne();
    const r2 = revisionCourante();
    expect(r1.identity.slug).toBe(r2.identity.slug);
    expect(r1.identity.documentId).not.toBe(r2.identity.documentId);
    expect(condense(r1)).not.toBe(condense(r2));
  });

  it("une seule des deux se déclare remplacée", () => {
    expect(seDeclareRemplace(revisionAncienne())).toBe(true);
    expect(seDeclareRemplace(revisionCourante())).toBe(false);
  });

  it("le corpus réel ne porte aucun slug en double — le sujet est bien fabriqué", () => {
    const slugs = loadManagedCorpus().map((d) => d.identity.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
  });
});

describe("B — l'essai : livrées dans l'ordre inverse de leur production", () => {
  it("le site retient la révision courante quand l'ANCIENNE est livrée en premier", () => {
    // L'ordre inverse de la production : r1 d'abord. C'est l'ordre que produisait
    // `loadManagedCorpus` en triant par nom de fichier.
    const retenus = choisirRevisions([revisionAncienne(), revisionCourante()]);
    expect(retenus).toHaveLength(1);
    expect(retenus[0]!.identity.documentId).toBe(ID_R2);
  });

  it("et la même chose dans l'ordre de production — l'ordre n'est pas consulté", () => {
    const retenus = choisirRevisions([revisionCourante(), revisionAncienne()]);
    expect(retenus).toHaveLength(1);
    expect(retenus[0]!.identity.documentId).toBe(ID_R2);
  });

  it("la page montrerait le condensé de la courante, pas celui de l'ancienne", () => {
    // Le lien entre la sélection et ce que le visiteur voit : ce qui est retenu est ce
    // dont le condensé sera émis sur la page.
    const retenu = choisirRevisions([revisionAncienne(), revisionCourante()])[0]!;
    expect(condense(retenu)).toBe(condense(revisionCourante()));
    expect(condense(retenu)).not.toBe(condense(revisionAncienne()));
  });
});

describe("C — l'ancienne est refusée, et non simplement non retenue", () => {
  it("l'ancienne révision n'apparaît dans aucune entrée retenue", () => {
    const retenus = choisirRevisions([revisionAncienne(), revisionCourante()]);
    expect(retenus.map((d) => d.identity.documentId)).not.toContain(ID_R1);
  });

  it("le texte de l'ancienne n'entre pas dans la matière de ce qui est retenu", () => {
    const retenu = choisirRevisions([revisionAncienne(), revisionCourante()])[0]!;
    const rendu = JSON.stringify(
      resolveContentSurface(retenu, textosArticleReferencePolicy).blocks,
    );
    expect(rendu).toContain("NOUVEAU TEXTE");
    expect(rendu).not.toContain("ANCIEN TEXTE");
  });

  it("un slug dont le corpus ne garde QUE la révision remplacée est refusé", () => {
    // Le successeur n'est pas livré : servir l'ancienne serait servir un texte dont
    // l'auteur dit lui-même qu'il est périmé.
    expect(() => choisirRevisions([revisionAncienne()])).toThrow(RevisionAmbigueError);
  });
});

describe("D — l'ambiguïté est refusée à la construction, jamais tranchée en silence", () => {
  it("deux révisions dont aucune ne se déclare remplacée : refus", () => {
    const a = fabriquerRevision({ documentId: ID_R1, texte: "A", revisionNumber: 1 });
    const b = fabriquerRevision({ documentId: ID_R2, texte: "B", revisionNumber: 2 });
    expect(() => choisirRevisions([a, b])).toThrow(RevisionAmbigueError);
  });

  it("le refus nomme le slug et dit ce qu'il faudrait pour décider", () => {
    const a = fabriquerRevision({ documentId: ID_R1, texte: "A", revisionNumber: 1 });
    const b = fabriquerRevision({ documentId: ID_R2, texte: "B", revisionNumber: 2 });
    try {
      choisirRevisions([a, b]);
      expect.unreachable("la sélection devait refuser");
    } catch (err) {
      const message = (err as Error).message;
      expect(message).toContain(SLUG);
      expect(message).toContain("supersededBy");
      expect(message).toContain(ID_R1);
      expect(message).toContain(ID_R2);
    }
  });

  it("un numéro de révision plus élevé ne suffit PAS à décider", () => {
    // Décision de conception, énoncée ici pour qu'on ne la « rétablisse » pas par
    // inadvertance : `revisionNumber` vaut 0 sur les douze documents du corpus et le
    // contrat REST de lecture d'article ne porte aucun champ de révision. S'appuyer
    // dessus donnerait un ordre qui a l'air de fonctionner tant que personne ne livre
    // deux documents à 0. Le site exige une déclaration, pas un numéro.
    const a = fabriquerRevision({ documentId: ID_R1, texte: "A", revisionNumber: 1 });
    const b = fabriquerRevision({ documentId: ID_R2, texte: "B", revisionNumber: 99 });
    expect(() => choisirRevisions([a, b])).toThrow(RevisionAmbigueError);
  });

  it("le corpus réel passe la sélection sans refus", () => {
    // Témoin négatif : la règle ne doit pas refuser ce qui est légitime aujourd'hui.
    const corpus = loadManagedCorpus();
    expect(choisirRevisions(corpus)).toHaveLength(corpus.length);
  });
});

describe("E — contraste : l'ancien comportement laisse passer l'ancienne révision", () => {
  it("un premier-trouvé sur le même corpus retient la révision périmée", () => {
    // C'est la mesure qui donne son sens à l'essai : sans elle, la section B pourrait
    // être verte par construction et non parce que quelque chose a été réparé.
    const livraison = [revisionAncienne(), revisionCourante()];
    const premierTrouve = livraison.find((d) => d.identity.slug === SLUG);
    expect(premierTrouve!.identity.documentId).toBe(ID_R1);

    const retenuParLaRegle = choisirRevisions(livraison)[0]!;
    expect(retenuParLaRegle.identity.documentId).toBe(ID_R2);
    expect(condense(premierTrouve!)).not.toBe(condense(retenuParLaRegle));
  });
});

// ── F — LE REJOUAGE ─────────────────────────────────────────────────────────────────────────────
//
// Quatrième exigence des tests de réception. MESURÉ le 12/12/2026, avant le correctif : livrer deux
// fois la révision courante — même `documentId`, clones identiques — faisait lever
// `RevisionAmbigueError` avec « 2 documents sur 2 ne se déclarent pas remplacés », et conseillait de
// marquer « la révision périmée ». Conseil IMPOSSIBLE À SUIVRE : il n'y a pas de périmée.
//
// La règle comptait des DOCUMENTS là où elle devait compter des RÉVISIONS. Deux copies d'une
// révision sont une révision.

describe("F — le rejouage : une révision livrée deux fois reste une révision", () => {
  it("l'instrument : deux livraisons de la même révision sont égales à la clé près", () => {
    // Sans ceci, le repliage pourrait « réussir » parce que les deux objets sont le même en
    // mémoire, et non parce que leur contenu est identique.
    const a = revisionCourante();
    const b = revisionCourante();
    expect(a).not.toBe(b);
    expect(jsonCanonique(a)).toBe(jsonCanonique(b));
  });

  it("la courante livrée deux fois : une seule retenue, et c'est elle", () => {
    const retenus = choisirRevisions([revisionCourante(), revisionCourante()]);
    expect(retenus).toHaveLength(1);
    expect(retenus[0]!.identity.documentId).toBe(ID_R2);
  });

  it("REJOUER LA LIVRAISON ENTIÈRE donne le même résultat que la livrer une fois", () => {
    // C'est l'idempotence, énoncée comme une ÉGALITÉ DE RÉSULTATS et non comme une absence
    // d'erreur : un rejouage qui ne lèverait pas mais retiendrait autre chose serait pire qu'un
    // rejouage refusé.
    const uneFois = choisirRevisions([revisionCourante(), revisionAncienne()]);
    const deuxFois = choisirRevisions([
      revisionCourante(), revisionAncienne(), revisionCourante(), revisionAncienne(),
    ]);
    expect(deuxFois.map((d) => d.identity.documentId)).toEqual(uneFois.map((d) => d.identity.documentId));
    expect(deuxFois).toHaveLength(1);
  });

  it("et l'identité du contenu survit au rejouage : le condensé ne bouge pas", () => {
    const uneFois = choisirRevisions([revisionCourante(), revisionAncienne()]);
    const deuxFois = choisirRevisions([
      revisionCourante(), revisionAncienne(), revisionCourante(), revisionAncienne(),
    ]);
    expect(condense(deuxFois[0]!)).toBe(condense(uneFois[0]!));
  });

  it("l'ordre du rejouage est sans effet, comme celui de la livraison", () => {
    const a = choisirRevisions([revisionAncienne(), revisionCourante(), revisionAncienne()]);
    const b = choisirRevisions([revisionCourante(), revisionAncienne(), revisionCourante()]);
    expect(a[0]!.identity.documentId).toBe(ID_R2);
    expect(b[0]!.identity.documentId).toBe(ID_R2);
  });
});

describe("G — un même identifiant pour deux textes est refusé, et autrement", () => {
  /** Le documentId de la courante, mais un autre texte : l'identifiant cesse de désigner un texte. */
  function sosie(): ContentDocument {
    return fabriquerRevision({
      documentId: ID_R2,
      texte: "UN AUTRE TEXTE sous le meme identifiant de revision.",
      revisionNumber: 2,
    });
  }

  it("c'est une collision d'identité, pas une ambiguïté de révision", () => {
    // La distinction n'est pas cosmétique : `RevisionAmbigueError` conseille de marquer la
    // périmée, et ce conseil n'a aucun sens quand les deux prétendent être la MÊME révision.
    expect(() => choisirRevisions([revisionCourante(), sosie()])).toThrow(RevisionIncoherenteError);
  });

  it("son message nomme l'identifiant en cause, et ne conseille pas de marquer une périmée", () => {
    try {
      choisirRevisions([revisionCourante(), sosie()]);
      throw new Error("le refus attendu n'a pas eu lieu");
    } catch (e) {
      expect(e).toBeInstanceOf(RevisionIncoherenteError);
      const message = (e as Error).message;
      expect(message).toContain(ID_R2);
      expect(message).not.toContain("lifecycle.supersededBy");
    }
  });

  it("et la VRAIE ambiguïté de révision reste refusée par son erreur propre", () => {
    // Témoin que le repliage n'a pas fondu les deux cas en un seul : deux révisions
    // DISTINCTES dont aucune ne se déclare remplacée restent une ambiguïté.
    const concurrente = fabriquerRevision({
      documentId: "doc-r3-concurrente",
      texte: "UNE TROISIEME REVISION qui ne se declare pas remplacee.",
      revisionNumber: 3,
    });
    expect(() => choisirRevisions([revisionCourante(), concurrente])).toThrow(RevisionAmbigueError);
  });
});
