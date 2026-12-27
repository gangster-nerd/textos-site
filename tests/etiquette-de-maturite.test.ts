import { describe, expect, it } from "vitest";

import { findCapability, type CapabilityDeclaration } from "@/lib/capability-registry";
import { maturityLabelFor } from "@/lib/content/content-gates";
import { loadCollection } from "@/lib/content/content-loader";

/**
 * `ACQ10-13` : « Le décideur identifie ce qui est dû et ce qui reste expérimental ». Une capacité
 * vendue ne se dit pas « not yet a marketed capability » ; une capacité interne ne se dit pas vendue.
 */
const declaration = (publicationStatus: CapabilityDeclaration["publicationStatus"]): CapabilityDeclaration => ({
  kind: "capability",
  implementationStatus: "implemented",
  publicationStatus,
  claimedSurfaces: [],
});

describe("l'étiquette de maturité suit la publication, pas seulement l'état technique", () => {
  it("aucune page de méthode ne nie une capacité que le registre déclare commercialisable", () => {
    const pages = loadCollection("methodology");
    expect(pages.length).toBeGreaterThan(0);
    for (const page of pages) {
      const vendues = page.frontmatter.capabilityIds.filter(
        (id) => findCapability(id)?.publicationStatus === "public_marketable",
      );
      expect(vendues.length, "l'épreuve passerait au vert par le vide").toBeGreaterThan(0);
      expect(page.maturityLabels.join(" ")).not.toContain("not yet a marketed");
      expect(page.maturityLabels).toContain("Available in the product.");
    }
  });

  it("une bêta se dit bêta, une capacité interne garde sa réserve", () => {
    expect(maturityLabelFor(declaration("public_beta"))).toMatch(/^Beta/u);
    expect(maturityLabelFor(declaration("internal_only"))).toContain("not yet a marketed capability");
  });
});
