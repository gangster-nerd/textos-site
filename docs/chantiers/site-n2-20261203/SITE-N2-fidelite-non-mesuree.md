# SITE-N2 — Une fidélité non mesurée n'est pas une fidélité réussie

**Date** 03/12/2026 · **Branche** `chantier/site-n2-fidelite-non-mesuree` · **Base** `6c3add64` (`origin/main`)
**Write-set** `gangster-nerd/textos-site` seul, sur branche isolée. Rien n'est fusionné, aucune PR.

**Pourquoi `main` et non la pile SITE-N1 :** ce lot ne dépend de rien de SITE-N1. L'empiler
rendrait un correctif de fidélité tributaire d'une décision sur la version de Node, sans aucune
nécessité technique. SITE-N1 était empilé parce que sa garde l'exigeait ; ici rien ne l'exige, donc
le lot reste indépendamment prenable.

---

## 1. Le défaut, vérifié à la source

`scripts/a3r-report.ts`, avant correctif :

```ts
// Fidelity — rerun the Markdown oracle on the on-disk .md if present ; else
// stamp a green (already certified by the a1r-fidelity-corpus test).
} else {
  fp = { sourceFingerprint: "0".repeat(64), documentFingerprint: "0".repeat(64),
         passed: true, issues: [] as never[] };
}
```

Pas de source Markdown → **succès déclaré**, deux empreintes de zéros, zéro anomalie. Le
commentaire invoque une certification antérieure **sans lire aucun reçu rattaché à la révision en
cours**. C'est un contrôle qui déclare un succès là où il n'a rien comparé.

## 2. Trois choses que le signalement ne contenait pas, et qui changent le lot

### a) Ce n'est pas seulement un rapport qui mentait — `passed` décide de la publication

`fp` n'alimente pas que le rapport. Ligne 115, il entre dans `decideIndexable`, et
`lib/content-surface-engine/publication/indexable.ts:98` lit :

```ts
if (!input.fidelityPass.passed) { reasons.push({ code: "fidelity-pass-failed", … }); }
```

**Un succès fabriqué pouvait donc rendre INDEXABLE un document dont la fidélité n'a jamais été
comparée à rien.** C'est d'une autre gravité qu'une ligne fausse dans un tableau.

### b) Le même mensonge existait ailleurs, sans condition, et n'avait pas été signalé

`scripts/a3-corpus-report.ts:88-93` fabriquait le même succès **sans aucun `existsSync`** — pour
les douze documents, toujours, et en alimentant directement `decideIndexable`.

| Fichier | Fabrication | Portée réelle |
|---|---|---|
| `scripts/a3r-report.ts` | conditionnelle (si `.md` absent) | **latente** — 0 document aujourd'hui |
| `scripts/a3-corpus-report.ts` | **inconditionnelle** | **active** — les 12, aujourd'hui |

### c) Douze documents, pas quinze — et aucune porte n'est trompée

```
content/managed-corpus/*.json (hors A3-, A3R-, INVENTORY)  : 12 documents
documents sans .md d'autorité                              : 0
a3r:report dans verify:a3r ou dans la CI                   : ABSENT
a3-corpus-report : aucune entrée npm                       : ABSENT
```

Les deux rapports sont des outils lancés à la main. **Aucune porte ne consomme le faux succès ;
c'est un lecteur humain qui est trompé** — ce qui, dans un dépôt dont la doctrine est « aucune
affirmation sans preuve », reste le défaut à corriger, mais sans l'urgence d'un gate compromis.

## 3. État de l'art (O6) — cherché avant de concevoir, et la maison avait déjà le vocabulaire

`textos-v0`, tronc `cert/textos-v1-e2e-20261023` @ `b4508864` :

| Ce que la maison fait déjà | Où |
|---|---|
| `NOT_MEASURED` comme statut épistémique | `src/server/textos/act/reporting/authority-intervention-report.ts:113` |
| `state === "not_measured"`, `notMeasured` | `src/server/textos/act/ctc/editorial-quality.ts:89,170` |
| **`null` et jamais zéro** pour une mesure non produite | `src/server/textos/observe/authority-presence.ts:11` |

Cette dernière ligne dit exactement le principe appliqué ici :

> `null` (« non observable ») quand la méthode ne le produit pas — **jamais confondu avec `0`
> mesuré**.

J'ai donc repris le vocabulaire (`NOT_MEASURED`) et la règle (`null`, pas de zéros) au lieu de les
inventer. Soixante-quatre zéros **ressemblent** à un sha256 : c'est précisément le genre d'absence
déguisée en mesure que cette règle interdit.

**Un point où je ne m'abrite PAS derrière la maison.** `src/ctc-filter/core/run.ts:13` note qu'un
verdict `UNKNOWN` « ne bloque pas ». Mais il s'agit d'un filtre produisant un ensemble de
candidats, pas d'une porte de publication. **Le choix de faire bloquer l'absence est le mien**, et
sa raison est locale : on ne publie pas comme fidèle ce que rien n'a vérifié. Il est réversible en
une ligne, et je le nomme plutôt que de le faire passer pour une convention établie.

**Dépendances (O1-O5) : aucune ajoutée.** Rien à instruire côté licence, vitalité, `audit` ou
compatibilité.

## 4. Un seul mécanisme, parce qu'il y avait deux fabrications

Corriger chaque fichier aurait laissé deux endroits capables de réinventer le mensonge.
`notMeasuredFidelityPass()` est nommé une fois dans `lib/` et utilisé par les deux rapports :

- `passed: false` — aucune porte en aval ne peut le prendre pour un document vérifié ;
- empreintes `null` — rien ne ressemble à un digest réel ;
- une anomalie unique portant `fidelity-not-measured` — la cause se lit, elle ne se déduit pas.

`fidelityState()` tient les trois états séparés, et le rapport **compte et imprime
`FP_NOT_MEASURED` à part** : une absence fondue dans les échecs se lit comme un échec mesuré,
fondue dans les succès comme un document vérifié. Elle n'est ni l'un ni l'autre.

## 5. Ce que ce lot ne touche pas

- **Pas de Markdown fabriqué** pour satisfaire l'ancien vérificateur. Rétablir la mesure, c'est
  fournir la source d'autorité, jamais relâcher le contrôle.
- **Pas de raccord P1.** Non autorisé.
- **La parité JSON/HTML est une autre mesure** et ce n'est pas celle-ci. Un document headless sans
  `.md` sera `NOT_MEASURED` jusqu'à ce que son propre évaluateur de producteur existe — ce qui est
  l'état honnête, pas un manque.
- **`A3-REPORT.json` et `A3-MIGRATION-MATRIX.md` ne sont pas emportés**, bien que leur générateur
  les réécrive. Mesuré : ils se réécrivent **à l'identique sur `main` sans mon changement** —
  `migratedAt` et `sourceBranch` disparaissent, les douze `sha256` changent. L'artefact committé est
  périmé par rapport au contenu du dépôt, et c'est antérieur à ce lot. Régénérer un artefact de
  certification dont toutes les empreintes bougent mérite son propre examen, pas une inclusion
  silencieuse. `A3R-REPORT.json`, lui, se reproduit à l'octet sur `main` : il est emporté, avec les
  seuls champs que ce lot ajoute.
