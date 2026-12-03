# SITE-N1 — Le reçu déclare le runtime sur lequel il a été produit

**Date** 03/12/2026 · **Base** `6c3add64` (`origin/main`) · **Branche** `chantier/site-n1-runtime-du-recu`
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
| `.github/workflows/ci.yml` | `node-version: 22` → `24`, deux jobs |
| `scripts/delivery-certification.ts` | `assessRuntime()`, fonction pure + provenance |
| `scripts/verify-delivery.ts` | lit `.nvmrc`, annonce l'écart **avant** les constructions, l'inscrit au reçu |
| `tests/delivery-certification.test.ts` | six gardes, les deux branches éprouvées |

**Non bloquant, et pourquoi la CI fait exception.** Aucune lane ne peut changer le Node de son
conteneur depuis le dépôt : échouer sur cette condition arrêterait toute mesure sur un défaut
qu'aucune lane ne peut corriger, et mesurer en connaissant la condition vaut mieux que ne pas
mesurer. **La CI est le seul runtime que le dépôt gouverne**, donc elle est alignée au lieu d'être
laissée à déclarer un écart permanent. C'est la raison — et la seule — pour laquelle ce lot touche
`ci.yml`, ce qui dépasse son périmètre initial : sans cela, le dépôt déclarerait `engines >=24`
pendant que sa propre CI exécute 22, une contradiction que ce lot aurait **introduite**.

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

**Ce qui est une décision — la valeur `24`,** aux trois endroits : `.nvmrc`, `engines`, `ci.yml`.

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
.nvmrc → 22 · package.json engines → ">=22" · ci.yml → inchangée à 22
```

Rien n'est fusionné, aucune PR : cette branche est une proposition, pas un état de fait.
