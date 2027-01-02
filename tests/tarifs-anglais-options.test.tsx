import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { OPTION_CLIENT_SUPPLEMENTAIRE } from "@/lib/config/tarifs";
import { MODALITES_COPY } from "@/lib/i18n/modalites-copy";

// Réponse de VB-D, 02/01/2027 (ACQ10-12) : « Client supplémentaire » servi sans traduction sur /pricing.
describe("la page anglaise des tarifs parle anglais", () => {
  test("l'option est traduite et garde son nom contractuel", () => {
    expect(OPTION_CLIENT_SUPPLEMENTAIRE.nomEn).toMatch(/^Additional client/);
    expect(OPTION_CLIENT_SUPPLEMENTAIRE.nomEn).toContain(OPTION_CLIENT_SUPPLEMENTAIRE.nom);
    const surface = readFileSync("components/site/TarifsSurface.tsx", "utf8");
    expect(surface).toContain('locale === "fr" ? OPTION_CLIENT_SUPPLEMENTAIRE.nom : OPTION_CLIENT_SUPPLEMENTAIRE.nomEn');
  });
  test("aucun guillemet français dans la copie anglaise", () => {
    expect(JSON.stringify(MODALITES_COPY.en)).not.toMatch(/[«»]/);
  });
});
