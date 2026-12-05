# Preuve de conformité du sitemap sur un corpus à deux sens

Dépôt `gangster-nerd/textos-site` · branche `fix/sitemap-consulte-les-quatre-portes` à `64d6980`
Mesuré le 2026-12-05 · aucune fusion, aucune publication, aucun commit, aucun envoi.

---

## 0. Le motif de la mesure

Le sitemap de cette branche n'expose **aucune URL d'article**. Les douze documents de
`content/managed-corpus/` sont des brouillons sans provenance Git certifiée : la conjonction est
fausse pour chacun, et le sitemap servi ne contient que `/` et `/en`.

**Un sitemap vide est conforme par vacuité.** Il ne distingue pas une porte qui refuse d'un
instrument qui ne voit rien : un motif de recherche qui ne trouve jamais rien rend « absent » pour
tout. L'épreuve ci-dessous ne mesure donc pas le corpus du dépôt. Elle **construit** un corpus qui
porte au moins une page qui DOIT figurer au sitemap et plusieurs qui ne doivent PAS y figurer,
chacune pour un motif **nommé depuis le code qui le produit**, puis mesure les deux sens sur
l'**export servi** (`out/sitemap.xml`) et non sur la seule fonction.

### Le résultat, en une phrase

> Sur un corpus de 12 pages dont **1 éligible** et **11 inéligibles** réparties sur **6 motifs
> distincts**, les deux sens sont vérifiés sur l'export : l'éligible y est, les 11 inéligibles n'y
> sont pas, et le témoin négatif distingue les deux cas (rendre l'un éligible le fait apparaître).
> Deux motifs supplémentaires ne produisent pas une absence mais un **refus de construction**, ce
> qui est plus fort. **Trois constats défavorables** subsistent et sont au §5.

---

## 1. État réel de la branche, mesuré et non cru

Journal : `preuves-20261205/00-etat-et-reference.log`

```
$ git ls-remote origin refs/heads/fix/sitemap-consulte-les-quatre-portes refs/heads/main
64d6980d7c8797e77bfb03d4e84c9ee87ddfbf86  refs/heads/fix/sitemap-consulte-les-quatre-portes
945e74a1c6556df0a1ec4776447bec1f04eab242  refs/heads/main

$ git merge-base --is-ancestor origin/main HEAD ; echo $?
0                      # la branche contient bien la pointe de main 945e74a
```

La branche **n'a pas bougé** : `64d6980`, comme annoncé, et elle contient `945e74a`.

État de référence de la suite du dépôt (build éditorial avec `postbuild`, sans quoi
`out/content-attribution-manifest.json` manque et un test rougit pour cette seule raison) :

```
$ CONTENT_PREVIEW_MODE=true pnpm build && pnpm test
 Test Files  65 passed (65)
      Tests  1159 passed | 41 skipped (1200)
```

**Les trois documents que le mandat demande de lire sont absents**, de la branche comme de `main` :
`AGENTS.md`, `docs/missions/V1-PLAN-DE-FERMETURE-20261204.md`,
`docs/engineering/epreuve-de-retrait.md`. La ligne 8 du tableau de fermeture V1 n'a donc pas été
lue à sa source ; je travaille sur son énoncé tel que le mandat le cite. La seule trace de la
doctrine dans le dépôt est un commentaire : `tests/a3r-sitemap-and-topic-hub.test.ts:43`.

---

## 2. Le corpus à deux sens, et d'où vient chaque motif

Construit par `scripts/epreuve/construire-corpus.py`. Un rôle par slug ; rien n'est écrit hors de
`content/managed-corpus/` et `content/insights/`, et l'appelant restaure depuis un instantané
(`trap … EXIT`, de sorte qu'une interruption ne laisse pas le corpus modifié).

Une page est rendue publiable par le minimum strict que `publication-pass.ts` exige :
`truth.publicationStatus="published"`, `seo.indexingIntent="index"`,
`provenance.sourceSha=a0efa146…` (entrée **CERTIFIED_MAIN** de `content/certified-lineage.json`,
jamais un sha inventé) et `provenance.sourceAuthority="CERTIFIED_MAIN"`.

| slug | rôle | motif, nommé depuis le code |
|---|---|---|
| `observatory-not-cms` | **éligible** | aucun — les quatre portes concluent |
| `truthcheck-unmovable-gate` | inéligible | `publication-status-not-publishable` + `non-git-provenance-not-authorized` (brouillon, intact) |
| `agent-protocol-immutable-frontiers` | inéligible | idem (brouillon, intact) |
| `authority-intelligence-not-ai-seo` | inéligible | idem (brouillon, intact) |
| `no-affirmation-without-evidence` | inéligible | idem (brouillon, intact) |
| `three-measures-never-one-score` | inéligible | idem (brouillon, intact — son autre rôle est au §4) |
| `three-dimensions-authority-presence` | inéligible | idem (brouillon, intact — son autre rôle est au §4) |
| `opportunity-brief-deterministic` | inéligible | `source-authority-mismatch` — déclare `CERTIFIED_CANDIDATE`, T0 résout `CERTIFIED_MAIN` |
| `observation-not-optimization` | inéligible | `fidelity-pass-failed` / `fidelity-not-measured` — le Markdown de référence est retiré du disque |
| `north-star-brief-acceptance` | inéligible | `fidelity-pass-failed` / `checked-in-body-does-not-match-recompiled` — Markdown altéré : la mesure a eu lieu et a échoué |
| `brief-to-decision-economics` | inéligible | `content-pass-failed` / `textos.article.claims-and-evidence` — `truth.claimIds` vide |
| `graduated-publication` | **à mesurer** | publiable aux quatre portes mais `seo.indexingIntent="noindex"` — la conjonction le lit-elle ? |

### Motifs d'inéligibilité que je ne couvre PAS, et pourquoi

Journal : `preuves-20261205/05-motifs-atteignables.log`

- `seo-indexing-intent-forbidden-for-status` — **inatteignable depuis le disque** : le contrat Zod
  refuse le document avant toute mesure (`indexingIntent=index requires publicationStatus=published`).
- `lifecycle-blocks-publication` — **inatteignable depuis ce chemin**. `insight-indexable.ts` appelle
  `evaluateLifecycle({ document, reviewWindowDays: null })`, sans `previous`.
  `SOURCE_CHANGED`, `MATURITY_CHANGED` et `NEEDS_REVIEW` exigent l'un ou l'autre : le seul état
  observable est `CURRENT`, mesuré sur les 12 documents plus la page éligible.
- `human-review-required` — **inatteignable depuis ce chemin** : `requireHumanReviewFor` n'est pas
  passé, donc vaut `[]`.
- `document-identity-mismatch` — inatteignable : les quatre verdicts sont dérivés du même document
  dans la même fonction.
- Le verrou **extérieur** `siteConfig.allowIndexing` n'est pas un motif d'inéligibilité de page ;
  il est ouvert délibérément dans toute l'épreuve (sinon on mesurerait le verrou en croyant mesurer
  les portes). Origine `https://epreuve.invalid` — adresse réservée RFC 2606, jamais une vraie.

---

## 3. Les deux sens, mesurés sur l'export

Commande : `bash scripts/epreuve/epreuve-sitemap-corpus.sh`
Journal complet : `preuves-20261205/01-sitemap-deux-sens.log` · code de sortie **0**

### 3a. L'état de référence, pour l'échelle

```
########## 0. ÉTAT DE RÉFÉRENCE — le corpus du dépôt, verrou d'indexation OUVERT ##########
URLs au sitemap : 2 · dont /insights/… : 0
    https://epreuve.invalid/
    https://epreuve.invalid/en
```

### 3b. Ce que les quatre portes disent, lu et non supposé

Extrait (les douze lignes sont au journal) :

```
ELIGIBLE   observatory-not-cms                    CONTENT=PASS FIDELITY=PASS SURFACE=PASS PUBLICATION=PASS
INELIGIBLE brief-to-decision-economics            CONTENT=FAIL FIDELITY=PASS SURFACE=PASS PUBLICATION=PASS
              motif: content-pass-failed
                 - textos.article.claims-and-evidence: TextOS article requires at least one claimId.
INELIGIBLE north-star-brief-acceptance            CONTENT=PASS FIDELITY=FAIL SURFACE=PASS PUBLICATION=PASS
              motif: fidelity-pass-failed
                 - checked-in-body-does-not-match-recompiled: …
INELIGIBLE observation-not-optimization           CONTENT=PASS FIDELITY=FAIL SURFACE=PASS PUBLICATION=PASS
              motif: fidelity-pass-failed
                 - fidelity-not-measured: no authoritative Markdown source at content/insights/observation-not-optimization.md
INELIGIBLE opportunity-brief-deterministic        CONTENT=PASS FIDELITY=PASS SURFACE=PASS PUBLICATION=FAIL
              motif: publication-pass-failed
                 - source-authority-mismatch: declared sourceAuthority=CERTIFIED_CANDIDATE differs from T0-resolved authority=CERTIFIED_MAIN.
```

### 3c. L'export servi

```
########## 3. L'EXPORT — reconstruction, puis lecture de out/sitemap.xml ##########
URLs au sitemap : 9
    https://epreuve.invalid/
    https://epreuve.invalid/en
    https://epreuve.invalid/insights
    https://epreuve.invalid/insights/graduated-publication
    https://epreuve.invalid/insights/observatory-not-cms
    https://epreuve.invalid/insights/topic/authority-observation
    https://epreuve.invalid/insights/topic/generation-and-publication
    https://epreuve.invalid/insights/topic/product-doctrine
    https://epreuve.invalid/insights/topic/quality-ledger-and-provenance
```

### 3d. Les deux sens, article par article

```
  OK      observatory-not-cms                    present  ÉLIGIBLE — les quatre portes concluent
  OK      truthcheck-unmovable-gate              absent   publication-status-not-publishable (brouillon)
  OK      opportunity-brief-deterministic        absent   source-authority-mismatch
  OK      observation-not-optimization           absent   fidelity-not-measured (Markdown absent)
  OK      north-star-brief-acceptance            absent   fidelity-pass-failed (Markdown altéré)
  OK      brief-to-decision-economics            absent   content-pass-failed
  OK      agent-protocol-immutable-frontiers     absent   brouillon intact
  OK      authority-intelligence-not-ai-seo      absent   brouillon intact
  OK      no-affirmation-without-evidence        absent   brouillon intact
  OK      three-measures-never-one-score         absent   brouillon intact
  OK      three-dimensions-authority-presence    absent   brouillon intact
  MESURÉ  graduated-publication                 present  seo.indexingIntent=noindex, publiable par ailleurs
          robots de la page rendue (out/insights/graduated-publication.html) : name="robots" content="noindex, follow"
```

### 3e. Le témoin négatif

```
########## 5. TÉMOIN NÉGATIF — rendre l'inéligible éligible change-t-il le sitemap ? ##########
  /insights/truthcheck-unmovable-gate : 0 (brouillon) → 1 (rendu publiable)
  URLs totales au sitemap : 9 → 11
  OK — l'instrument DISTINGUE les deux cas. L'absence du §4 est une absence, pas un aveuglement.
```

Deux URLs de plus et non une : l'article **et** son hub de thème. L'instrument distingue les deux
cas ; les onze absences du §3d sont donc des absences de ce qu'on a cherché, et non le silence d'un
motif qui ne trouve jamais rien.

### 3f. Les deux motifs qui ne produisent pas une absence mais un refus

`surface-not-allowed` et `source-authority-uncertified` ne font pas disparaître l'URL du sitemap :
ils font **échouer la construction du site**, parce que la route `/insights/[slug]` appelle elle
aussi `resolveContentSurface`.

```
########## 6. LES DEUX MOTIFS DE SURFACE — mesurés à part, car ils ARRÊTENT la construction ##########
  INELIGIBLE three-dimensions-authority-presence    CONTENT=PASS FIDELITY=PASS SURFACE=FAIL PUBLICATION=FAIL
                motif: surface-pass-failed
                   - … carries sourceSha 0000000000000000000000000000000000000000, which is not present in content/certified-lineage.json (fail-closed).
                motif: publication-pass-failed
                   - source-authority-uncertified: …
  INELIGIBLE three-measures-never-one-score         CONTENT=PASS FIDELITY=PASS SURFACE=FAIL PUBLICATION=FAIL
                motif: surface-pass-failed
                   - … does not allow surface "reference" (allowedSurfaces gate).
                motif: publication-pass-failed
                   - surface-not-allowed: …
  --- construction sur ce corpus ---
  REFUS : UncertifiedProvenanceError]: document
  code de sortie de la construction : 1
  OK — la construction REFUSE plutôt que d'omettre silencieusement : l'échec se voit.
```

C'est plus sûr qu'une omission, et c'est à l'actif de la branche : une construction qui échoue se
voit, une page omise en silence ne se voit pas.

---

## 4. L'épreuve de retrait appliquée aux quatre portes

Commande : `bash scripts/epreuve/epreuve-retrait-des-portes.sh`
Journal : `preuves-20261205/02-retrait-des-quatre-portes.log`

Chaque porte est retirée de la **conjonction**, une à la fois : son verdict reste calculé et
lisible, mais `decideIndexable` ne le consulte plus. Deux conséquences sont mesurées — la suite de
tests du dépôt rougit-elle, et un inéligible du corpus d'épreuve devient-il éligible ?

| porte retirée | suite du dépôt (corpus de 12 brouillons) | corpus d'épreuve |
|---|---|---|
| `CONTENT_PASS` | **1159 passed, 0 failed — rien ne rougit** | **+1** page éligible → la porte décide |
| `FIDELITY_PASS` | 1 failed (`sitemap-quatre-portes` › « une source ABSENTE rend NON MESURÉ ») | **+2** → la porte décide |
| `SURFACE_PASS` | **1159 passed, 0 failed — rien ne rougit** | **±0 — aucun changement** |
| `PUBLICATION_PASS` | 3 failed (`a3r-sitemap-and-topic-hub` + 2 de `sitemap-quatre-portes`) | **+7** → la porte décide |

Les quatre portes sont bien **appelées** — le journal montre les quatre verdicts calculés pour
chaque document, et `app/sitemap.ts:37` passe par `insightIsIndexable`. Mais « appelée » n'est pas
« décide ». Trois décident, mesuré. La quatrième, voir §5.2.

---

## 5. Les trois constats défavorables

### 5.1 — Un article qui demande `noindex` entre au sitemap public

**Mesuré.** `graduated-publication`, rendu publiable mais portant `seo.indexingIntent="noindex"`,
est jugé indexable par la conjonction et son URL **figure dans `out/sitemap.xml`**, tandis que la
page qu'il sert émet `<meta name="robots" content="noindex, follow">`. Le sitemap dit « indexe
ceci », la page dit « ne l'indexe pas ».

L'information n'est pas absente, elle est **jetée** : `resolveContentSurface` calcule
`metadata.effectiveIndexing` et `metadata.indexingDowngraded`
(`resolve-content-surface.ts:128-134`), et `decideIndexable` ne lit ni l'un ni l'autre. Les quatre
reason codes de `indexable.ts:41-46` ne comportent aucun motif d'intention d'indexation.

C'est exactement la forme du défaut que cette branche corrige : un en-tête qui promet et une
fonction qui ne lit pas. Ici l'en-tête de `app/sitemap.ts:13` s'intitule « éligibilité des insights
au sitemap public » — l'intention éditoriale de non-indexation est une condition d'éligibilité que
personne ne consulte.

Pour la V1 autonome, c'est le cas qui m'inquiète le plus : il ne demande aucune erreur de
manipulation. Il suffit qu'un rédacteur publie un article en demandant `noindex` — un retrait, une
page de transition, un texte réservé — pour que son URL parte au sitemap public.

### 5.2 — `SURFACE_PASS` est décorative pour la décision du sitemap

**Mesuré et lu.** Son retrait ne change aucune décision et ne fait rougir aucun test.

Lu dans le code : `resolveContentSurface` ne lève que **deux** exceptions —
`SurfaceNotAllowedError` (étape 1, `allowedSurfaces`) et `UncertifiedProvenanceError` (étape 2,
lignée T0). `resolveBlocks` et `compositionSignature` ne lèvent pas. Or `PUBLICATION_PASS` refuse
sur **les mêmes deux conditions** (`surface-not-allowed`, `source-authority-uncertified`), et
exige en outre un `sourceSha` certifié, puisque `insight-indexable.ts` ne passe jamais
`authorizeNonGitProvenance`. Autrement dit : `PUBLICATION_PASS` ⟹ les deux préconditions de
`resolveContentSurface`.

Mesuré : balayage de 10 mutations × 12 documents = **120 cas**
(`preuves-20261205/03-surface-peut-elle-decider.log`) :

```
cas mesurés : 120  (refusés par le contrat Zod avant mesure : 0)
  SURFACE=FAIL PUBLICATION=FAIL : 24 cas
  SURFACE=PASS PUBLICATION=FAIL : 24 cas
  SURFACE=PASS PUBLICATION=PASS : 72 cas

AUCUN cas où SURFACE=FAIL et PUBLICATION=PASS.
```

**Nuance, et elle est importante : la porte n'est décorative que pour cette décision-là.** La sonde
que `app/sitemap.ts` lui donne est `resolveOnlySurfaceProbe`, qui résout sans rendre — contrainte
de plateforme réelle, Next refusant `react-dom/server` dans un module de route, et l'écart est
**déclaré** dans l'en-tête du module (`insight-indexable.ts:72-76`), ce qui est à l'actif de la
branche. `scripts/a3r-report.ts` passe la sonde complète (`sondeDeSurfaceComplete`, ligne 82), où
une exception du rendeur après résolution réussie serait attrapée. La porte y est donc discriminante.
Ce qu'il faut écrire : **telle que le sitemap la consulte, SURFACE_PASS n'ajoute aucune décision.**
La conjonction du sitemap est, en pratique, une conjonction à trois portes.

### 5.3 — `CONTENT_PASS` décide, mais aucun test du dépôt ne le témoigne

Son retrait laisse la suite entièrement verte (1159 passed). Il **décide** pourtant : +1 page sur
le corpus d'épreuve. Le témoin manque parce que, sur le corpus du dépôt, `CONTENT_PASS` est vert
pour les douze documents — c'est précisément la protection accidentelle que la branche a su nommer
pour `PUBLICATION_PASS`, et qui subsiste pour `CONTENT_PASS`.

### Deux remarques d'outillage, moins graves

- **Les épreuves de la branche ne sont câblées nulle part.** `scripts/epreuve-sitemap-portes.sh` et
  `scripts/epreuve-deux-revisions.sh` ne sont cités ni par `package.json`, ni par
  `.github/workflows/ci.yml`, ni par aucun autre script (`grep -rn 'epreuve'` hors de
  `scripts/epreuve/` : aucune occurrence). La CI lance `pnpm verify:delivery` et
  `pnpm verify:product-manifest`. Ce sont des **productrices de preuve à la main**, pas des gardes.
- **Le témoin positif de l'épreuve de la branche ne témoigne pas du bon instrument.**
  `scripts/epreuve-sitemap-portes.sh` tourne et conclut (journal
  `preuves-20261205/04-epreuve-de-la-branche.log`, code 0), mais son §2 affiche
  `<loc>https://epreuve.invalid/</loc>` — l'URL d'accueil. Le motif dont l'absence est ensuite
  constatée est `/insights/<slug><`, et celui-là n'est jamais montré trouvant quelque chose. Par
  ailleurs son §3 ne donne pas de `sourceSha` certifié à l'article, de sorte que le refus observé
  vient de `non-git-provenance-not-authorized` et non d'une porte qui se serait ouverte sans lui.
  C'est exactement le manque que le §3e comble ici.

---

## 6. Ce que je conclus, et ce que je ne conclus pas

**Je conclus**, sur le corpus décrit au §2, que le sitemap de `64d6980` mesure dans les deux sens :
une page éligible y entre, onze pages inéligibles réparties sur six motifs n'y entrent pas, deux
motifs de plus font refuser la construction, et l'instrument distingue les deux cas. Le défaut que
la branche visait — un filtre à deux champs sous un en-tête qui promettait quatre portes — est
réellement corrigé : `PUBLICATION_PASS`, `FIDELITY_PASS` et `CONTENT_PASS` décident, mesuré par
retrait.

**Je ne conclus pas** que la ligne 8 est levée pour la V1 autonome. Trois choses manquent, dans cet
ordre :

1. Un article publié qui demande `noindex` part au sitemap public (§5.1). Pour un pilote supervisé,
   un humain le verrait. Pour une V1 autonome, rien ne l'arrête.
2. `SURFACE_PASS` n'ajoute aucune décision au sitemap. Ce n'est pas un défaut de sûreté — c'est une
   promesse de quatre portes dont une est inopérante, et c'est à écrire plutôt qu'à corriger.
3. `CONTENT_PASS` décide sans témoin dans la suite. Le corpus du dépôt ne peut pas le montrer ; il
   faut un corpus fabriqué, c'est-à-dire exactement l'outillage de cette épreuve.

**Je n'ai pas lu** `AGENTS.md`, `docs/missions/V1-PLAN-DE-FERMETURE-20261204.md` ni
`docs/engineering/epreuve-de-retrait.md` : ils n'existent ni sur la branche ni sur `main` (§1). Si
l'énoncé de la ligne 8 impose des conditions que le mandat ne cite pas, je ne les ai pas vérifiées.

---

## 7. Reproduire

```bash
git clone https://github.com/gangster-nerd/textos-site && cd textos-site
git fetch origin fix/sitemap-consulte-les-quatre-portes
git checkout 64d6980
pnpm install --frozen-lockfile

# référence
CONTENT_PREVIEW_MODE=true pnpm build && pnpm test

# les deux sens sur l'export            (~3 constructions, ~2 min)
bash scripts/epreuve/epreuve-sitemap-corpus.sh

# le retrait des quatre portes          (~5 passes de tests, ~3 min)
bash scripts/epreuve/epreuve-retrait-des-portes.sh

# SURFACE_PASS peut-elle décider ?      (~5 s)
pnpm exec tsx scripts/epreuve/porte-de-surface-decide-t-elle.ts

# quels motifs sont atteignables ?      (~5 s)
pnpm exec tsx scripts/epreuve/motifs-atteignables.ts
```

Les scripts de `scripts/epreuve/` écrits pour cette mesure, et les journaux de
`preuves-20261205/`, sont commis sur la branche **`claude/preuve-sitemap-corpus-deux-sens`**,
partie de `64d6980`. Cette branche **n'a pas été poussée** : la session n'a qu'un accès en lecture
au dépôt, et la demande d'accès en écriture a été refusée. Elle existe donc dans ce conteneur
seulement, et le conteneur est éphémère.

Ce commit **n'ajoute et ne modifie aucun fichier du dépôt** : il ne contient que des fichiers
nouveaux sous `scripts/epreuve/` et `preuves-20261205/`. `app/`, `lib/`, `content/` et `tests/`
sont intacts — chaque épreuve restaure le corpus depuis un instantané sous `trap … EXIT`.
`fix/sitemap-consulte-les-quatre-portes` est toujours à `64d6980`, et `main` à `945e74a` ; ni l'une
ni l'autre n'a été touchée, et rien n'a été publié.
