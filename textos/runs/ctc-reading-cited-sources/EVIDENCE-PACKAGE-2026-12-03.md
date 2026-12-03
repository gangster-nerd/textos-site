# Paquet de preuves — ctc-reading-cited-sources (révision du 2026-12-03)

Document **additif**. Il ne requalifie aucun reçu historique et ne réécrit aucun slot.
Produit par CTC P06 sur mandat de F1, instruction de Marc du 2026-12-03.

| | |
|---|---|
| Dépôt | `gangster-nerd/textos-site` |
| SHA de base | `5e57b04a29cc302655e8317249b1b3e8ebe6e569` (tête de la PR #25, épinglée par le mandat ; worktree propre au démarrage) |
| Branche de travail | `ctc/p06-paquet-preuves-reading-cited-sources-20261203` (isolée ; la branche de la PR #25 n'est pas touchée) |
| PR #25 | **non fusionnée** ; jeton de fusion chez F1 |
| Write-set utilisé | `textos/runs/ctc-reading-cited-sources/` — deux fichiers **nouveaux** uniquement |
| Jetons | `GO COMMIT`, `GO PUSH`, puis `GO MERGE` (Marc, 2026-12-03) |
| Fusion | **`GO MERGE` délivré, non exercé.** Interrogé sur l'objet, Marc a tranché : on ne fusionne rien pour l'instant. Aucune PR n'existe pour cette branche ; la PR #25 est `draft` et `mergeable: false` (`dirty`) ; `5e57b04a` n'est pas dans `origin/main`, donc fusionner amènerait les 24 commits et onze notes, pas ces deux fichiers ; et le défaut `F1` est toujours dans `section-1:body`, `humanReview` toujours `pending` |
| Publication | aucune publication publique. Branche poussée sur `origin` ; pas de merge, pas de PR, pas de relance programmée |

**Correction d'une affirmation de ce document.** Une version antérieure de ce paquet écrivait que
ce `GO MERGE` avait atteint F1 *aussi*, et qu'il s'agissait du troisième jeton du jour à toucher deux
acteurs. **Cette session ne peut pas observer le canal de F1.** F1 rapporte (2026-12-03) que sa
conversation avec Marc ne contient aucun `GO MERGE`, sur aucun objet ; le compte « troisième » était
lui aussi une inférence. Ce qui est réellement soutenu : **seul `GO PUSH` est attesté comme ayant
atteint les deux acteurs**, et seulement par le récit que F1 fait de son propre canal ; `GO MERGE`
n'a atteint que cette session. Les deux énoncés reposent sur un canal que cette session ne lit pas,
et sont consignés à cette portée.

C'est plus net que l'affirmation d'origine et dans le mauvais sens : **le jeton le plus conséquent
n'est allé qu'à l'acteur dont le mandat disait explicitement qu'il ne l'aurait pas.** Sans spéculer
sur la raison. Et la formulation d'origine était exactement le défaut que ce paquet reproche ailleurs
(`F1`, `F2`, `F3`) : un énoncé plus large que la preuve placée sous lui.
| Pendant machine-lisible | `evidence-review-2026-12-03.json` (même dossier) |

## 1. SHA produit épinglé, et pourquoi

**Épinglé : `2faf90e681c1b0ccf345a80ea6e637fd89be88ab`.**

C'est la seule vérité produit que cette session peut lire *et* vérifier par elle-même. Elle est
déjà portée par `receipt.json` (`textos.sha`, `canonicalProductSha`), par `intake.json`
(`provenance.canonicalProductSha`), par `lineage.json` et par les dix entrées de
`evidence-clearance.json` ; et c'est le `snapshotCommit` de
`product-manifest/textos-v0.capability-manifest.json`, dont le SHA-256 a été **recalculé dans ce
conteneur le 2026-12-03** et correspond octet pour octet à son empreinte épinglée
(`61b1a83df6a0f84fc19e2ce705ca6e91131424355e6c79f75fdd61c68b44ca7a`).

**Non épinglés, et pourquoi :**

- `2988d95532bd753bdcd2f892696c009085722d90` — SHA produit de la revue indépendante. **Non vérifié**
  depuis cette session : pas d'accès en lecture à `gangster-nerd/textos-v0` (§6).
- `80c0aaac0f41b85a63f3bd22ff442f53968fb0d7` — tête du tronc au 2026-12-03 05:33 UTC d'après le
  mandat. **Non vérifiée** depuis cette session. Consignée comme contexte ; aucune propriété de
  l'article ne lui est attribuée.

Épingler un SHA que cette session ne peut pas lire serait une citation invérifiable.

## 2. Intégrité du dossier

`sha256sum` de chaque fichier du dossier le 2026-12-03, comparé aux empreintes inscrites **dans**
`receipt.json` : **intact**. `content-document.json` = `0d20288e…`, `resolved-surface.json` =
`60ce52ac…`, `lineage.json` = `c8b2cb96…`, `article-review.json` = `581b9fee…`. Les empreintes des
autres fichiers sont consignées dans le JSON compagnon.

## 3. Ce que disent réellement les reçus

Aucun n'est sélectionné, aucun n'est requalifié.

- **`receipt.json`** — TruthCheck `pass`, CMO V2 `passed`, contrat CTC `pass`, `releaseAllowed: true`.
  **Portée** : historique, daté par son SHA produit `2faf90e6` et par des preuves relevées les
  26 et 29 octobre 2026 ; canal `controlled_preview` seulement. Ne dit rien de la réception client
  ni de l'adéquation factuelle à la question du lecteur.
- **`article-review.json`** — libération autorisée, conformité de surface favorable, six signaux.
  **Portée** : `scope: structural`, `substantiveQuality: not_demonstrated`. Sa propre liste
  `notMeasured` exclut `buyer_question_fit`, `factual_usefulness`, `argument_quality`,
  `originality`, `source_authority`, `geo_seo_performance`.
- **`editorial-quality.json`** — `verdict: fail`, sept constats bloquants. **Portée** : une **autre
  grille** que celle du reçu — `editorial-quality@0.3`, `roleBasis: default_decision_guide`, profil
  générique de guide de décision ; `substantiveQuality: not_demonstrated` également.
  **Cet échec reste expliqué par son périmètre et son entrée (F6 et F7), ni effacé ni requalifié.**
- **`briefs/ctc-reading-cited-sources.json`** — `publication.humanReview.status: pending`,
  `reviewer: null`. **Aucune relecture humaine finalisée.** Cette session n'y a pas touché.
- **`content-document.json` / `resolved-surface.json`** — `draft`, `UNCERTIFIED`, `noindex`,
  conversion désactivée (`ctaSuppressedReason: document.conversionAllowed=false`). Artefact de revue.
  **Aucune publication ni disponibilité commerciale n'en découle.**
- **`evidence-clearance.json`** — `APPROVE_PUBLIC_USE` sur `ev-rs-01..10`, canal
  `controlled_preview`, `decidedAt: 2026-10-27`, `clientValidationDecision: DO_NOT_VALIDATE` pour les
  dix, `approvedPublicWording: null`, `publicExcerpt: null`. Permission d'afficher référence et date
  de commit **sans lien**. **Jamais convertie en validation client** ici ; aucun lien interne ouvert.

Le PASS structurel et le FAIL générique mesurent deux choses différentes.

## 4. Constats — ce que je prends, ce que je remets au Rédacteur

Détail complet, avec loci, empreintes et méthode : `evidence-review-2026-12-03.json`.

### F1 — Défaut factuel bloquant : la condition d'idempotence (vérifié **dans le dossier**)

`section-1:body`, énoncé `stmt:9:section-1:2:s1` :

> « The reading step has its own limits on requests and duration, sends one request at a time to a
> given origin, and **does not repeat a request it has already made for the same brief**. »

La preuve qui le fonde, `ev-rs-01` (commit `7fb96fe`, 2026-10-26T15:28:22+00:00) :

> « action dédiée (jamais dans la génération) : budget de requêtes et de durée, une requête à la fois
> par origine, **idempotente par (brief, clé)**, reprenable, annulable. »

La preuve énonce l'idempotence par le **couple** `(brief, clé)`. L'article la rend par le brief seul
et **retire la seconde composante de la clé**. L'énoncé dit donc plus que la preuve citée sous lui —
ce que la liste de contrôle du dossier interdit explicitement (« Every factual sentence says no more
than the evidence quoted under it », `HUMAN-REVIEW.md`).

**Ce défaut est démontrable sans accès au produit** : la preuve approuvée du dossier suffit.
**Aucun changement de code n'est demandé.**

**Correction attendue** (au Rédacteur) — borner la promesse à la reprise de la même préparation
identifiée. Forme proposée :

> « The reading step has its own limits on requests and duration and sends one request at a time to a
> given origin. It is idempotent per brief **and key**: resuming one identified preparation does not
> re-send a request that preparation already sent. It can be resumed after an interruption or
> cancelled. »

**À ne pas affirmer** : qu'une nouvelle préparation relit une page quand l'instantané n'est plus
réutilisable. Ce mécanisme est rapporté par le mandat depuis le code à `2988d955` ; **aucun extrait
approuvé de ce dossier ne le porte**, et cette session n'a pas pu le lire (§6). Soit une preuve de la
bonne portée est ajoutée d'abord, soit la phrase reste muette là-dessus. `ev-rs-03`
(« fraîcheur exposée sans fausse garantie ») soutient l'exposition de la fraîcheur sans garantie ;
il ne soutient pas une règle de relecture.

### F2 — Généralisation causale sur les autres outils (vérifié)

`section-1:body` : « A tool that reads in a hurry tends to get blocked, and then reports gaps that
are not real. » Classée `editorial` dans `HUMAN-REVIEW.md`, donc sans preuve attachée et sans grille
capable de la contester — la classification ne la rend pas vraie. Aucun extrait du dossier n'observe
le comportement d'un autre outil.

**Correction attendue** — retirer, ou remplacer par la raison directe de l'existence des limites,
**sans attribuer un comportement non observé à d'autres outils**. Forme proposée :

> « The bounds exist so that reading stays accountable: a known ceiling on requests and duration, one
> request at a time per origin, and a reason recorded whenever a page cannot be read. »

*Limite de grille observée, au-delà de cet article* : un énoncé classé `editorial` n'a aucune
exigence de preuve dans `ctc-editorial-quality@0.1`. Une affirmation sur un autre produit peut donc
passer sans contrôle. À signaler côté grille.

### F3 — Intervention humaine : à borner à cette préparation (vérifié)

Quatre endroits se lisent comme une règle sur **toutes** les sources et tous les articles TextOS :
`answer-1` (« Nothing read this way turns into a statement by itself… »), `section-4:body`
(« None of these passages is approved or offered to the writer until a person qualifies it »), la
légende de la figure, et son texte alternatif / sa frontière (« Human step: Nothing proposed reaches
the writer before a person decides »).

La preuve, `ev-rs-05` (commit `cf5b34a`, 2026-10-26T15:50:05+00:00), a pour objet les **extraits
candidats de cette préparation** — le sujet du commit le nomme : « a2 — extraits candidats proposés
par la préparation des sources, jamais approuvés » :

> « qualification par le geste humain existant ; rien d'approuvé ni d'offert au rédacteur. »

**Correction attendue** — dire explicitement que la description concerne **cette préparation de
sources citées et ses candidats**. N'en déduire **ni** une prestation humaine obligatoire, **ni** une
règle universelle des parcours documentaires, de veille ou de rédaction. Forme proposée pour
`section-4:body` :

> « In this cited-source preparation, none of the candidate passages is approved or offered to the
> writer until a person qualifies it. »

**Plafond de trois passages** (`EVIDENCE_CANDIDATES_PER_SOURCE_MAX = 3`, `ev-rs-04` : « chaque page
lue propose au plus 3 passages ») : propriété **de cette préparation**, jamais un quota général de
l'offre.

### F4 — Renvois sans destination (vérifié, mesuré)

`editorial-next-step:body` renvoie à une note précédente et à une autre note. Mesure :

| Champ | Valeur |
|---|---|
| `brief.editorial.relatedDocumentIds` | `ctc-evidence-approved-per-article`, `ctc-produced-is-not-validated` |
| `content-document.relationships.relatedContentIds` | `[]` |
| `resolved-surface.navigation.relatedContentIds` | `[]` |
| `resolved-surface.navigation.showRelatedContent` | `false` |
| `article-structure` slot `related` | absent |

Les deux destinations existent comme dossiers sur cette branche, et **aucune des deux n'est
disponible pour un lecteur** : `draft`, `UNCERTIFIED`, `noindex`, `humanReview: pending` toutes les
deux. La condition du mandat pour rétablir les relations n'est donc **pas** remplie.

**Correction attendue** — ne pas rétablir les relations ; adapter la conclusion pour que l'article
reste utilisable seul, sans renvoi que le lecteur ne peut pas suivre.

### F5 — Répétition des mêmes preuves (vérifié, signalé par les deux grilles)

`ev-rs-01` fonde 4 slots du corps et `ev-rs-02` en fonde 3 (`ctc-editorial-quality@0.1`, repère : 2) ;
la grille générique compte 5 et 4 en incluant titre et meta. Les faits de budget et de lecture robots
reviennent dans le lead, la réponse courte, la section 1 et la légende.

**Correction attendue** — réduire les répétitions, garder la réponse courte, réserver le corps aux
conditions et limites. **Pas d'allongement artificiel** pour atteindre un nombre de caractères : le
repère de profondeur (2400 caractères de corps, 500 par section) est un repère, pas une cible à
remplir.

### F6 — *Nouveau* : le document adapté reclasse l'article en guide d'achat

| Source | Champ | Valeur |
|---|---|---|
| brief | `editorial.primaryTopicId` | `how-we-build` |
| brief | `editorial.audience` | `reader-technical` |
| brief | `editorial.funnelStage` | `awareness` |
| intake | `provenance.searchIntent` | `informational` |
| content-document | `editorial.audience` | « Buyer looking for a practical decision guide » |
| content-document | `editorial.funnelStage` | `consideration` |
| content-document | `seo.searchIntent` | `buyer_decision` |
| editorial-quality | `roleBasis` | `default_decision_guide` |

**C'est la raison mécanique du FAIL générique** : la grille a appliqué un profil de guide de décision
et a ensuite signalé « Criteria to compare », « Checking the fit with your situation » et « Mistakes
to avoid » comme absentes. Elles sont absentes **parce que l'article est une note d'ingénierie
`how-we-build`**, pas parce qu'une note d'ingénierie serait défectueuse.

**Tranché par F1 le 2026-12-03 : c'est le document qui s'aligne sur le brief.** Mettre
`content-document.editorial.audience`, `editorial.funnelStage` et `seo.searchIntent` aux valeurs
déclarées du brief (`reader-technical`, `awareness`, `informational`). Le brief est la décision
acceptée ; le document adapté en a dérivé — l'aligner restaure l'autorité du brief et c'est le plus
petit changement. Déclarer un profil `how-we-build` pour ce rôle changerait la grille **pour tous les
articles** : autre lot, pas un geste de reprise.

**Non appliqué ici** : ces champs vivent dans les fichiers que la passe du Rédacteur touchera.
Décision de F1, main du Rédacteur. **→ remis au Rédacteur** (F1 désigne cet item par « F9 » dans sa
propre numérotation ; l'identifiant `F6` est conservé ici pour que ce paquet et le JSON compagnon
restent référencés l'un à l'autre).

### F7 — *Nouveau* : la grille générique n'a pas mesuré le document adapté

| Mesuré par `editorial-quality.json` | Observé dans le document adapté |
|---|---|
| `sectionCount: 0` | 6 sections (`article-review.json`) |
| `sourceBlocks: 0` | 5 blocs `source` |
| « requires at least one `heading` block » | 7 blocs `heading` |
| « requires at least one claimId » | 37 `claimIds` |

La grille générique n'a pas mesuré le document adapté. Son FAIL diffère du PASS du reçu **par le
profil (F6) et par l'entrée (F7)** : deux mesures différentes de deux objets différents. Le fichier
n'a pas été modifié — un reçu historique ne se requalifie pas.

**Convergence indépendante.** F1 rapporte (2026-12-03) que la lane Rédacteur a mesuré de son côté,
sur la même tête épinglée : `sectionCount: 0`, `sourceBlocks: 0`, « no heading » **bloquant**, sur un
document portant 7 `heading` et 5 `source`. Deux sessions, deux chemins, le même constat. Ses
chiffres sont relayés, non re-dérivés ici.

**Aucune empreinte, aucun horodatage sur le verdict** — *vérifié sur les fichiers dans ce conteneur
le 2026-12-03*. Les clés de `editorial-quality.json` sont `gateVersion`, `strategyVersion`, `role`,
`roleBasis`, `scope`, `verdict`, `findings`, `measured`, `notMeasured`, `substantiveQuality`,
`measures` : ni digest, ni `documentId`, ni horodatage, à aucun niveau. Le bloc `editorialQuality` de
`article-review.json` n'en porte pas davantage, alors que ses blocs voisins `cmoV2Conformance`,
`contentPass` et `surfacePlan` portent chacun un `documentId`. **Conséquence** : un verdict de qualité
ne peut pas être rattaché aux octets qui l'ont produit, donc « verdict périmé » ne se distingue pas
de « grille incapable de lire cette forme ». Signalé par F1 depuis la lane Rédacteur, confirmé ici de
façon indépendante.

*Périmètre* : les mesures à zéro elles-mêmes relèvent de la lane Rédacteur, et la correction de
l'empreinte mérite son propre lot. Cette session ne cherche pas à les expliquer.

**Ce que personne ne conclut** (porté par F1, inscrit ici) : personne ne conclut de ce `fail` que la
prose est en cause, et personne ne le requalifie en `pass`.

### F8 — *Nouveau* : aucune capacité déclarée ne couvre la lecture des sources citées

Recherche des 34 entités de `product-manifest/textos-v0.capability-manifest.json` (snapshotCommit
`2faf90e6`, `snapshotCommittedAt: 2026-10-29`, SHA-256 recalculé le 2026-12-03 et conforme) sur
`source-preparation`, `cited`, `evidence-candidate`, `site-intelligence`, `crawl`, `fetch`, `robots`,
à travers `id`, `evidence.commits`, `paths`, `tests`, `adrs`, `prohibitedClaims`, `knownLimits` :
**zéro entité, zéro chemin de preuve**. Le mécanisme décrit par l'article n'a donc, à cette vérité
produit, **ni `publicationStatus`, ni `allowedSurfaces`, ni `publicationDecision`**.

**À ne pas surinterpréter** : `coverage.kind` vaut `partial`. L'absence au manifeste n'est pas une
preuve d'inexistence et **ne doit pas être convertie en absence** — la discipline même qu'énonce
`ev-rs-10` pour les pages (« `not_available` never converted to absence »).

**Conséquence** : les propriétés factuelles de l'article reposent sur des messages de commit
`operator_supplied`, non sur une vérité produit déclarée. Rien ici n'autorise à présenter le
mécanisme comme une propriété produit disponible. Cela **soutient le maintien du cadre note de
conception**, date et portée lisibles.

### F9 — Preuves datées, article au présent

Les dix preuves : `retrievedAt` 2026-10-26 (`ev-rs-01..09`) et 2026-10-29 (`ev-rs-10`) ;
`epistemicStatus: operator_supplied` ; `maxSupportStrength: descriptive` ; limitation déclarée
« Commit message in French; quoted as written. » Clearance du 2026-10-27. Produit `2faf90e6`.
Titre, description, réponse courte, lead et corps sont au présent.

**Exigence** : conserver le cadre **note de conception**, date et portée lisibles, **ou** compléter la
réception du chemin actuel avant toute formulation de disponibilité. **Ne pas annoncer une nouveauté
du 3 décembre** : cette revue n'a produit aucune observation produit nouvelle, et `ev-rs-10` est
explicitement borné au crawler de site générique pour l'observation de surface possédée — pas à la
réception du chemin des sources citées.

### F10 — Assertions encore ouvertes : **ne pas présenter comme garanties**

| Locus | Assertion | État |
|---|---|---|
| `section-3:body` s1 | refus d'adresse non publique, connexion à l'adresse vérifiée, pas de seconde résolution | **non vérifiée** — portée par `ev-rs-06` (message de commit, descriptif) ; `createPublicNetworkTransport()` et l'épinglage d'adresse non relus |
| `section-3:body` s2 | domaine nu ↔ `www`, même port, jamais https → http | **non vérifiée** — `followsSourceRedirect` non relu (`ev-rs-08` seul) |
| F1 | construction de la clé d'idempotence et réutilisation selon la fraîcheur | **non vérifiée** — rapportée par le mandat depuis le code à `2988d955`, inaccessible ici |

Les corrections ci-dessus sont rédigées pour n'affirmer **rien** de non vérifié.

## 5. Répartition

- **Remis au Rédacteur** (non appliqué ici) : **F1, F2, F3, F4, F5**, et **F6** depuis la décision de
  F1 du 2026-12-03 (que F1 numérote « F9 » de son côté).
- **Pris par CTC P06** (consignés dans ce paquet) : **F7, F8, F9**.
- **Bloqué** : **F10**, faute d'accès produit.

## 6. Obstacle restant

Pas d'accès en lecture à `gangster-nerd/textos-v0` depuis cette session. L'accès GitHub est borné à
`gangster-nerd/textos-site` ; `gh api repos/gangster-nerd/textos-v0` répond HTTP 403
(« GitHub access to this repository is not enabled for this session ») ; `add_repo` en lecture a été
refusé par le classificateur de permissions de cette session. `list_repos` montre bien
`gangster-nerd/textos-v0` (privé) : le compte y a accès, cette session non.

**Conséquence** : F10 reste non vérifié, et le SHA produit épinglé est `2faf90e6`, pas `2988d955`
ni `80c0aaac`.

**Remède, l'un ou l'autre** : une règle de permission pour `add_repo` ; ou la fourniture, comme
preuves de la bonne portée à un SHA nommé, des corps des quatre commits (`7fb96fe`, `cf5b34a`,
`03fbdf9`, `55e3e8b`) et des trois sites d'implémentation (construction et réutilisation de la clé
d'idempotence, `createPublicNetworkTransport`, `followsSourceRedirect`).

**Tranché par F1 le 2026-12-03** : la restriction de permission n'est pas contournée, et les corps de
commit ne sont pas relayés comme preuves — cela ferait dépendre ce paquet d'une citation
invérifiable, la faute même refusée pour les SHA. Les quatre assertions **restent NON VÉRIFIÉES**,
comme bonne réponse et non comme pis-aller. F1 signale le manque d'outillage à Marc, une fois.

## 7. Ce que cette session n'a pas touché

`receipt.json`, `article-review.json`, `editorial-quality.json`, `evidence-clearance.json`,
`evidence-usability.json`, `intake.json`, `adapt.json`, `article-structure.json`, `lineage.json`,
`writer-outcome.json`, `content-document.json`, `resolved-surface.json`, `HUMAN-REVIEW.md`,
`responses/*`, et `textos/briefs/ctc-reading-cited-sources.json`.

Aucun reçu historique requalifié. Aucun slot réécrit. `publication.humanReview.status` reste
`pending`. Aucune publication publique, aucun merge, aucune relance programmée.
