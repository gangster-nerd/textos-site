// Tests des invariants durs de commit-to-content V1.

import { describe, expect, it } from "vitest";

import { decidePublishability, selfServeCtaGate } from "@/lib/commit-to-content/publishability";
import { computeCapabilityDelta } from "@/lib/commit-to-content/compute-delta";
import { loadPinnedManifest } from "@/lib/product-manifest/manifest-schema";
import type { ProductSourceRef } from "@/lib/commit-to-content/types";

const SITE_ROOT = new URL("..", import.meta.url).pathname;

function refWith(overrides: Partial<ProductSourceRef>): ProductSourceRef {
  return {
    sha: "a".repeat(40),
    shortSha: "aaaaaaa",
    truthLevel: "AUTHORITATIVE_MAIN",
    declarationDigest: "digest",
    matchesPinnedManifest: true,
    ...overrides,
  };
}

describe("commit-to-content publishability invariants", () => {
  const pinnedManifest = loadPinnedManifest(SITE_ROOT);

  it("invariant 1 : truthLevel=CANDIDATE ne peut pas devenir PUBLIC_SAFE", () => {
    const targetRef = refWith({ truthLevel: "CANDIDATE" });
    const delta = computeCapabilityDelta({ pinnedManifest, targetRef });
    const decision = decidePublishability({ targetRef, delta, pinnedManifest });
    expect(decision.overallStatus).toBe("WAITING_FOR_PRODUCT_MAIN");
    expect(decision.overallStatus).not.toBe("PUBLIC_SAFE");
    for (const s of decision.surfaces) {
      expect(s.status).toBe("WAITING_FOR_PRODUCT_MAIN");
    }
  });

  it("invariant 2 : declarationDiverged=true impose BLOCKED", () => {
    const targetRef = refWith({ matchesPinnedManifest: false });
    const delta = computeCapabilityDelta({ pinnedManifest, targetRef });
    expect(delta.declarationDiverged).toBe(true);
    const decision = decidePublishability({ targetRef, delta, pinnedManifest });
    expect(decision.overallStatus).toBe("BLOCKED");
    expect(decision.gates.declarationIntegrity.status).toBe("red");
    expect(decision.gates.manifestDrift.status).toBe("red");
  });

  it("invariant 3 : AUTHORITATIVE_MAIN sans delta ⇒ REQUIRES_HUMAN_REVIEW (jamais PUBLIC_SAFE auto)", () => {
    const targetRef = refWith({ truthLevel: "AUTHORITATIVE_MAIN", matchesPinnedManifest: true });
    const delta = computeCapabilityDelta({ pinnedManifest, targetRef });
    const decision = decidePublishability({ targetRef, delta, pinnedManifest });
    expect(decision.overallStatus).toBe("REQUIRES_HUMAN_REVIEW");
    expect(decision.overallStatus).not.toBe("PUBLIC_SAFE");
  });

  it("invariant 4 : les trois capacités self-serve sont publiées ⇒ l'éligibilité CTA est OUVERTE", () => {
    // CE TEST A BASCULÉ LE 19/12/2026, ET C'EST UNE DÉCISION, PAS UNE RÉPARATION.
    //
    // Il affirmait `eligible === false` : c'était la PORTE FERMÉE, écrite comme assertion. Le
    // manifeste importé ce jour-là (`87510cea8`, vocabulaire v4, 40 entités) publie les trois
    // capacités requises en `public_marketable` avec la surface `homepage`, sur décision de
    // publication de Marc. L'assertion devait donc changer de sens.
    //
    // Elle n'est PAS supprimée et PAS retournée en silence : elle affirme maintenant la NOUVELLE
    // posture, pour continuer d'affirmer quelque chose. Un test qu'on efface parce qu'il rougit
    // cesse de garder ; un test qu'on retourne en passant fait basculer la posture publique du
    // produit sans que personne le voie.
    //
    // CE QUI N'A PAS CHANGÉ, et que ce test garde toujours : l'éligibilité n'est pas le rendu.
    // `decideProductEntry` teste encore `CONVERSION_MODE` AVANT la porte, et `conversion_off`
    // reste le coupe-circuit global. Éligible ne veut pas dire affiché.
    const gate = selfServeCtaGate(pinnedManifest);
    expect(gate.status).toBe("green");
    expect(gate.eligible, "les trois capacités requises doivent être public_marketable").toBe(true);
    expect(gate.missingCapabilities ?? []).toEqual([]);
    // Aucun bundle courant ne PROPOSE une activation : l'éligibilité est ouverte, la proposition
    // reste un acte éditorial distinct.
    expect(gate.activationProposed).toBe(false);
  });

  it("determinisme : deux appels successifs à decidePublishability sur les mêmes entrées produisent la même décision", () => {
    const targetRef = refWith({});
    const delta = computeCapabilityDelta({ pinnedManifest, targetRef });
    const a = decidePublishability({ targetRef, delta, pinnedManifest });
    const b = decidePublishability({ targetRef, delta, pinnedManifest });
    expect(JSON.stringify(a)).toBe(JSON.stringify(b));
  });

  it("aucun bundle CANDIDATE émis dans le dépôt n'a overallStatus=PUBLIC_SAFE", async () => {
    // Balayage disque des bundles présents. Si aucun bundle n'est présent (dépôt frais), le test
    // est nul, ce qui est acceptable.
    const { readdirSync, readFileSync, existsSync } = await import("node:fs");
    const path = await import("node:path");
    const dir = path.join(SITE_ROOT, "content-bundles");
    // CTC-6 : le dossier DOIT exister. Un test acceptance vacuous cacherait un manque de bundles.
    expect(existsSync(dir)).toBe(true);
    const bundleNames = readdirSync(dir).filter((n) =>
      existsSync(path.join(dir, n, "bundle.json")),
    );
    expect(bundleNames.length).toBeGreaterThan(0);
    for (const name of bundleNames) {
      const file = path.join(dir, name, "bundle.json");
      const bundle = JSON.parse(readFileSync(file, "utf8"));
      if (bundle.truthLevel === "CANDIDATE") {
        expect(bundle.overallStatus).not.toBe("PUBLIC_SAFE");
      }
    }
  });
});
