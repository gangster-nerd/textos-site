# SITE-N1 — Relevé de preuves

Sorties brutes, pas un résumé de sortie. Toutes produites sur `f7d2b7f`, arbre propre,
après le nettoyage décrit au §4 — **lire ce §4 avant les chiffres.**

## 1. Chaque garde tombe quand elle doit tomber

Une garde jamais vue rouge n'est pas une garde : c'est une ligne. La suite compte **18 tests**.

**M1 — `assessRuntime` coincé au vert** (`nodeMatch: true` en dur) :
```
× DECISIVE: a differing major is recorded as a divergence, and the expectation is carried
× the comparison is on the major alone, and a non-major reference declares a divergence
AssertionError: expected { nodeExpected: '24', nodeMatch: true } to deeply equal { Object (…) }
Tests  2 failed | 16 passed (18)
```

**M2 — la CI repasse à 22 dans un seul job** :
```
× DECISIVE: every runtime this repo declares agrees with .nvmrc
AssertionError: CI pins Node 22 while .nvmrc says 24: expected '22' to be '24'
Tests  1 failed | 17 passed (18)
```

**M2b — un TROISIÈME job ajouté plus tard, en Node 20.** C'est la mutation qui éprouve la propriété
revendiquée : la garde compare des *ensembles*, elle n'énumère pas les deux jobs d'aujourd'hui.
```
déclarations node-version : 3
× DECISIVE: every runtime this repo declares agrees with .nvmrc
AssertionError: CI pins Node 20 while .nvmrc says 24: expected '20' to be '24'
Tests  1 failed | 17 passed (18)
```

**M3 — le scripteur cesse d'inscrire les champs au reçu** (`...runtime` retiré) :
```
× the gate cannot stop recording the runtime without failing here
AssertionError: expected 'import fs from "node:fs";\nimport pat…' to contain '...runtime'
Tests  1 failed | 17 passed (18)
```

**M4 — dérive entre `engines` et `.nvmrc`** (`>=25` contre `24`) :
```
× DECISIVE: every runtime this repo declares agrees with .nvmrc
AssertionError: expected '>=25' to be '>=24'
Tests  1 failed | 17 passed (18)
```

## 2. Les deux moitiés du reçu, sur `f7d2b7f`

### Sous Node 24 — l'écart est absent, et le reçu le dit

```
Delivery PASS — …/f7d2b7f24a19b4f5c860340f3ef91f2b7f76124b.json
  node=v24.22.3  nodeExpected=24  nodeMatch=True  result=pass
  required = editorial:off, production:off, editorial:demo, production:demo
```

### Sous Node 22 — l'écart est déclaré, et la porte passe TOUT DE MÊME

C'est la moitié qui compte : la condition est rendue visible, pas transformée en panne.

```
=== sans préfixe PATH : v22.23.5 ===
[WARN] Unsupported engine: wanted: {"node":">=24"} (current: {"node":"v22.23.5","pnpm":"11.9.0"})
RUNTIME WARNING: Node v22.23.5 here, major 24 expected (.nvmrc).
    This receipt does NOT certify production's runtime. Recorded as nodeMatch=false; not blocking,
    because no lane can change its container's Node from the repo.
Delivery PASS — …/f7d2b7f24a19b4f5c860340f3ef91f2b7f76124b.json

  node=v22.23.5  nodeExpected=24  nodeMatch=False  result=pass
    editorial demo   -> install:0, verify:a3r:0, source-integrity:0
    production demo  -> install:0, verify:production:0, source-integrity:0
```

**Un risque non nommé au départ, mesuré ici plutôt que supposé.** Ajouter `engines` pouvait rendre
`pnpm install` **refusant** sous Node 22 — ce qui aurait rendu bloquant exactement ce qui doit être
déclaratif, l'inverse de l'intention. `.npmrc` ne pose pas `engine-strict`, mais c'était une valeur
par défaut, pas une mesure. La sortie ci-dessus tranche : pnpm **avertit** et `install:0` dans les
deux modes. L'épingle ne bloque aucune lane.

## 3. Portes de livraison, sur `f7d2b7f`

```
pnpm verify:delivery (off + demo), sous v24.22.3   → Delivery PASS, les quatre profils requis
pnpm verify:product-manifest                       → ✅ 17 provenance(s) résolue(s)
                                                   → ℹ️  6 écart(s) attendent une décision
pnpm vitest run tests/delivery-certification.test.ts → Test Files 1 passed · Tests 18 passed
pnpm typecheck                                     → tsc --noEmit, aucune sortie
```

## 4. Mes premiers chiffres étaient faux, et voici pourquoi

**À ne pas passer sous silence : la première version de ce relevé annonçait « 66 tests », puis
« 210 ». Les deux étaient gonflés.**

`scripts/verify-delivery.ts` crée ses constructions dans des arbres de travail sous
`.artifacts/local-ci/<sha>/run-*/` **et ne les retire jamais**. Chacun contient une copie complète
du dépôt, donc de `tests/`. Et sur cette base, `vitest.config.mts` n'a **pas** d'`exclude` : vitest
applique son motif par défaut `**/*.{test,spec}.*` et ramasse donc les copies. Un `pnpm vitest run`
lancé après une porte compte les tests du dépôt **plus ceux de chaque copie**.

Mesuré au moment du nettoyage :

```
.artifacts                              2,3 Go
fichiers *.test.ts dans .artifacts      2608
arbres de travail enregistrés par git   29  (1 principal + 28 résidus de portes)
```

Les copies s'exécutent avec le `cwd` de l'arbre principal : elles lisaient donc *le même* `ci.yml`
que lui, et une mutation apparaissait quatre fois au lieu d'une. **Les verdicts restaient justes —
rouge quand il faut, vert sinon — mais les comptes mentaient.** Tous les chiffres du §1 et du §3
ci-dessus ont été refaits après `git worktree remove` sur les 28 résidus, `.artifacts` ramené à
304 Ko, zéro fichier de test résiduel.

**Et ce n'est pas seulement mon problème de poste de travail.** Le correctif
`exclude: [...configDefaults.exclude, ".artifacts/**"]` existe, écrit aujourd'hui, mais **sur la
branche `chantier/i18n-d1-html-lang` seulement** — pas sur `main`, donc pas ici. Toute lane qui
lance `pnpm vitest run` après une porte de livraison sur `main` compte des tests de copies périmées.
Ce n'est pas le lot SITE-N1 et je ne l'y ajoute pas : c'est un défaut de `main` dont le correctif
attend ailleurs, et il se décide là où cette branche-là se décide.

## 5. Deux faux rouges rencontrés en route

Consignés parce qu'ils se reproduiront, et parce qu'ils ont la même forme : **un artefact de
construction périmé, laissé par une autre branche dans l'arbre de travail.**

1. `pnpm typecheck` a échoué sur `.next/types/validator.ts` réclamant `app/(fr)/page.js`. Fichier
   généré, ignoré par git (`.gitignore:2`), non suivi — reliquat de la branche i18n. `rm -rf .next`
   et le typecheck passe.
2. `pnpm vitest run` (suite entière) a montré 33 échecs dans sept fichiers — tous lisant l'export
   statique `out/`, lui aussi laissé par la branche i18n et donc incohérent avec cette source.
   Aucun de ces fichiers n'est touché par ce lot.

**Dans les deux cas, la porte est l'autorité et non la commande nue** : `verify:a3r` construit
d'abord, puis fait tourner la suite contre l'artefact frais, dans un arbre de travail isolé. Elle
passe. Une suite lancée à la main dans un arbre pollué ne mesure pas la source : elle mesure un
répertoire de construction obsolète.
