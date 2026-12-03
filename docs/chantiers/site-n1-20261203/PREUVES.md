# SITE-N1 — Relevé de preuves

Sorties brutes, pas un résumé de sortie. Toutes produites sur `1693633`, arbre propre.

## 1. Chaque garde tombe quand elle doit tomber

Une garde jamais vue rouge n'est pas une garde : c'est une ligne. Cinq mutations, chacune suivie
d'une restauration vérifiée.

**M1 — `assessRuntime` coincé au vert** (`nodeMatch: true` en dur) :
```
× DECISIVE: a differing major is recorded as a divergence, and the expectation is carried
× the comparison is on the major alone, and a non-major reference declares a divergence
AssertionError: expected { nodeExpected: '24', nodeMatch: true } to deeply equal { Object (…) }
Tests  2 failed | 64 passed (66)
```

**M2 — la CI repasse à 22 dans un seul job** :
```
× DECISIVE: every runtime this repo declares agrees with .nvmrc
AssertionError: CI pins Node 22 while .nvmrc says 24: expected '22' to be '24'
Tests  1 failed | 65 passed (66)
```

**M2b — un TROISIÈME job ajouté plus tard, avec une autre version.** C'est la mutation qui éprouve
la propriété revendiquée : la garde compare des *ensembles*, elle n'énumère pas les deux jobs
d'aujourd'hui.
```
(3 déclarations désormais : 3)
× DECISIVE: every runtime this repo declares agrees with .nvmrc
AssertionError: CI pins Node 20 while .nvmrc says 24: expected '20' to be '24'
Tests  1 failed | 65 passed (66)
```

**M3 — le scripteur cesse d'inscrire les champs au reçu** (`...runtime` retiré) :
```
× the gate cannot stop recording the runtime without failing here
AssertionError: expected 'import fs from "node:fs";\nimport pat…' to contain '...runtime'
Tests  1 failed | 65 passed (66)
```

**M4 — dérive entre `engines` et `.nvmrc`** (`>=25` contre `24`) :
```
× DECISIVE: every runtime this repo declares agrees with .nvmrc
AssertionError: expected '>=25' to be '>=24'
Tests  1 failed | 65 passed (66)
```

## 2. Les deux moitiés du reçu

### Sous Node 24 — l'écart est absent, et le reçu le dit

```
=== Node de cette exécution : v24.22.3 ===
Delivery PASS — …/169363309b7b7082dac7d847492b194c3ca90f74.json
  node          = v24.22.3
  nodeExpected  = 24
  nodeMatch     = True
  result        = pass
  schemaVersion = textos-site-local-ci@1
```

### Sous Node 22 — l'écart est déclaré, et la porte passe TOUT DE MÊME

C'est la moitié qui compte : la condition est rendue visible, pas transformée en panne.

```
=== sans préfixe PATH : Node de cette exécution : v22.23.5 ===
[WARN] Unsupported engine: wanted: {"node":">=24"} (current: {"node":"v22.23.5","pnpm":"11.9.0"})
RUNTIME WARNING: Node v22.23.5 here, major 24 expected (.nvmrc).
    This receipt does NOT certify production's runtime. Recorded as nodeMatch=false; not blocking,
    because no lane can change its container's Node from the repo.
Delivery PASS — …/169363309b7b7082dac7d847492b194c3ca90f74.json

  node          = v22.23.5
  nodeExpected  = 24
  nodeMatch     = False
  result        = pass

  étapes par mode (exit non nul = échec) :
    editorial demo -> install:0, verify:a3r:0, source-integrity:0
    production demo -> install:0, verify:production:0, source-integrity:0
```

**Un risque que le lot ne nommait pas, mesuré ici plutôt que supposé.** Ajouter `engines` pouvait
rendre `pnpm install` **refusant** sous Node 22 — ce qui aurait rendu bloquant exactement ce qui
doit être déclaratif, l'inverse de l'intention. `.npmrc` ne pose pas `engine-strict`, mais c'était
une valeur par défaut, pas une mesure. La sortie ci-dessus tranche : pnpm **avertit** et
`install:0` dans les deux modes. L'épingle ne bloque aucune lane.

## 3. Portes de livraison, sur `1693633`

```
pnpm verify:delivery (off + demo), sous v24.22.3
  → Delivery PASS — required = editorial:off, production:off, editorial:demo, production:demo
pnpm verify:product-manifest
  → ✅ Aucune affirmation du site ne dépasse le manifeste produit ; 17 provenance(s) résolue(s).
  → ℹ️  6 écart(s) rapporté(s) attendent une décision, pas une correction automatique.
pnpm typecheck → tsc --noEmit, aucune sortie
```

**Un faux rouge rencontré en route, consigné parce qu'il peut se reproduire.** `pnpm typecheck` a
d'abord échoué sur `.next/types/validator.ts` réclamant `app/(fr)/page.js`. Ce fichier est généré,
ignoré par git (`.gitignore:2`), non suivi — un reliquat de la branche i18n laissé dans l'arbre de
travail. Il ne mesurait pas mon changement : il mesurait un répertoire de construction périmé. Les
portes l'évitent par construction en bâtissant dans des arbres de travail neufs ; un `typecheck`
lancé à la main, non. `rm -rf .next` et le typecheck passe.
