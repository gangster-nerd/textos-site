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
    // `.artifacts/` HORS COLLECTE — incident mesuré le 03/12/2026, rencontré indépendamment par
    // deux lanes de ce dépôt, et trois fois dans la même journée par la lane Site.
    //
    // CE QUI SE PASSE : `pnpm verify:delivery` construit dans des worktrees frais et laisse sous
    // `.artifacts/local-ci/<sha>/run-*/` des COPIES COMPLÈTES des sources, tests compris — il ne
    // les retire jamais. Ce fichier n'avait ni `include` ni `exclude`, donc vitest appliquait son
    // motif par défaut `**/*.{test,spec}.*` et collectait ces copies. Un `pnpm vitest run` lancé
    // APRÈS une porte comptait les tests du dépôt PLUS ceux de chaque copie.
    //
    // POURQUOI CE N'EST PAS UNE GÊNE DE POSTE DE TRAVAIL : les copies s'exécutent avec le `cwd` de
    // l'arbre principal, donc elles lisent SES fichiers tout en portant le code d'un autre commit.
    // Le compteur devient faux EN SILENCE, et deux lanes peuvent tirer des conclusions opposées sur
    // l'état du dépôt. Mesuré le 03/12, même commit, mêmes 868 copies laissées par une porte, seule
    // cette ligne changeant :
    //
    //   sans exclude : Test Files 260 · Tests 3555 · 173 échecs
    //   avec exclude : Test Files  52 · Tests  711 ·  33 échecs   <- la vérité
    //
    // Cinq fois les tests, et 140 échecs FANTÔMES — des copies d'un commit antérieur qui importent
    // des modules déplacés depuis. Rien n'avertit ; le total paraît simplement plus gros.
    //
    // POURQUOI UNE LIGNE SUFFIT : `.artifacts/` est déjà dans `.gitignore` — rien n'est jamais
    // entré dans un commit. Le défaut n'est pas dans le contenu, il est dans la collecte.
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
