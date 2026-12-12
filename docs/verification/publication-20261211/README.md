# Publication du 11 décembre 2026 — #30 puis le storyboard

Deux GO de Marc, dans son ordre : « GO storyboard », puis « et go fusion 30 ». **#30 est passée
devant**, parce qu'il avait fixé cet ordre la veille (« #30 d'abord ») et qu'un GO donné après ne
renverse pas un ordre donné avant sans le dire.

## Ce qui est publié

| | SHA | main avant → après |
|---|---|---|
| **#30** — le sitemap consulte les quatre portes | `24cdc3711` | `945e74a` → `24cdc37` |
| **Storyboard sans JavaScript** | `13c462f3c` | `24cdc37` → `13c462f` |

Les deux en **avance rapide** : le SHA livré est le SHA gaté, pour chacun.

## Les deux reçus

| | résultat | modes | node | échecs |
|---|---|---|---|---|
| `recu-30.json` (`24cdc3711`, arbre `7ec513670`) | **pass** | 4 requis, dont `production` | concordant | aucun |
| `recu-storyboard.json` (`13c462f3c`) | **pass** | 4 requis | concordant | aucun |

Le storyboard a été **regaté** après la publication de #30, sur le nouveau `main`, et non livré sur son
reçu d'origine (`0dc33b064`, assise `945e74a`). Un reçu porte sur l'arbre qu'il a mesuré ; publier le
second lot sur le reçu du premier arbre aurait livré un arbre jamais gaté.

## Ce qui a été vérifié avant de publier, et pas supposé

**#30 n'ouvre pas l'indexation.** Le double verrou survit intact :

```
lib/config/site.ts:47
  const allowIndexing = isIndexableBuild && isPublicOriginApproved && !isProvisional;
```

#30 **retire** un `alternates: { canonical: "/" }` que le layout posait dès que l'indexation était
permise — c'est un rétrécissement, pas une ouverture. Aucun fichier d'indexation n'est touché par le
lot du storyboard (`robots`, `sitemap`, `canonical`, `metadata`, `config/site` : zéro occurrence dans
son diff).

**Gel** : `TEXTOS_CERT_FREEZE` absente du projet `textos-site`, relue juste avant chaque fusion.

**Après publication**, sur la production servie :

```
GET https://textos-site.vercel.app/robots.txt   → HTTP 200
  User-Agent: *
  Disallow: /
```

L'indexation **reste fermée**. C'est la mesure qui compte, et elle est prise sur ce que la production
sert, pas sur le code.

## Ce qui n'a pas pu être mesuré, nommé plutôt que tu

`GET /sitemap.xml` depuis ce conteneur rend **HTTP 403** avec un corps de 25 ko dont le titre est
`Vercel Security Checkpoint` : une protection anti-bot de la plateforme, pas une réponse du site. Le
contenu du sitemap en production n'est donc **pas vérifié ici**. Il l'est par
`tests/sitemap-quatre-portes.test.ts` et par l'épreuve de retrait de #30, sur l'export local — ce qui
n'est pas la même chose qu'une lecture de la production.

## Le correctif est servi — et la première mesure visait la mauvaise page

```
production  13c462f3c  READY  09:19:38

GET /      → 200, 28 305 o   noscript : 0   value-story : 0
GET /en    → 200, 49 239 o   noscript : 1   value-story : 1
```

Le storyboard ne vit que sur la page **anglaise**, celle que la lane avait mesurée (`out/en.html`).
J'ai d'abord interrogé `/`, lu « 0 occurrence de noscript », et failli écrire que le correctif n'était
pas servi. Il l'est.

C'est la même famille que les six autres fautes du jour : *« la page d'accueil »* mise pour *« la page
qui porte le composant »*. Une proximité — les deux sont des accueils — prise pour une identité. Le
coût a été nul parce que la mesure a précédé la phrase, et c'est la seule défense qui ait marché
aujourd'hui.

## La preuve de #30, complétée — par la lane, dans Chromium

Mon 403 était bien la protection anti-bot. Relu dans Chromium, qui exécute le JS du checkpoint :

```
GET /robots.txt     200   User-Agent: *  /  Disallow: /
GET /sitemap.xml    200   <urlset …></urlset>              → ZÉRO URL
GET /llms.txt       200   « This site is not yet open to indexing. No page is listed. »
```

**Les trois surfaces concordent** : indexation fermée, rien listé, et chacune le dit. La preuve de #30
était incomplète dans la section précédente ; elle ne l'est plus.

Et la forme de mon erreur de mesure est nommée : un 403 de plateforme lu comme une réponse du site.
C'est l'exacte symétrie du `file://` de la lane une heure plus tôt — **une mesure d'environnement
déguisée en mesure de produit**, dans l'autre sens. La différence tenait à l'instrument, pas au site.

## UN PIÈGE ARMÉ, qui se déclenche à l'ouverture de l'indexation

Trouvé par la lane sur le `main` publié, vérifié par F1. Ce n'est pas un défaut de #30 ni du
storyboard : il préexiste, et il **vise la prochaine décision de Marc**.

```ts
app/(en)/insights/page.tsx:23
  robots: siteConfig.allowIndexing ? undefined : { index: false, follow: true },

ligne 47   <h2 id="empty-state">Nothing to show yet</h2>
ligne 49   No articles are currently published in this section.
```

Verrou **fermé** → `noindex`, juste. Verrou **ouvert** → `undefined` → **aucune directive robots**, donc
indexable par défaut. Mesuré par la lane sur un build verrou ouvert : 28 pages exportées, 2 listées au
sitemap, 4 indexables, 24 `noindex` — et `/insights` n'émet aucune directive là où `/faq` émet bien
`index, follow`.

**Donc le jour de l'ouverture, une page vide devient indexable, sans directive, et absente du
sitemap.**

Étendue, mesurée par F1 : le motif `allowIndexing ? undefined` existe sur **exactement une page**,
`app/(en)/insights/page.tsx`. La lane avait écrit que `/faq` était « dans le même cas, en moins grave » :
il n'y est pas — son ternaire porte sur `alternates.canonical`, pas sur `robots`. Son résumé était plus
large que sa propre mesure. Le piège est unique, et c'est la page vide.

Limite de ce constat : « une seule page » vient d'un `grep`, donc d'un motif, donc d'une forme. Une page
qui n'émettrait aucune directive **autrement** y échapperait. La lane a l'instrument pour interroger les
28 ; c'est dans son lot.

Le commentaire de la ligne 5 du même fichier — « the whole page carries robots noindex » — est vrai
**tant que le verrou est fermé**, et énoncé sans sa condition (H4).

## Et treize suffixes de titre en double

`Documents légaux — TextOS | TextOS`, `Insights — TextOS | TextOS`, neuf `Page not found | TextOS |
TextOS`. Cosmétique, et placé **après** le piège : un défaut qui se déclenche sur la décision de Marc
passe devant un défaut visible qui ne casse rien.

## Les chemins de conteneur sont caviardés, et pourquoi la garde a dû le dire

Les deux reçus JSON portaient, dans leurs champs `workspace` et `runRoot`, les chemins du conteneur où
le gate a tourné — donc un UUID. `tests/textos-api-reception.test.ts` l'a refusé :

```
FAIL  contrôle de sortie : aucun identifiant interne dans les fichiers suivis
      « UUID d'espace » — forme interdite (désigne un espace de travail réel) dans :
      docs/verification/publication-20261211/recu-30.json
      docs/verification/publication-20261211/recu-storyboard.json
```

L'UUID en question **n'est pas** un espace de travail client : c'est l'identifiant du répertoire de
travail de la session qui a lancé le gate. **La garde a raison quand même** : elle contrôle une
**forme**, pas une provenance, et un identifiant interne dans un dépôt public est interdit quelle que
soit la chose qu'il désigne. Une garde qui aurait essayé de distinguer « UUID de conteneur » et « UUID
d'espace » aurait eu à connaître la provenance de chaque chaîne — exactement le genre de condition
qu'elle ne peut pas tenir.

Les champs sont remplacés par `<chemin de conteneur caviardé>`. **Rien de ce qui fait la valeur du reçu
n'est touché** : le verdict, le SHA, l'arbre, les quatre modes requis, leurs étapes et leurs codes de
sortie sont intacts. Un chemin de conteneur n'est pas une preuve — il est reproductible nulle part.

### Et la faute est à F1

J'ai versé dans un dépôt **public** deux fichiers générés par un outil, **sans lire ce qu'ils
contenaient**. Je les ai traités comme une preuve inerte parce que je ne les avais pas écrits
moi-même — alors que c'est précisément la condition où l'on ne regarde pas.

La garde du dépôt public a fait le travail que je n'avais pas fait, et elle l'a fait **avant** la
publication. C'est ce qui s'appelle une garde utile : elle a attrapé la chose exactement là où elle
devait être attrapée.

---

## Le reçu de l'arbre publié manquait, et c'est le seul qui porte sur `main`

Relevé par le filet d'archivage de 19:37, pas par un symptôme. Ce dossier portait les deux reçus des
lots **séparés** et pas celui de l'arbre **assemblé** — alors que c'est l'arbre assemblé qui est
publié.

| reçu | SHA | arbre publié ? |
|---|---|---|
| `recu-30.json` | `24cdc3711` | non — `main` a avancé deux fois depuis |
| `recu-storyboard.json` | `13c462f3c` | non — `main` a avancé une fois depuis |
| **`recu-chaine-publiee.json`** | **`bd4b7ab55`** | **oui, c'est `main`** |

```
sha      bd4b7ab5551434db3b047c9d9a3fd63e57cdb188
arbre    680b8015749c97c91f5f2d3a22120c9439dfc51c
result   pass
modes    editorial/off · production/off · editorial/demo · production/demo
terminé  2026-12-11T12:05:56.845Z
```

Il vivait dans `.artifacts/` de l'arbre de travail du gate, c'est-à-dire **nulle part de durable** :
un nettoyage du répertoire temporaire l'effaçait, et `main` restait publié sans preuve versée.

Ses cinq champs `workspace` et `runRoot` portaient le même UUID de conteneur que les deux autres, et
pour la même raison. Caviardés de la même façon, avec le même constat : 5 occurrences avant, 0 après,
verdict, SHA, arbre et modes intacts.

### Le mécanisme, qui est la partie utile

La leçon écrite ce matin était : *« un reçu porte sur l'arbre qu'il a mesuré »*. Je l'ai appliquée pour
**regater** — et pas pour **verser**. Les deux reçus que j'avais préparés avant le regate sont ceux qui
sont arrivés au dépôt ; celui que le regate a produit est resté derrière.

C'est propre à la séquence « défaut → caviardage → regate » : l'attention va au correctif, et
**l'artefact que le correctif produit est précisément celui qu'on oublie**, parce qu'il naît après le
moment où l'on croyait avoir fini. Les fichiers déjà en main paraissent être le livrable ; ils sont la
version périmée.

Rien n'était faux dans ce qui a été publié ni dans ce qui a été écrit. Il manquait la pièce qui lie
les deux.
