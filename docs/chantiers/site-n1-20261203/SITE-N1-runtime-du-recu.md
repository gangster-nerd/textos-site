# SITE-N1 — Le reçu déclare le runtime sur lequel il a été produit

**Date** 03/12/2026 · **Branche** `chantier/site-n1-runtime-du-recu`
**Base** `f1/ci-node-24-20261203`, elle-même issue de `origin/main` — voir §7.
**Write-set** `gangster-nerd/textos-site` seul, sur branche isolée. Rien n'est fusionné, aucune PR.

---

## 1. Le défaut, mesuré

Le reçu de livraison enregistrait déjà `node: process.version` — et ne le comparait à rien.
Un reçu pouvait donc affirmer `PASS` sans jamais dire **« sur un autre runtime que la production »**.

Mesures du 03/12/2026, toutes refaites à la source :

| Ce qui exécute | Version de Node | Où c'est déclaré |
|---|---|---|
| Production (projet Vercel `textos-site`) | `24.x` | console Vercel, lu par l'API v9 |
| CI GitHub (`ci.yml`, 2 jobs) | **22** | `node-version: 22`, en dur |
| Conteneur de lane, shell non interactif | `v22.23.5` | aucune déclaration |
| Conteneur de lane, après `PATH=/opt/node24/bin:$PATH` | `v24.22.3` | aucune déclaration |
| `package.json` `engines` · `.nvmrc` · `.node-version` · `vercel.json` | — | **absents** |

**Le dépôt n'était pas « sans épingle » : il épinglait 22, et la production tourne en 24.x.**
Personne ne pouvait le voir, faute d'une référence à comparer. Les deux portes rapportées `PASS`
plus tôt dans la journée avaient tourné sous Node 22 sans que la condition soit dite — c'est
l'incident qui a ouvert ce lot, et il est de notre fait, pas d'un outil manquant.

## 2. État de l'art (O6)

**Recherché avant de concevoir.** Le mécanisme existe déjà dans la maison :
`textos-v0:scripts/ops/local-ci.sh`, lignes 74-82, tronc `cert/textos-v1-e2e-20261023` @ `b4508864`.
Il lit `.nvmrc`, compare le **majeur** seul, affiche l'écart, l'inscrit au reçu (`nodeExpected`,
`nodeMatch`) et **ne bloque pas**. Son en-tête documente l'incident jumeau du 22/11/2026 : « les
gates du 22/11 ont tous certifié sur Node 22 un candidat que Vercel exécute en 24.x ».

**Repris, non réinventé.** Même sémantique, à l'identique, y compris le comportement sur une
référence non exprimée en majeur nu. Deux écarts, tous deux justifiés :

- **Emplacement.** Chez `textos-v0` le reçu est écrit par le shell ; ici il est écrit en TypeScript
  par `scripts/verify-delivery.ts`. Le mécanisme est donc une fonction pure dans
  `scripts/delivery-certification.ts`. Placer le contrôle dans `scripts/local-ci.sh` aurait laissé
  un trou : `pnpm verify:delivery` est invoqué directement (je l'ai fait toute la journée), et le
  reçu aurait alors omis la condition exactement quand le wrapper est contourné.
- **Déclaration de la CI.** `textos-v0` répète un littéral `node-version: 24` dans cinq workflows.
  `node-version-file: .nvmrc` supprimerait la dérive par construction et serait meilleur — mais je
  ne peux pas éprouver un workflow GitHub depuis ce conteneur, et livrer dans la chaîne partagée un
  mécanisme que je n'ai pas vu fonctionner contredit la méthode. **Littéral `24`, comme `v0`**, et
  la dérive est tenue par une garde qui, elle, s'exécute ici.

**Dépendances (O1-O5) : aucune ajoutée.** Pas de licence, de vitalité, d'`audit` ni de
compatibilité ESM/Node 24/Vercel à instruire — le mécanisme est interne et tient en trois lignes.

## 3. Ce qui change

| Fichier | Changement |
|---|---|
| `.nvmrc` | créé, `24` — la référence unique |
| `package.json` | `engines: { "node": ">=24" }`, convention de `textos-v0` |
| `scripts/delivery-certification.ts` | `assessRuntime()`, fonction pure + provenance |
| `scripts/verify-delivery.ts` | lit `.nvmrc`, annonce l'écart **avant** les constructions, l'inscrit au reçu |
| `tests/delivery-certification.test.ts` | six gardes, les deux branches éprouvées |

**Non bloquant.** Aucune lane ne peut changer le Node de son conteneur depuis le dépôt : échouer
sur cette condition arrêterait toute mesure sur un défaut qu'aucune lane ne peut corriger, et
mesurer en connaissant la condition vaut mieux que ne pas mesurer.

**L'alignement de la CI n'est pas porté par ce lot** — voir §7. Il l'a été dans une première
version de cette branche, et il est maintenant porté par la branche en dessous, sur décision de
Marc. Le mécanisme ci-dessus en dépend : une épingle `engines >=24` au-dessus d'une CI en 22 ferait
mentir le dépôt sur ce que sa propre CI exécute.

**Schéma du reçu : `textos-site-local-ci@1`, inchangé.** Ajout additif, et c'est le précédent de
`textos-v0`, qui a gardé `textos-local-ci@1` en ajoutant ces mêmes champs. Mesuré : aucun
consommateur ne lit ce reçu hors de son propre scripteur.

## 4. Preuve de sortie

Une garde dont on n'a vu qu'une branche n'est pas une garde mesurée. Les deux moitiés sont
produites, et chaque garde est éprouvée par mutation (détail dans `PREUVES.md`).

- `nodeMatch: true` sous Node 24, reçu `PASS`.
- `nodeMatch: false` sous Node 22, reçu **`PASS` tout de même** — la condition est déclarée, pas
  transformée en panne.

## 5. Hors de ce lot

- La visibilité du dépôt, les deux portes de publication, la décision sur l'emplacement des fiches
  de chantier : chez Marc.
- **Observation, non traitée :** `node: process.version` est le runtime de l'**orchestrateur**. Les
  constructions tournent dans des arbres de travail isolés via `spawnSync`, avec un environnement
  dérivé de `process.env` (`deliveryEnvironment`, ligne 18 : `...base`), donc `PATH` est transmis et
  les enfants prennent le même Node. C'est une **inférence**, pas une mesure. La rendre mesurée
  demanderait d'enregistrer le Node observé par mode dans `ModeReceipt`. Je ne l'ouvre pas : c'est un
  lot, pas une marge de celui-ci.

## 6. Ce que cette branche décide, et ce qu'elle ne décide pas

Ajouté après coup, parce qu'une objection sérieuse est arrivée : *épingler une version, n'est-ce
pas répondre à une question qui n'est pas la mienne ?* La réponse honnête sépare deux choses que ce
lot mélange.

**Ce qui n'est pas une décision — le mécanisme.** `assessRuntime` et ses gardes ne présupposent
aucune version. Mettez `22` dans `.nvmrc` : les six gardes tiennent, la garde de dérive exige
simplement que `engines` et la CI disent `22` à leur tour. L'instrument enregistre la condition
d'une mesure contre la référence que le dépôt déclare, quelle qu'elle soit.

**Ce qui est une décision — la valeur `24`,** aux deux endroits que porte ce lot : `.nvmrc` et
`engines`. Le troisième, `ci.yml`, a été tranché par Marc et est porté par la branche en dessous.

**Pourquoi je l'ai posée plutôt que laissée en blanc.** Non par préférence, mais parce que la
mesure ne laisse pas la question ouverte :

| Mesuré le 03/12/2026 | Valeur |
|---|---|
| Projet Vercel `textos-site` | `24.x` |
| Les neuf projets Vercel du compte | `24.x`, sans exception |
| `textos-v0` @ `b4508864` | `engines >=24` · `.nvmrc 24` · cinq workflows en `node-version: 24` |
| `textos-site`, CI | `22` — **seul écart de la maison** |

La cible du site n'est pas un choix à faire : elle est déjà prise, en production, neuf fois, et
déclarée dans le dépôt frère. Ce commit ne choisit pas une version ; il retire une anomalie.

**Et la CI ne publie rien.** Vérifié : `ci.yml` n'a que `build-validate` et `product-truth`, aucune
étape de déploiement, aucune mention de Vercel. Changer son `node-version` change **ce qui
valide**, jamais ce qui est servi. Vercel construit avec son propre réglage de projet.

**Si l'arbitrage tranche autrement**, un seul geste suffit, et le mécanisme survit :

```
.nvmrc → 22 · package.json engines → ">=22"
```

Rien n'est fusionné, aucune PR : cette branche est une proposition, pas un état de fait.

## 7. Pourquoi cette branche est empilée sur une autre — et pourquoi la raison a changé

Ce lot a d'abord aligné `ci.yml` lui-même (`22 → 24`), avec le raisonnement du §6. Marc avait en
fait tranché l'alignement pendant que ce lot était en cours, et il a été poussé en parallèle sur
`f1/ci-node-24-20261203` : deux lignes, identiques aux miennes. **Deux branches changeaient les
mêmes deux lignes sans le savoir.**

**La raison invoquée pour rebaser était fausse, et elle a été mesurée fausse.** On supposait une
collision. La commande la contredit, dans les deux sens :

```
git merge-tree --write-tree f1/ci-node-24-20261203 <ce lot, version autonome>   → exit 0
git merge-tree --write-tree <ce lot, version autonome> f1/ci-node-24-20261203   → exit 0
```

Deux modifications identiques des mêmes lignes fusionnent sans heurt. Il n'y avait rien à défaire.

**La seconde raison invoquée ne survit pas non plus**, et c'est moi qui l'avais écrite ici :
« séparer pour que Marc puisse prendre l'un sans l'autre ». L'empilement **ne procure pas** cette
séparabilité — il rend au contraire l'épingle tributaire de la branche de la CI. Et il ne peut pas
la procurer : une épingle `>=24` au-dessus d'une CI en 22 est exactement l'incohérence que ce lot
existe pour rendre visible, et sa propre garde la refuse (mutation M2 de `PREUVES.md`, prouvée
rouge). Prétendre le contraire, comme le faisait la version précédente de ce paragraphe, était une
justification qui ne tenait pas.

**Ce que l'empilement procure réellement**, et qui suffit à le garder :

1. Le diff de ce lot ne contient que son propre contenu — il ne redéclare pas deux lignes qu'une
   autre branche porte déjà.
2. Sa garde de dérive est verte sur sa propre base, sans artifice.
3. **Et la version rebasée est la seule à porter les corrections de `PREUVES.md`** : la version
   autonome annonce encore « 66 tests », chiffres pollués par les copies d'arbres de travail (§4 du
   relevé). Revenir à elle livrerait un relevé de preuves aux chiffres faux.

**C'est donc un changement fait pour une raison qui s'est révélée vide, et conservé pour une autre,
qui est réelle.** Consigné ainsi plutôt que rangé derrière la raison d'après : un enregistrement qui
réécrit son motif après coup ne vaut pas mieux qu'un reçu qui ne dit pas sa condition.

L'ordre reste : `f1/ci-node-24-20261203` (la CI, décision de Marc, rendue), puis celle-ci.
