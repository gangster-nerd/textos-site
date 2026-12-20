# Dossier de publication — les lots prêts au 20/12/2026

Écrit le 20/12/2026. **Rien n'est fusionné dans `main`, rien n'est publié.** Publier est une
décision de Marc (A1.5).

> **Réserve en tête, et elle porte sur ce dossier même.** On m'a demandé « les sept lots ». Il n'y
> en a pas sept : **quinze branches portent un travail des 19 et 20 décembre**, et le chiffre de
> sept venait d'une mémoire, non d'une mesure — c'est dit ici parce que c'est la cinquième fois de
> la journée que deux mesures d'objets différents se prennent pour un désaccord.
>
> **Treize sont dans l'assemblage. Deux en sont exclues pour une raison mesurée (§2 bis).** Le
> tableau du §3 les liste toutes les quinze et permet de lire n'importe quel sous-ensemble ; le
> reçu du §2 porte les treize. Un reçu pour un autre sous-ensemble demande un second assemblage,
> dix minutes dès que la liste est nommée.
>
> **Choisir quoi publier est une décision de Marc, au même titre que publier.** Ce dossier ne
> fabrique donc aucun sous-ensemble à sa place.

---

## 1. L'ordre d'intégration

### Les dépendances réelles — il y en a deux, et seulement deux

```
h1-accueil-fr   ⊂  garde-un-seul-moteur      la garde éprouve le <h1> que le premier pose
cta-locale      ⊂  tarifs-entree-produit     l'entrée produit rend la copy localisée du premier
```

Mesurées par ancestralité git, pas déduites des fichiers touchés. Fusionner la tête de chaque pile
suffit : elle contient sa base.

### Les autres paires n'ont AUCUNE dépendance, et c'est une mesure

**77 paires éprouvées par fusion à blanc (`git merge-tree`), 0 conflit.**

L'instrument a été vérifié avant d'être cru : deux commits fabriqués pour changer la même ligne de
`legal/cgv.md` font bien sortir `merge-tree` en 1 avec `CONFLICT (content)`. Le « 0 sur 77 » est
donc une mesure, pas un silence.

**Conséquence : l'ordre est libre, sauf pour les deux piles.** Si une contrainte d'ordre existe au
delà, elle est éditoriale et non technique — elle doit être nommée par qui la pose, parce que rien
dans le dépôt ne l'impose.

---

## 2. L'assemblage et son reçu

```
branche    proposition/assemblage-20261220
base       5e25246   (origin/main, figé depuis le 13/12 17:59 UTC)
SHA        1343aefe5de1db03a1e58c8cc1a9616db55f5ed8
contenu    13 lots · 10 fusions · 36 commits
reçu       .artifacts/local-ci/1343aefe5de1db03a1e58c8cc1a9616db55f5ed8.json   result: pass
```

**Trois reçus ont été pris, et seul le dernier vaut.** `0f4e0142` portait l'assemblage avant que ce
dossier existe ; `c592978` le portait avant les deux dernières sections. Chaque fois que le dossier
s'est enrichi, la tête a bougé et le reçu a cessé de la désigner. **Un reçu qui ne correspond pas à
la tête de sa branche est exactement la réserve opposée à `main` ; la reproduire dans le dossier qui
la rapporte aurait été une ironie coûteuse.** Les deux premiers restent sur le disque et ne doivent
pas être cités.

**Ce reçu porte `1343aef`, et la tête est plus loin.** Chaque relecture a enrichi ce dossier, donc
déplacé la tête. Plutôt que de courir après, voici ce qui est vérifiable et ne périmera pas :

```
git diff --name-only 1343aef HEAD
  docs/chantiers/publication-20261220/DOSSIER.md
fichiers hors docs/ : 0
```

**Tous les commits postérieurs au reçu ne touchent que ce fichier.** Le code assemblé — les treize
lots — est octet pour octet celui que le reçu atteste. C'est vérifiable en une commande, et c'est
plus solide qu'un reçu de plus qui serait périmé par la phrase suivante.

Le reçu **définitif** sera celui de l'assemblage que Marc aura désigné. À ce moment-là, et à aucun
autre, il devra porter exactement la tête.

### Ce que le reçu atteste

| mode | étapes | sortie |
|---|---|---|
| `editorial` (preview) | install · `verify:a3r` · source-integrity | 0 · 0 · 0 |
| `production` | install · `verify:production` · source-integrity | 0 · 0 · 0 |

Chaque mode est rejoué pour les deux contrats de conversion, soit quatre exécutions, chacune dans
un *worktree* isolé au SHA, avec `pnpm install --frozen-lockfile` et un contrôle d'intégrité de la
source après coup.

### CE QUE LE REÇU N'ATTESTE PAS — à lire avant de le traiter comme une porte

```
ci:local  →  verify:delivery  →  verify:a3r (éditorial)  |  verify:production (autres)

verify:a3r         build preview + validation JSON-LD + SIX fichiers de test nommés
                   (scripts/verify-a2r.ts:39-45)
verify:production  typecheck + build + validate:jsonld   —  AUCUN test
```

**La suite compte 84 fichiers.** Le reçu en couvre six. Ce n'est pas un défaut de l'assemblage,
c'est la portée réelle de l'outil, et elle a été comptée pour « une porte verte » plusieurs fois
aujourd'hui sans que personne ne vérifie ce qu'elle lisait.

**J'ai donc lancé la suite séparément, et je la rapporte séparément :**

```
tsc --noEmit            0
pnpm verify:a3r         GREEN
npx vitest run          84 fichiers · 1507 tests · 41 ignorés · 0 échec
```

**Un piège à signaler, parce qu'il a failli me faire rapporter huit faux rouges.** Le premier
passage a rendu `tsc: 2` et huit cas rouges. Ni l'un ni l'autre ne venait de l'assemblage : les
erreurs `tsc` portaient sur `.next/types/` d'une route que `fixtures-hors-export` **supprime**, et
les huit cas lisaient un `out/` construit depuis une autre branche. `rm -rf .next out`, puis tout
est vert. **Un assemblage ne se mesure pas sur les restes du précédent.**

## 2 bis. Une troisième dépendance, qu'aucune fusion à blanc ne voit

Les deux piles du §1 sont des dépendances d'ancestralité. Il en existe une autre, **sémantique**,
mesurée le 20/12 en fusionnant pour voir :

```
manifeste-87510cea-20261219   SEUL, sur l'assemblage :
  fusion                      aucun conflit
  chargement du manifeste     ÉCHEC
  « entities.3.publicationStatus : expected one of internal_only | candidate |
    public_marketable | risky | unsupported | forbidden »
```

Le manifeste de décembre déclare des statuts du vocabulaire **v4** (`public_beta`) ; le vocabulaire
**v3** de `lib/product-manifest/status-axes.ts` les refuse. Ce fichier n'est modifié que par
`vocabulaire-v4`. **Le ré-épinglage « minimal » n'est donc pas le lot prudent qu'il paraît : seul,
il rend le manifeste épinglé illisible et casse tous ses consommateurs.** Il ne se publie qu'avec
`vocabulaire-v4`.

Avec `vocabulaire-v4`, tout charge (`tsc` 0) — et **deux cas rougissent, comme ils le doivent** :

```
× ces listes valent contre UN épinglage, et c'est celui-ci
    « le manifeste épinglé a changé : 87510cea8 au lieu de d1b8b5055 »
× les annonces NON AUTORISÉES sont exactement celles que l'on connaît
    six refus deviennent trois
```

C'est le témoin de portée du groupe C de `tests/lim-matrice.test.ts`, écrit pour cela : il exige
que les listes d'écarts soient **recalculées avant d'être présentées** quand le manifeste sous
elles change.

**Ce recalcul est fait** : `site/matrice-contre-87510cea` (= `lim-matrice` + `vocabulaire-v4`).

```
REFUSÉES contre d1b8b5055 (08/08)          REFUSÉES contre 87510cea8 (19/12)
  en.html:structured-generation              index.html:opportunity-brief
  index.html:opportunity-brief               legal/offres-et-tarifs:re-observation-plan
  index.html:re-observation-plan             legal/offres-et-tarifs:structured-generation
  index.html:structured-generation
  legal/offres-et-tarifs:re-observation-plan     autorisées  3 → 7
  legal/offres-et-tarifs:structured-generation   refusées    6 → 3
                                                 orphelines  1 → 0
```

**Les trois qui tombent sont les promesses de PAGE D'ACCUEIL**, en français et en anglais :
`structured-generation` et `re-observation-plan` sont passées `public_beta` et autorisent
`homepage`. L'accueil ne promet plus rien que le produit ne publie.

**Les trois qui restent, pour deux raisons qu'il ne faut pas confondre :** `opportunity-brief` est
`internal_only` avec zéro surface, en août comme en décembre — c'est le seul refus qui traverse les
deux épinglages ; les deux lignes de l'**annexe** restent refusées bien que leurs capacités soient
`public_beta`, parce qu'elles autorisent `homepage` et **pas** `sales_copy`.

**Et une correction de ma part.** J'avais annoncé que le seul réépinglage levait l'orpheline
« déposé dans votre WordPress ». Faux : la matrice a continué de la rendre ORPHELINE après l'import,
parce que le verdict se calcule sur ce que **l'annonce** déclare, pas sur ce que le manifeste
contient. La capacité existe bien (`workspace-scoped-wordpress-draft`, `implemented`,
`public_beta`, `homepage`) — mais rien ne l'y reliait. **Une capacité qui existe est une condition
nécessaire, jamais suffisante.** Le lien est posé dans le lot de recalcul.

### Ce que l'import demande ENCORE, et qui n'est pas dans mon périmètre

Mesuré sur `origin/site/vocabulaire-v4` **seul**, donc antérieur au recalcul :

```
content:verify   5 échecs sur 3 bundles
                   3 décisions éditoriales attendues (product_proof, faq, methodology ;
                     « NO_CHANGE accepté »)
                   2 bundles épinglant encore d1b8b5055, à ré-synchroniser
vitest           7 cas rouges — CTC-5, CTC-6 ×2, CTC-7, product-entry, product-manifest ×2
```

**Ces sept-là sont la même espèce que le mien** : des bancs qui épinglent les faits du manifeste
d'août et que personne n'a recalculés. Le lot de recalcul n'en ajoute aucun — vérifié, sept avant
comme après — mais il n'en retire aucun non plus. Ils doivent être comptés dans ce que l'import
demande.

---

## 3. Ce que chaque lot change pour un visiteur

| lot | ce qu'un visiteur voit changer |
|---|---|
| `h1-accueil-fr` | Le titre de l'accueil français ne promet plus que ce que l'annexe doit. |
| `garde-un-seul-moteur` | Rien de visible : une garde empêche la vitrine de nommer un second moteur. |
| `fixtures-hors-export` | Les fixtures de conformité cessent d'être servies : une page publique disparaît. |
| `cgv-19-4-langue` | L'article 19.4 des CGV ne décrit plus une traduction qui n'existe pas. |
| `insights-promesse-exacte` | `/insights` ne promet plus que chaque article nomme le SHA produit et ses sources. |
| `nav-entree-commerciale` | **Tarifs** / **Pricing** apparaissent dans l'en-tête et le pied de page. |
| `phrase-tarifs-fr` | Une phrase de la page Tarifs française change. |
| `cta-locale` | Le CTA produit parle français sur les pages françaises. |
| `tarifs-entree-produit` | L'entrée vers le produit apparaît sur les pages Tarifs et Pricing. **Elle ne transporte PAS l'offre choisie** — voir ci-dessous. |
| `lim-matrice` | Rien de visible : la matrice d'annonces et la garde de fraîcheur du manifeste. |
| `gardes-copie-une-declaration` | Rien de visible : une seule déclaration des règles de copie, appliquée à la copie servie. |
| `request-measurement` | `/request-measurement/received` n'affirme plus une réception impossible. |
| `catalogue-epingle` | Rien de visible : les trois prix publics acquièrent une autorité vérifiée. |

### Une correction, parce qu'elle changerait ce que Marc croit acquis

Il m'a été relayé que `site/tarifs-entree-produit` serait « **la dernière exigence manquante
d'`ACQ10-02`** », celle de « choisir une offre depuis son tarif ». **Vérifié à la source, c'est
faux**, et l'écrire dirait à Marc qu'un critère de réception est fermé alors qu'il ne l'est pas.

Le lot le dit lui-même, dans son propre message de commit :

> « **CE QU'IL NE FAIT PAS, ET QUI EST `ACQ10-02`** : porter l'offre, le montant, la périodicité et
> la devise jusqu'à un checkout. `entry-handoff@1` ne transporte qu'une intention fermée
> (`measure` | `sign_in`) et son attribution. »

Et le contrat le confirme, compté dans `lib/conversion/product-entry.ts` :

```
planId  0     offer  0     amount  0     price  0     interval  0     currency  0
intent  fermé à deux valeurs : measure | sign_in
```

**Un visiteur qui clique depuis `/tarifs` arrive dans le produit sans son offre.** Ce lot satisfait
`ACQ10-07` — un chemin effectif existe — et laisse `ACQ10-02` entier. Le fermer demande d'étendre
`entry-handoff@1` d'un champ (`planId`), ce qui est **une décision de contrat entre deux dépôts**,
pas une modification de page. Et un « Choisir cette offre » qui perdrait l'offre en chemin serait
la simulation qu'`ACQ10-05` interdit.

**Six des treize ne changent rien de visible.** Ce sont des gardes. Elles ne valent pas moins : ce
sont elles qui empêchent les sept autres de dériver sans qu'on le sache.

### Les quinze lots, et ce qui les retient

Quinze branches portent un travail des 19 et 20 décembre. **Treize sont dans l'assemblage ; deux ne
le sont pas**, et la raison est au §2 bis.

| lot | la décision qui l'a demandé | dans l'assemblage |
|---|---|---|
| `h1-accueil-fr` | vision cible, 12/12 | oui |
| `garde-un-seul-moteur` | 20/12 | oui |
| `fixtures-hors-export` | 20/12 | oui |
| `cgv-19-4-langue` | — aucune citée | oui |
| `insights-promesse-exacte` | — aucune citée | oui |
| `nav-entree-commerciale` | `NAV`, 20/12 | oui |
| `phrase-tarifs-fr` | arbitrage de forme, 19/12 | oui |
| `cta-locale` | `CTA`, 20/12 | oui |
| `tarifs-entree-produit` | `ACQ10-07`, 20/12 | oui |
| `lim-matrice` | `LIM`, 20/12 | oui |
| `gardes-copie-une-declaration` | — aucune citée | oui |
| `request-measurement` | — aucune citée | oui |
| `catalogue-epingle` | 20/12 (canal arbitré) | oui |
| `vocabulaire-v4` | — | **non** — demande le recalcul de la matrice |
| `manifeste-87510cea-20261219` | — | **non** — illisible sans `vocabulaire-v4` |

**Sur « bloqué par une décision de Marc », je ne peux pas répondre pour chaque lot, et je préfère le
dire.** Ce tableau rapporte ce que chaque lot DÉCLARE dans ses propres messages de commit. Dix
citent une décision qui les a demandés ; aucun ne déclare attendre une décision pour être fusionné,
hors les deux exclus. **L'absence d'une déclaration n'est pas la preuve d'une absence de blocage** :
si une lane tient un registre de blocages, c'est lui qui fait foi, pas cette colonne.

Ce que je peux affirmer : **la fusion de chacun des treize est elle-même une décision de Marc**,
parce qu'une fusion dans `main` est une publication. C'est vrai sans exception et sans registre.

---

## 4. Ce qui reste FAUX après publication

### 4.1 Cinq marqueurs de contact, servis publiquement

```
legal/cgv.md    5 occurrences de [[CONTACT-À-DÉFINIR]]
servies dans    out/legal/cgv.html · out/legal/cgv.txt    (15 occurrences rendues)
page de contact aucune
```

Les articles 1, 7.2, 11.2, 15.1 et 19.3 des CGV promettent une adresse à laquelle signaler un
accès non autorisé, résilier, demander un export de données et recevoir les notifications. **Le
contrat désigne cinq fois un destinataire qui n'existe pas.** Deux occurrences de plus vivent dans
`docs/`, non servies.

C'est `ACQ10-04`, en attente de Marc. **Publier ne l'aggrave pas** — le marqueur est déjà servi
aujourd'hui — mais publier ne le répare pas non plus, et le dire est le minimum.

### 4.2 Le périmètre des gardes de copie n'est pas décidé

Voir `docs/chantiers/gardes-copie-20261220/DOSSIER.md` §3. Les gardes déclarées, appliquées aux 42
pages, en touchent 21, et presque tous les hits sont licites. Après publication, **seuls les deux
accueils sont gardés** ; le reste de la copie ne l'est pas, et c'est dit plutôt que masqué.

La même page porte une seconde question : un article servi et indexé nomme trois concurrents, ce
que la règle déclarée interdit.

### 4.3 Où le CTA doit apparaître

Voir `docs/chantiers/parcours-mesure-20261220/DOSSIER.md` §3. Sur les 31 pages de l'export,
**une seule** lie le parcours de demande de mesure : la politique de confidentialité. Tant que le
mode de conversion est `off`, c'est cohérent. La question se pose au passage en `demo` ou `live`,
et **c'est la même que §4.2** : quelles surfaces sont commerciales ? Les deux gagneraient à être
tranchées ensemble.

### 4.4 La devise n'a aucune autorité

Le catalogue produit épinglé ne porte ni `currency`, ni `eur`, ni `€` dans ses 9740 octets. La
vitrine écrit « 39 € ». L'arbitrage « 49 € » contre « 49 € HT » ne peut pas se trancher par le
catalogue.

### 4.5 Le manifeste épinglé date d'août

`pnpm lim:fraicheur` sort en 1 : `product-manifest/` épingle `d1b8b5055 · 2026-08-08 · v3 · 16
entités` alors que `site/vocabulaire-v4` en porte un du `2026-12-19` · v4 · 40 entités. Les deux
lots d'import **ne sont pas dans l'assemblage**, pour la raison mesurée au §2 bis.

Mesuré : avec l'import, `lim:fraicheur` passe à **« À JOUR — aucun épinglage plus frais dans ce
dépôt »**. La garde se referme donc d'elle-même le jour où l'import est publié ; elle n'ajoute
aucune dette.

**CE QUE L'IMPORT DEMANDE, EN UNE LIGNE, ET C'EST LA LIGNE À RETENIR :**

> trois décisions éditoriales · deux bundles à réépingler · **sept bancs à recalculer**

Le recalcul de la matrice est fait (`site/matrice-contre-87510cea`, §2 bis) ; **les sept autres ne
le sont pas.** Ils sont nommés au §2 bis, et ils sont de la même espèce : des bancs qui épinglent
les faits du manifeste d'août.

Si cette ligne se raccourcit à « trois décisions », l'import paraît à trois gestes de la
publication alors qu'il en demande douze. **C'est précisément l'écart qu'un dossier existe pour
empêcher.**

---

## 5. Ce que ce dossier ne dit pas

Il ne dit pas que l'assemblage est publiable. Il dit qu'il est **cohérent** : il se construit, il
type, et les 84 fichiers de test passent. Ce qui est publiable est une décision de Marc, et les
cinq points du §4 sont ce qu'il doit savoir avant de la prendre.
