import { configDefaults, defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";

// Alias `@/` → racine du repo (identique à tsconfig paths).
const rootDir = fileURLToPath(new URL(".", import.meta.url)).replace(/\/$/, "");

export default defineConfig({
  resolve: {
    alias: {
      "@": rootDir,
      // `geist/font/*` → stub de test. Voir tests/stubs/geist-font.ts pour le pourquoi et pour ce
      // que le stub ne peut PAS masquer. Sans cet alias, aucun layout racine n'est rendable en
      // test, et les garde-fous de locale retomberaient sur des chaînes de source.
      "geist/font/sans": `${rootDir}/tests/stubs/geist-font.ts`,
      "geist/font/mono": `${rootDir}/tests/stubs/geist-font.ts`,
    },
  },
  test: {
    // `.artifacts/` HORS COLLECTE — incident mesuré le 03/12/2026, relevé indépendamment par deux
    // lanes de ce dépôt.
    //
    // CE QUI SE PASSE : `pnpm verify:delivery` crée des worktrees frais et laisse sous
    // `.artifacts/local-ci/<sha>/` des COPIES COMPLÈTES des sources, tests compris. Ce fichier
    // n'avait ni `include` ni `exclude`, donc vitest appliquait son motif par défaut
    // `**/*.{test,spec}.*` — et collectait ces copies. Un `pnpm vitest run` lancé APRÈS une porte
    // de livraison comptait donc les tests du dépôt PLUS ceux de chaque copie : 186 échecs au lieu
    // de 34, sans que rien ne le signale. Le compteur devient faux en silence, et une mesure de
    // suite prise à ce moment-là ne vaut rien.
    //
    // POURQUOI UNE LIGNE SUFFIT : `.artifacts/` est déjà dans `.gitignore`, rien n'est jamais entré
    // dans un commit. Le défaut n'est pas dans le contenu, il est dans la collecte.
    //
    // VÉRIFIÉ PAR UNE SENTINELLE QUI ÉCHOUE, pas par une qui passe : une sentinelle verte serait
    // invisible dans un rapporteur qui n'imprime pas les succès, et le contrôle n'établirait rien.
    // Avant : `.artifacts/essai-collecte/sentinelle.test.ts (1 test | 1 failed)`, 55 fichiers.
    // Après : absente, 54 fichiers.
    //
    // `configDefaults.exclude` est repris explicitement : remplacer `exclude` sans lui rouvrirait
    // `node_modules/` et `dist/`, que vitest excluait jusqu'ici pour nous.
    exclude: [...configDefaults.exclude, ".artifacts/**"],
    // CTC-8 : les fichiers de test qui mutent le même fichier éditorial (CTC-7 et CTC-8) ne
    // doivent PAS s'exécuter en parallèle — un worker verrait la mutation d'un autre worker.
    // On sérialise l'exécution des fichiers (single fork) pour garantir l'isolation.
    fileParallelism: false,
  },
  // tsconfig est en `jsx: "preserve"` (Next transforme lui-même le JSX). Le transformeur de Vite
  // doit donc être instruit explicitement, sinon tout import d'un `.tsx` échoue au parse dans les
  // tests. Aucune incidence sur le build Next, qui n'utilise pas ce fichier.
  oxc: {
    jsx: { runtime: "automatic", importSource: "react" },
  },
});
