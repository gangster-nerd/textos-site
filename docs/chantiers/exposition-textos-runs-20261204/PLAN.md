# Exposition des paquets reçus dans un dépôt public — état mesuré et gestes préparés

**Date** 04/12/2026 · **Dépôt** `gangster-nerd/textos-site`, **public** · **Préparé, non exécuté.**

Rien dans ce lot ne modifie une branche existante, n'ouvre ni ne ferme de PR, et ne réécrit aucun
historique. Les trois gestes sont écrits, vérifiés sur des copies jetables, et attendent Marc.

---

## 1. Ce qui est mesuré

Têtes de branches, le 04/12/2026 :

| branche | dossiers de run | fichiers | « textos-v0 » |
|---|---:|---:|---:|
| `claude/charming-goodall-rqm9nu` | 17 | 386 | 268 |
| `claude/compassionate-johnson-3kwq7g` | 11 | 254 | 174 |
| `ctc/p06-paquet-preuves-reading-cited-sources-20261203` | 11 | 258 | 183 |
| **total** | **39** | **898** | **625** |
| `main` | 0 | 0 | 0 |
| `revue/ctc-reading-cited-sources` | — | 1 (`projection.json`) | 0 |

Historique complet (clone déplié, 148 commits sur `main`) :

- **27 commits** touchent `textos/runs/`, datés du 22/11 et des 03–04/12 ;
- **aucun n'est atteignable depuis `main`** — l'historique de `main` est propre, pas seulement sa tête ;
- **835 entrées** de blob sous `textos/runs/` sont atteignables depuis l'ensemble des références.

Un `receipt.json` échantillonné porte 32 jetons hexadécimaux (30 sha256 + 2 sha1).

### Une PR ouverte amènerait ces fichiers sur `main`

```
PR #25   claude/compassionate-johnson-3kwq7g  →  main   OUVERTE
```

`main` n'en porte aucun aujourd'hui. **Fusionner #25 y déverserait 254 fichiers et 174 occurrences
du nom du dépôt privé.** C'est le point le plus urgent du dossier, et le seul dont l'effet est
irréversible par un simple retrait de tête.

### Ce que ces chiffres ne disent PAS

« 625 occurrences du nom du dépôt privé » compte les **paquets reçus** seuls. Après réécriture,
`textos/runs/` n'en contient plus aucune — mais **288 blobs ailleurs en contiennent encore**, dans
`tests/`, `docs/`, `scripts/`, `lib/`. Ce sont des **citations de provenance** : du code et des
fiches qui nomment le dépôt produit comme source d'une règle reprise. C'est une pratique ancienne
et délibérée, et une partie est de ma main.

**Si le nom du dépôt privé est en lui-même à retirer, c'est une décision distincte, beaucoup plus
large, qui touche le code source et la documentation.** Les gestes ci-dessous ne la prennent pas.

---

## 2. Les trois gestes, et ce que chacun fait

| # | geste | effet | réversible ? |
|---|---|---|---|
| 1 | PR #25 | empêche le déversement sur `main` | oui |
| 2 | retrait des têtes | les fichiers quittent les branches servies | oui |
| 3 | réécriture d'historique | les fichiers quittent le dépôt | **non** |

**Les gestes 1 et 2 ne suppriment rien** : les fichiers restent lisibles dans l'historique. Seul le
geste 3 les retire réellement. Inversement, le geste 3 seul ne suffit pas si la PR #25 est fusionnée
après.

**Ordre recommandé : 1, puis 2, puis 3.**

### Geste 1 — PR #25

Deux formes, au choix :

- **la fermer** — rien à préparer, c'est un geste d'un clic ;
- **en retirer `textos/runs/**`** avant toute fusion : c'est exactement le geste 2 appliqué à sa
  branche, donc `scripts/exposition/01-retirer-des-tetes.sh` le couvre.

Je n'ai ni fermé, ni commenté, ni approuvé cette PR.

### Geste 2 — `scripts/exposition/01-retirer-des-tetes.sh`

Ajoute à chaque branche un commit qui retire `textos/runs/**`, **en gardant `projection.json`**.
Sans argument, le script ne fait que décrire ; il ne pousse qu'avec `--pousser`.

Chaque branche garde son historique : c'est un retrait, pas une réécriture.

### Geste 3 — `scripts/exposition/02-reecrire-historique.sh`

Réécrit **toutes** les références avec `git-filter-repo`, sur un **miroir frais** cloné pour
l'occasion, jamais sur un dépôt de travail. Mesuré sur une exécution d'essai :

```
entrées textos/runs/ atteignables   835  →  6   (les 6 versions de projection.json)
branches portant des bruts            3  →  0
projection.json                            conservée
commits                             286  →  274  (12 devenus vides, supprimés)
```

Le script ne pousse rien. La poussée forcée est laissée à Marc, et elle est **irréversible** :
elle change l'identifiant de tous les commits réécrits, casse tout clone existant de ces branches,
et ne reprend pas ce que des tiers auraient déjà copié.

---

## 3. Ce que ces gestes ne font pas

- **Ils ne reprennent pas ce qui a déjà été lu.** Le dépôt est public depuis le début ; les fichiers
  y ont été lisibles. Un retrait, même par réécriture, ne rappelle pas une copie.
- **Ils ne touchent pas aux citations de provenance** dans le code et les fiches (voir §1).
- **Ils ne jugent pas** si le contenu de ces paquets est sensible. La mesure dit ce qu'il y a ;
  elle ne dit pas ce que ça vaut.

## 4. Ma part

Six de ces fichiers sont de moi : `d9adf6a`, sur `revue/ctc-reading-cited-sources`, dans le commit
dont le message annonçait que je retirais les références internes **du rendu**. Un `git add -A` les
a ramassés. Je les ai retirés en `452d67d` et remplacés par une projection. **Les 892 autres ne sont
pas de mon fait, et ma correction ne les couvre pas.**
