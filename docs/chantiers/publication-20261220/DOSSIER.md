# Dossier de publication — les lots prêts au 20/12/2026

Écrit le 20/12/2026. **Rien n'est fusionné dans `main`, rien n'est publié.** Publier est une
décision de Marc (A1.5).

> **Réserve en tête, et elle porte sur ce dossier même.** On m'a demandé « les sept lots ». J'en
> mesure **treize** en avance sur `main`, et je n'ai pas reçu la liste des sept. Ce dossier décrit
> donc l'assemblage des **treize**, qui est un sur-ensemble. Le tableau du §3 permet de lire
> n'importe quel sous-ensemble, mais **le reçu du §2 porte les treize** : un reçu pour sept lots
> demande un second assemblage, qui prend dix minutes dès que la liste est nommée.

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
SHA        c592978d2c76cc6d6c65c7800f30cee7337c563b   (la TÊTE, ce dossier compris)
contenu    13 lots · 10 fusions · 34 commits
reçu       .artifacts/local-ci/c592978d2c76cc6d6c65c7800f30cee7337c563b.json   result: pass
```

Un premier reçu avait été pris sur `0f4e0142`, avant que ce dossier soit commité. **Un reçu qui ne
correspond pas à la tête de la branche est exactement la réserve que Continuité oppose à `main` ;
je ne l'ai pas reproduite ici.** `ci:local` a donc été relancé sur la tête, et c'est ce reçu-là qui
compte. Le premier reste sur le disque et ne doit pas être cité.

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
| `tarifs-entree-produit` | L'entrée vers le produit apparaît sur les pages Tarifs et Pricing. |
| `lim-matrice` | Rien de visible : la matrice d'annonces et la garde de fraîcheur du manifeste. |
| `gardes-copie-une-declaration` | Rien de visible : une seule déclaration des règles de copie, appliquée à la copie servie. |
| `request-measurement` | `/request-measurement/received` n'affirme plus une réception impossible. |
| `catalogue-epingle` | Rien de visible : les trois prix publics acquièrent une autorité vérifiée. |

**Six des treize ne changent rien de visible.** Ce sont des gardes. Elles ne valent pas moins : ce
sont elles qui empêchent les sept autres de dériver sans qu'on le sache.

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
entités` alors que `site/vocabulaire-v4` en porte un du `2026-12-19` · v4 · 40 entités. Ce lot
d'import **n'est pas dans l'assemblage** : il est bloqué par trois décisions éditoriales. Sept des
dix verdicts de la matrice changent entre les deux épinglages, et le témoin de portée du groupe C
rougira le jour de la fusion — c'est voulu.

---

## 5. Ce que ce dossier ne dit pas

Il ne dit pas que l'assemblage est publiable. Il dit qu'il est **cohérent** : il se construit, il
type, et les 84 fichiers de test passent. Ce qui est publiable est une décision de Marc, et les
cinq points du §4 sont ce qu'il doit savoir avant de la prendre.
