# Une entrée de pied de page qui annonce les tarifs — reçu du gate du site

- **SHA gaté** : `52bb1592682244a205f95d4628a654397aa47402`
- **Base** : `main` à `0c3893d`
- **Résultat** : `pass`, lu dans le reçu et non dans le code de sortie
- **Commande** : `pnpm ci:local`, le 12/12/2026 · Node `v24.22.3`, concorde

## L'écart, tel que la recette l'a relevé

La campagne CPO du 12/12 a **reçu** l'accès aux offres : un prospect atteint l'annexe et les CGV
depuis n'importe quelle page, et les retrouve après retour et recharge. C'est le lien de pied de
page posé la veille qui a levé ce blocage.

Il restait ceci :

> « le libellé **"Documents légaux" n'annonce pas les tarifs** »
>
> prochaine preuve utile : « une lecture des tarifs clairement accessible **sous un libellé
> d'offre** »

Le lien marchait ; le mot ne disait pas ce qu'il y avait derrière. Un prospect venu chercher un
prix ne reconnaissait pas le chemin.

## Deux voies, et le choix suit la règle déjà écrite

La règle de `components/site/SiteFooter.tsx` est **le libellé suit sa page**.

| voie | verdict |
| --- | --- |
| renommer `/legal` pour qu'il annonce les deux | **écartée** |
| ajouter une entrée vers l'annexe, libellée de **son** nom | **retenue** |

**Pourquoi la première est écartée** : ce serait renommer une page de l'arbre contractuel pour les
besoins d'un pied de page, alors que son nom décrit correctement ce qu'elle est — un index de
documents légaux, qui liste d'ailleurs bien l'annexe parmi ses trois entrées.

**Pourquoi la seconde tient**, mesuré sur les pages servies :

| page | `title` | `<h1>` servi |
| --- | --- | --- |
| `/legal` | Documents légaux | Documents légaux |
| `/legal/offres-et-tarifs` | **Offres et tarifs** | TextOS — Annexe « Offres et tarifs » |

Le libellé « Offres et tarifs » est le nom que la page se donne. Il suit donc sa page comme les
autres, et le prospect obtient un chemin direct sous un mot qui dit où il mène. **Aucune page
légale n'est renommée.**

**L'ordre n'est pas décoratif** : l'entrée d'offre précède l'index, parce que c'est elle que
cherche un prospect venu pour un prix — et c'est exactement l'écart relevé. Un test l'atteste, et
l'acte 9 de l'épreuve inverse l'ordre pour le faire rougir.

**Ce lien nomme une page ; il n'annonce aucun montant.** Rien n'est promis ici qui ne soit dans
l'annexe, que Marc a publiée le 12/12.

## La garde

`tests/lien-legal-pied-de-page.test.tsx` passe de **12 à 19 tests**. Le groupe E généralise la
dérivation : **chaque libellé doit être contenu dans le nom que sa page se donne**, et chaque nom a
son propre domicile de vérité :

- `/legal` → le `<h1>` de `app/(fr)/legal/page.tsx` ;
- `/legal/offres-et-tarifs` → le premier titre de `legal/offres-et-tarifs.md`.

Cette seconde page ne porte **aucun `<h1>` littéral** : elle rend le Markdown, dont le premier titre
devient le `<h1>` servi. La source de vérité est donc le **document contractuel**, et c'est le bon
domicile — c'est lui qui fait partie du contrat.

**La relation est « contenu dans » et non l'égalité.** C'est une concession, et elle est écrite dans
le banc : un libellé de pied de page n'a pas à répéter le nom de la marque ni le mot « Annexe ».
Exiger l'égalité imposerait au libellé la forme du titre du document ; exiger l'inclusion laisse le
libellé court tout en interdisant qu'il désigne autre chose que sa page. Le jour où l'annexe se
renomme sans garder « Offres et tarifs », le banc rougit.

## Le gate

| étape | code | ce qu'elle dit |
| --- | --- | --- |
| `tsc --noEmit` | 0 | |
| `verify:a3r` | 0 | **71 fichiers, 1232 passés, 41 ignorés** |
| `verify:product-manifest` | 0 | aucun fichier appartenant au produit modifié |
| `ci:local` | 0 | `result: pass`, 4 modes requis, 0 échec |
| `scripts/epreuve-lien-legal.sh` | 0 | 10 actes, contrat intact à l'octet |

**Identification de ce vert.** Base `main` à `0c3893d` : **71 fichiers / 1225 passés / 41 ignorés**,
mesurée. Avec le lot : **71 / 1232 / 41**. Le nombre de **fichiers ne change pas** — j'ai étendu un
banc existant au lieu d'en ajouter un — et il y a **sept tests de plus**, soit exactement le groupe
E. Un décompte de fichiers inchangé est ici le signe attendu, pas un signe que rien n'a tourné : le
fichier lui-même passe de 12 à 19 tests, ce que la ligne de tests dit.

## L'épreuve

`scripts/epreuve-lien-legal.sh` passe de 6 à **10 actes**, tous vus rougir :

| acte | retrait |
| --- | --- |
| 1 à 5 | les garanties du lien `/legal` (lot précédent) |
| 7 | l'entrée d'offre est retirée — l'état d'avant ce lot |
| 8 | le libellé d'offre est traduit (« Pricing ») |
| 9 | l'ordre est inversé : l'index précède l'offre |
| 10 | le libellé cesse d'être contenu dans le nom de sa page (« Tarifs et offres ») |
| 6 | rien — état restauré, banc vert |

**Le contrat n'est muté par aucun acte.** Pour démontrer que la dérivation rougit, l'acte 10 casse
l'inclusion en changeant le **libellé**, jamais en renommant `legal/offres-et-tarifs.md`. L'acte 6
le vérifie **à l'octet** — et ce témoin a été ajouté précisément parce que l'affirmer dans un
commentaire ne le mesure pas.

### Une faute de ma main, dans le script

En ajoutant ce témoin j'ai cassé la structure `if/else/fi` de l'acte 6 : le script est sorti en
code 2 sans rendre de verdict. Réparé, et `bash -n` vérifie désormais la syntaxe avant l'exécution
dans mon enchaînement. Un script d'épreuve qui ne s'exécute pas ne dit rien — et il ne dit pas
qu'il ne dit rien.

## Ce que ce reçu ne vaut PAS

- **Pas une décision de publication.** Rien n'est fusionné dans `main` ; la fusion reste la décision
  de Marc, et un `CPO_INVALIDATED` doit la précéder.
- **L'accroche n'est pas touchée** : deux décisions de Marc la ferment — les trois moteurs, et le
  verbe « Soyez cité ».
  > *Ajouté le 19/12, sans rien retirer de la ligne ci-dessus.* La première de ces deux décisions a
  > été rouverte par Marc (« Corriger le titre ») : les trois moteurs ont quitté le `<h1>` de
  > l'accueil. La seconde tient — le verbe « Soyez cité » est resté, et c'est cette ligne-ci qui
  > l'a établi. Ce reçu demeure exact pour son lot du 12/12 ; la note existe pour qu'il ne se lise
  > pas comme un état courant.
- **L'indexation, l'annexe et les CGV ne sont pas touchées.**
