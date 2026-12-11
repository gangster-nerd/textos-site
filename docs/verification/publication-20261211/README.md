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
