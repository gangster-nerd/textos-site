# Réception — le rejouage — reçu du gate du site

- **SHA gaté** : `be74df6b1a376f981097c66be4c0b6581df2ed93`
- **Base** : `main` à `b17e220`
- **Résultat** : `pass`, lu dans le reçu et non dans le code de sortie
- **Commande** : `pnpm ci:local`, le 12/12/2026 · Node `v24.22.3`, concorde

## Ce que le volet demandait, et ce qui existait déjà

Le mandat nomme quatre exigences pour les tests de réception. **Mesuré avant d'écrire une ligne**,
sur `main` à `b17e220` :

| exigence | instrument | état |
| --- | --- | --- |
| révisions distinctes | `choisirRevisions`, `RevisionAmbigueError` | existait |
| refus d'une révision obsolète | `seDeclareRemplace` / `lifecycle.supersededBy` | existait |
| identité du contenu conservée | `renderer/rendered-surface-digest` | existait |
| **rejouage** | — | **manquait** |

Trois des quatre avaient déjà leur instrument, gaté, posé les jours précédents. Le volet ne
demandait donc pas quatre chantiers mais un, plus l'assemblage.

## Le défaut que le quatrième a révélé

Livrer **deux fois la révision courante** — même `documentId`, clones identiques — faisait lever
`RevisionAmbigueError` :

> « 2 documents sur 2 ne se déclarent pas remplacés […] la révision périmée doit déclarer
> `lifecycle.supersededBy` »

**Ce conseil était impossible à suivre.** Il n'y a pas de révision périmée : il y a une révision
livrée deux fois.

**La règle comptait des DOCUMENTS là où elle devait compter des RÉVISIONS.** Deux copies d'une
révision sont une révision, et la question « combien se déclarent non remplacés » n'a de sens
qu'une fois les copies repliées. C'est la même forme que les défauts des deux derniers jours : une
condition voisine mise pour la bonne.

## Le correctif

`replierRejouages` groupe par `documentId` **avant** tout comptage. L'égalité est **exacte**, par
JSON canonique : deux livraisons du même identifiant ne sont la même révision que si leurs
documents sont égaux à la clé près.

**Et si elles diffèrent, c'est refusé** par une erreur distincte, `RevisionIncoherenteError` : un
identifiant de révision qui porte deux textes n'est pas un rejouage, c'est un identifiant qui
cesse de désigner un texte. La distinction n'est pas cosmétique — le conseil de
`RevisionAmbigueError` n'a aucun sens quand les deux prétendent être la **même** révision.
Replier en silence aurait masqué ce cas.

### `jsonCanonique` est exporté, pas recopié

Il existait, privé, dans `rendered-surface-digest.ts`. Il est désormais exporté avec la raison
écrite sur place : deux implémentations d'un JSON canonique finissent par divergier, et le jour où
elles divergent, deux objets égaux se condensent différemment d'un côté et se comparent égaux de
l'autre — **un désaccord muet entre deux gardes**.

## Le gate

| étape | code | ce qu'elle dit |
| --- | --- | --- |
| `tsc --noEmit` | 0 | |
| `verify:a3r` | 0 | **71 fichiers, 1240 passés, 41 ignorés** |
| `verify:product-manifest` | 0 | aucun fichier appartenant au produit modifié |
| `ci:local` | 0 | `result: pass`, 4 modes requis, 0 échec |
| `scripts/epreuve-deux-revisions.sh` | 0 | 6 actes, au niveau de l'export |

**Identification de ce vert.** Base `main` à `b17e220` : **71 fichiers / 1232 passés / 41 ignorés**,
décompte mesuré à `52bb159` et transposé **après avoir vérifié** que `b17e220` ne touche que
`docs/`. Avec le lot : **71 / 1240 / 41**. Le nombre de fichiers ne change pas — le banc existant
passe de 14 à 22 tests — et il y a **huit tests de plus**.

## Le banc

`tests/essai-deux-revisions.test.ts`, de 14 à 22 tests.

Le **groupe F** énonce l'idempotence comme une **égalité de résultats** et non comme une absence
d'erreur : un rejouage qui ne lèverait pas mais retiendrait autre chose serait pire qu'un rejouage
refusé. Il vérifie aussi que le **condensé ne bouge pas** — l'identité du contenu survit au
rejouage — et que l'ordre du rejouage est sans effet, comme celui de la livraison.

Le **groupe G** atteste que la **vraie** ambiguïté reste refusée par son erreur propre : témoin que
le repliage n'a pas fondu les deux cas en un seul. Et que le message de la collision d'identité
**ne conseille pas** de marquer une périmée, puisque ce conseil serait absurde.

## L'épreuve, au niveau de l'export

`scripts/epreuve-deux-revisions.sh`, de 4 à 6 actes. Les deux nouveaux n'opèrent pas en unitaire
mais sur de **vrais fichiers de corpus**, donc par le chemin de réception réel :

| acte | ce qu'il livre | ce qu'il exige |
| --- | --- | --- |
| 2 bis | la courante **deux fois**, copie identique au bit près | la construction accepte, et sert le condensé attendu |
| 2 ter | le même `documentId` avec **deux textes différents** | la construction **refuse**, par `RevisionIncoherenteError` |

L'acte 2 ter est le **témoin négatif** de l'acte 2 bis, et il manquait dans ma première version :
sans lui, un repliage qui avalerait n'importe quoi passerait pour un rejouage réussi.

### Un témoin de ma main, resserré avant livraison

L'acte 2 ter acceptait d'abord `« RevisionIncoherenteError OU documentId »`. Or le message
d'ambiguïté **liste des documentId** : l'alternative laissait donc passer la mauvaise erreur. Il
exige désormais l'erreur propre **et** interdit l'autre.

**Un refus pour la mauvaise raison ressemble exactement à un refus pour la bonne.** C'est la forme
qui m'a occupé trois fois aujourd'hui, et c'est la première fois que je la rencontre sur un refus
plutôt que sur un vert.

## Ce que ce reçu ne vaut PAS

- **Fixtures seulement.** Aucune livraison réelle, aucune génération, aucun appel à un fournisseur
  de mesure. Le constat que le blocage `readyForHeadless` est déclaratif autorise à **préparer sans
  attendre une levée** — pas à exécuter.
- **Pas une décision de publication.** Rien n'est fusionné dans `main`.
- Le corpus réel n'est pas touché : les fixtures sont écrites puis retirées par `trap`, y compris
  en cas d'échec, et l'acte 3 vérifie que les 12 pages réelles se construisent encore.
