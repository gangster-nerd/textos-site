// Le condensé de surface rendue : ce que la page calcule sur ce qu'elle rend.
//
// La section D est celle qui compte. Les sections B et C resteraient vertes le jour où
// quelqu'un « optimiserait » le condensé en lisant une valeur que l'entrée déclare —
// identifiants de blocs, `revisionNumber`, signature de composition. C'est exactement
// par là que la rédaction opérateur est passée. D rougit dans ce cas, et elle est
// construite sur le cas réel : un document dont les identifiants de blocs sont portés
// par l'entrée et non recalculés (les paquets CTC sont dans ce cas).

import { describe, expect, it } from "vitest";

import {
  RENDERED_DIGEST_VERSION,
  matiereDuCondense,
  renderedSurfaceDigest,
} from "@/lib/content-surface-engine/renderer/rendered-surface-digest";
import { resolveContentSurface } from "@/lib/content-surface-engine/composition/resolve-content-surface";
import { textosArticleReferencePolicy } from "@/lib/content-surface-engine/surface-policy";
import { listInsightEntries } from "@/lib/content-surface-engine/site-integration";
import type { ContentDocument } from "@/lib/content-surface-engine/contract/content-document";

function documentDEpreuve(): ContentDocument {
  const entry = listInsightEntries()[0];
  expect(entry, "le corpus géré doit porter au moins un document").toBeDefined();
  return entry!.document;
}

function condenseDe(document: ContentDocument): string {
  return renderedSurfaceDigest(resolveContentSurface(document, textosArticleReferencePolicy));
}

/** Accès au mdast d'un bloc, pour muter le CONTENU en laissant l'identifiant intact. */
function mdastDuBloc(document: ContentDocument, index: number): { children: unknown[] } {
  return (document.body[index] as unknown as { data: { mdast: { children: unknown[] } } }).data
    .mdast;
}

function premierParagraphe(document: ContentDocument): number {
  const i = document.body.findIndex((b) => b.kind === "paragraph");
  expect(i, "le document d'épreuve doit porter un paragraphe").toBeGreaterThanOrEqual(0);
  return i;
}

describe("A — l'instrument, avant la mesure", () => {
  it("le condensé porte sa version et un encodage groupé", () => {
    const condense = condenseDe(documentDEpreuve());
    expect(condense.startsWith(`${RENDERED_DIGEST_VERSION}:`)).toBe(true);
    expect(condense).toMatch(/^rendered@1:[A-Z2-7]{1,6}(-[A-Z2-7]{1,6})+$/);
  });

  it("aucune suite de 7 caractères hexadécimaux minuscules — la garde CTC reste verte", () => {
    // Si quelqu'un repasse le condensé en hexadécimal, ce test rougit ICI, et non sur
    // une autre branche où la garde `ctc-no-internal-reference` scrute l'export.
    const condense = condenseDe(documentDEpreuve());
    expect(condense.match(/[0-9a-f]{7,}/g)).toBeNull();
  });

  it("la matière du condensé contient le texte rendu", () => {
    // Témoin positif : sans lui, les sections suivantes pourraient passer avec une
    // matière vide ou tronquée — deux condensés de rien sont égaux, et deux condensés
    // de presque rien diffèrent pour de mauvaises raisons.
    const document = documentDEpreuve();
    const resolved = resolveContentSurface(document, textosArticleReferencePolicy);
    const matiere = matiereDuCondense(resolved);
    expect(matiere).toContain(resolved.title);
    expect(matiere.length).toBeGreaterThan(resolved.title.length * 4);
  });

  it("renommer les identifiants de blocs sans toucher au texte ne change PAS le condensé", () => {
    // L'énoncé précis de « les identifiants déclarés n'entrent pas dans le condensé ».
    // Une recherche de sous-chaîne ne pourrait pas l'établir : un identifiant comme
    // `answer` apparaît dans le texte par coïncidence. Celui-ci le mesure par le
    // comportement. Et il porte la bonne direction : le condensé répond « est-ce le même
    // texte, dans le même ordre, sous le même titre ? » — pas « a-t-on réétiqueté ? ».
    const document = documentDEpreuve();
    const avant = condenseDe(document);
    const mute = structuredClone(document) as ContentDocument;
    mute.body.forEach((bloc, i) => {
      (bloc as { id: string }).id = `reetiquete-${i}`;
    });
    // Témoin : les étiquettes ont bien changé, et la signature de composition le voit.
    expect(mute.body.map((b) => b.id)).not.toEqual(document.body.map((b) => b.id));
    expect(
      resolveContentSurface(mute, textosArticleReferencePolicy).compositionSignature,
    ).not.toBe(resolveContentSurface(document, textosArticleReferencePolicy).compositionSignature);

    expect(condenseDe(mute)).toBe(avant);
  });
});

describe("B — discrimination : un mot change, le condensé change", () => {
  it("deux corps qui ne diffèrent que par un mot rendent deux condensés différents", () => {
    const document = documentDEpreuve();
    const avant = condenseDe(document);

    const mute = structuredClone(document) as ContentDocument;
    mdastDuBloc(mute, premierParagraphe(mute)).children = [
      { type: "text", value: "Texte reecrit en revision deux." },
    ];

    expect(condenseDe(mute)).not.toBe(avant);
  });

  it("un titre modifié seul change le condensé", () => {
    const document = documentDEpreuve();
    const avant = condenseDe(document);
    const mute = structuredClone(document) as ContentDocument;
    (mute.identity as { title: string }).title = `${document.identity.title} (révision deux)`;
    expect(condenseDe(mute)).not.toBe(avant);
  });

  it("une permutation de deux blocs change le condensé", () => {
    // Nécessaire parce qu'un identifiant de bloc ne dépend PAS de sa position
    // (tests/block-id-suit-le-contenu.test.ts, §C) : sans l'indice d'ordre dans la
    // matière, permuter deux blocs serait invisible.
    const document = documentDEpreuve();
    const avant = condenseDe(document);
    const mute = structuredClone(document) as ContentDocument;
    const corps = mute.body as unknown as unknown[];
    expect(corps.length, "il faut au moins deux blocs pour permuter").toBeGreaterThan(1);
    const [a, b] = [corps[0], corps[1]];
    corps[0] = b;
    corps[1] = a;
    expect(condenseDe(mute)).not.toBe(avant);
  });
});

describe("C — stabilité : la même surface rend le même condensé", () => {
  it("deux calculs sur le même document rendent le même condensé", () => {
    const document = documentDEpreuve();
    expect(condenseDe(document)).toBe(condenseDe(document));
  });

  it("l'ordre d'insertion des clés de l'entrée ne change pas le condensé", () => {
    // Sans canonicalisation, la stabilité dépendrait de la façon dont l'entrée a été
    // construite — un document relu depuis un JSON aux clés réordonnées rendrait un
    // autre condensé, et l'essai des deux révisions signalerait une différence fausse.
    const document = documentDEpreuve();
    const reordonne = JSON.parse(
      JSON.stringify(document, Object.keys(JSON.parse(JSON.stringify(document))).sort()),
    ) as ContentDocument;
    const clonInverse = structuredClone(document) as ContentDocument;
    const i = premierParagraphe(clonInverse);
    const mdast = mdastDuBloc(clonInverse, i) as unknown as Record<string, unknown>;
    // Reconstruire le même nœud avec les clés dans l'ordre inverse.
    const inverse: Record<string, unknown> = {};
    for (const cle of Object.keys(mdast).reverse()) inverse[cle] = mdast[cle];
    (clonInverse.body[i] as unknown as { data: { mdast: unknown } }).data.mdast = inverse;

    expect(condenseDe(clonInverse)).toBe(condenseDe(document));
    expect(reordonne).toBeDefined();
  });
});

describe("D — retrait : le condensé ne peut pas venir de ce que l'entrée déclare", () => {
  it("deux révisions aux identifiants, slug et revisionNumber IDENTIQUES rendent des condensés différents", () => {
    const document = documentDEpreuve();
    const mute = structuredClone(document) as ContentDocument;
    const i = premierParagraphe(mute);

    const avantMutation = JSON.stringify(mdastDuBloc(mute, i));
    mdastDuBloc(mute, i).children = [
      { type: "text", value: "Corps de la revision deux, meme etiquette." },
    ];
    // Témoin que la mutation a eu lieu : sinon cette épreuve passerait parce que RIEN
    // n'a changé, et non parce que le condensé voit la différence.
    expect(JSON.stringify(mdastDuBloc(mute, i))).not.toBe(avantMutation);

    // Tout ce que l'entrée DÉCLARE est identique entre les deux révisions.
    expect(mute.body.map((b) => b.id)).toEqual(document.body.map((b) => b.id));
    expect(mute.identity.slug).toBe(document.identity.slug);
    expect(mute.identity.documentId).toBe(document.identity.documentId);
    expect(mute.lifecycle.revisionNumber ?? 0).toBe(document.lifecycle.revisionNumber ?? 0);

    // Et la signature de composition, elle, ne les distingue PAS — c'est la mesure qui
    // justifie l'existence de ce module.
    const sigAvant = resolveContentSurface(document, textosArticleReferencePolicy)
      .compositionSignature;
    const sigApres = resolveContentSurface(mute, textosArticleReferencePolicy)
      .compositionSignature;
    expect(sigApres).toBe(sigAvant);

    // Le condensé, lui, les distingue.
    expect(condenseDe(mute)).not.toBe(condenseDe(document));
  });

  it("masquer un bloc visible change le condensé", () => {
    // Le condensé porte sur ce qui est RENDU : un bloc retiré du rendu doit le changer.
    const document = documentDEpreuve();
    const avant = condenseDe(document);
    const mute = structuredClone(document) as ContentDocument;
    (mute.body as unknown as unknown[]).splice(premierParagraphe(mute), 1);
    expect(condenseDe(mute)).not.toBe(avant);
  });
});
