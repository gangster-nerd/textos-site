# SITE-N2 — Relevé de preuves

Sorties brutes. Produites sur `7c47f0d`, arbre propre, après nettoyage des arbres de travail de
porte (voir §6 — sans ce nettoyage les comptes et jusqu'aux échecs sont faux).

## 1. La preuve demandée, dans les DEUX sens

Montrer que le correctif détecte ne prouve pas que l'ancien code mentait. Le même document
(`graduated-publication`) est privé de son `.md` dans les deux états, et le `.md` est restauré
ensuite (`git checkout --` sur un fichier suivi et non modifié).

### AVANT — sur `main`, sans le correctif

```
[a3r-report] 12 rows | CP=12 FP=12 SP=12 PP=0 IX=0
ligne du document : fidelityPass=True issues=[]
```

**`FP=12` alors qu'un document n'a plus de source.** Aucune comparaison, aucune anomalie, et le
rapport le déclare fidèle. Le faux succès est reproduit, pas supposé.

### APRÈS — avec le correctif

```
[a3r-report] 12 rows | CP=12 FP=11 FP_NOT_MEASURED=1 SP=12 PP=0 IX=0
ligne du document : fidelityPass=False fidelityState=NOT_MEASURED issues=['fidelity-not-measured']
```

L'absence est comptée à part, nommée, et n'est ni un succès ni un échec mesuré.

## 2. Chaque garde tombe quand elle doit tomber

Cinq mutations sur la suite de 4 gardes, chacune suivie d'une restauration vérifiée.

**M1 — `notMeasuredFidelityPass` renvoie un succès** :
```
× DECISIVE: a not-measured verdict is never a pass, and carries no fabricated digest
× DECISIVE: a not-measured fidelity BLOCKS indexability, and names the cause
AssertionError: expected true to be false
Tests  2 failed | 2 passed (4)
```

**M2 — les empreintes redeviennent soixante-quatre zéros** :
```
× DECISIVE: a not-measured verdict is never a pass, and carries no fabricated digest
AssertionError: an absent fingerprint must not be digest-shaped:
  expected '0000000000000000000000000000000000000…' not to match /^[0-9a-f]{64}$/
Tests  1 failed | 3 passed (4)
```
La garde n'exige pas « égal à une sentinelle » mais « ne peut pas se lire comme un digest ».
C'est l'exigence réelle, et elle survivra au passage des empreintes à `null` côté produit (§7 de la
fiche).

**M3 — `fidelityState` cesse de distinguer l'absence** :
```
× the three states are held apart: an absence is not a measured failure
AssertionError: expected 'FAIL' to be 'NOT_MEASURED'
Tests  1 failed | 3 passed (4)
```

**M4 — `a3r-report.ts` refabrique le succès** (retour exact à l'état de `main`) :
```
× DECISIVE: neither report may fabricate a fidelity pass again
AssertionError: scripts/a3r-report.ts fabricates a sha256-shaped digest:
  expected '#!/usr/bin/env tsx\n// A3R §13 — corp…' not to contain '"0".repeat(64)'
Tests  1 failed | 3 passed (4)
```

**M5 — `a3-corpus-report.ts` cesse de mesurer.** C'est la mutation qui éprouve la portée du verrou :
il protège **les deux** rapports, pas seulement celui qui était signalé.
```
× DECISIVE: neither report may fabricate a fidelity pass again
AssertionError: scripts/a3-corpus-report.ts must measure against the on-disk source:
  expected '// A3 — full corpus conformance repor…' to contain 'evaluateMarkdownFidelityPass('
Tests  1 failed | 3 passed (4)
```

## 3. Aucun effet observable aujourd'hui — vérifié, pas espéré

```
AVANT  a3r:report          12 rows | CP=12 FP=12 SP=12 PP=0 IX=0
APRÈS  a3r:report          12 rows | CP=12 FP=12 FP_NOT_MEASURED=0 SP=12 PP=0 IX=0
AVANT  a3-corpus-report    12 rows, 0 indexable, 12 noindex
APRÈS  a3-corpus-report    12 rows, 0 indexable, 12 noindex
```

Les douze documents ont leur `.md`, donc la branche fautive n'était pas empruntée dans le premier
rapport ; et `PP=0` bloque de toute façon l'indexabilité, donc le faux succès du second était masqué
par un autre verrou. **Correctif latent, sans effet observable — c'est la bonne forme :** il agit au
premier document headless reçu en JSON, c'est-à-dire au jalon suivant.

## 4. Portes, sur `7c47f0d`

```
pnpm typecheck                                      → tsc --noEmit, aucune sortie
pnpm vitest run tests/fidelity-not-measured.test.ts → Test Files 1 passed · Tests 4 passed
pnpm vitest run tests/cse-ownership.test.ts         → Test Files 1 passed · Tests 27 passed
pnpm verify:delivery (off + demo)                   → Delivery PASS
pnpm verify:product-manifest                        → ✅ 17 provenance(s) résolue(s)
a3r:report                                          → 12 rows | CP=12 FP=12 FP_NOT_MEASURED=0 …
a3-corpus-report                                    → 12 rows, 0 indexable, 12 noindex
```

### La porte a d'abord REFUSÉ ce lot, et elle avait raison

```
× conformance/fidelity-pass/result.ts n'a pas été modifié ici
AssertionError: conformance/fidelity-pass/result.ts appartient à textos-v0 :
  modifier le produit puis re-vendre
```

J'avais posé le mécanisme dans un fichier **vendu à l'identique depuis `textos-v0`** et scellé par
sha256. Voir §6 de la fiche : `result.ts` est remis au scellé, le mécanisme est passé dans un
fichier site-owned qui compose la forme du produit au lieu de la modifier. **La frontière était
mesurable — `OWNERSHIP.json` est dans le dépôt — et je ne l'ai pas lue avant d'écrire.**

## 5. Ma faute, et c'est la deuxième fois aujourd'hui sur le même geste

**J'ai détruit une partie de mon propre travail non commité, en croyant annuler une mutation.**

J'ai muté `result.ts`, puis lancé `git checkout -- result.ts` pour « restaurer ». Mais le correctif
lui-même n'était pas encore commité : `checkout` ramène au dernier commit, donc il a emporté **la
mutation ET mon mécanisme**. Les trois mutations suivantes se sont exécutées contre un fichier
privé de `notMeasuredFidelityPass` — leurs ancres étaient absentes, et leurs échecs ne mesuraient
plus ce que je croyais.

Ce qui m'a alerté : un `git status` final montrant `result.ts` **non modifié** alors que mon lot le
modifie.

Restauré depuis un patch sauvegardé avant l'opération (`git diff > …/site-n2-wip2.patch`),
`git apply` vérifié par `--check`, puis typecheck et les 4 gardes repassés verts. **Et le lot a été
commité AVANT de rejouer les cinq mutations**, de sorte que `checkout` restaure désormais vers un
état qui contient mon travail. Tous les résultats du §2 sont postérieurs à ce commit.

C'est exactement l'incident que j'avais consigné ce matin sous « une annulation, pas une
restauration ». L'avoir écrit ne m'a pas empêché de le refaire. La parade n'est pas la vigilance,
c'est l'ordre : **commiter avant de muter**, toujours.

## 6. Portes de livraison

## 6. Et la pollution des mesures, pour la troisième fois aujourd'hui

Après une porte, `pnpm vitest run` a rapporté :

```
Test Files  4 failed | 6 passed (10)
Tests  12 failed | 143 passed (155)
```

Douze échecs, dont les trois mêmes répétés quatre fois. Après `git worktree remove` sur les résidus
de porte :

```
Tests  4 passed (4)
```

**Zéro échec réel.** Les copies de `tests/` laissées sous `.artifacts/` par les arbres de travail de
la porte étaient au commit précédent, où l'import pointait encore vers `fidelity-pass` — elles
échouaient sur une version du code qui n'existe plus, en s'exécutant avec le `cwd` de l'arbre
principal.

C'est la **troisième** fois dans la journée que l'absence d'`exclude: [".artifacts/**"]` sur `main`
me fait lire un rouge qui ne mesure rien. Le correctif existe sur `chantier/i18n-d1-html-lang` et
nulle part ailleurs. Ce n'est pas ce lot, et je ne l'y ajoute pas — mais à la troisième occurrence,
ce n'est plus une gêne de poste de travail : c'est un instrument de mesure cassé sur le tronc, et
deux lanes peuvent en tirer des conclusions opposées sur l'état du dépôt.
