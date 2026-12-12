# Annexe « Offres et tarifs » — reçu du gate du site

- **SHA gaté** : `97bd1168f1007232957b113b9278a19a326d1d39`
- **Arbre** : `5bbcf1198455c2a3ce89e645e97b800667759fd8`
- **Base** : `main` à `945e74a1c`
- **Résultat** : `pass`, lu dans le reçu et non dans le code de sortie
- **Commande** : `pnpm ci:local` dans `textos-site`, le 11/12/2026

## Ce que ce reçu couvre, et ce qu'il ne couvre pas

Il couvre les étapes du workflow du site sur cet arbre, la garde
`tests/legal-no-personal-contact.test.ts` comprise (4 tests, verte : l'annexe ne
contient aucune adresse, donc aucun domaine à déclarer).

Il **ne** vaut **pas** décision de publication. La branche n'est pas fusionnée dans
`main`, et deux points restent ouverts, nommés dans le message du commit :

1. le **§7 de l'annexe** annonce deux plafonds chiffrés par organisation (90 appels de
   mesure par organisation en Découverte, 160 par espace en offre payante). F4 du modèle
   d'intégration l'interdit tant que la question #99 n'est pas tranchée. La PR #99 a été
   fusionnée le 29/10/2026 ; cela ne tranche pas la question, parce que F4 est écrite le
   02/11, après cette fusion, et la réserve quand même. Décision de Marc ;
2. le **lien du pied de page** vers le contrat appartient à Site international : le
   libellé d'un lien vers une page française demande `lang="fr"` dans le document
   anglais, et `foreignLabelLang` ne connaît que l'anglais comme langue étrangère.

## Ce qui est vérifié sur le contenu

Le texte de l'annexe est repris à l'octet du 21/11/2026 : `sha256` du fichier
`legal/offres-et-tarifs.md` = `742e9746720cabb1…`, identique à celui de
`claude/annexe-offres-20261121`. Aucune phrase n'est reformulée.

Ses prix et ses quotas ont été recoupés au catalogue codé
(`autumn/autumn.config.ts` du dépôt produit) :

| | Découverte | Essentiel | Pro | Agence |
|---|---|---|---|---|
| Prix annexe | gratuit | 89 € | 249 € | 690 € |
| Suivi, annexe | 150 | 2 000 | 5 000 | 15 000 |
| Suivi, code | 150 | 2 000 | 5 000 | 15 000 |
| Contenus, annexe | 1 une fois | 5 | 20 | 50 |
| Contenus, code | 1 | 5 | 20 | 50 |

Client supplémentaire Agence : 49 € par mois dans l'annexe, 49 € dans le catalogue.
F4 fait foi sur les prix et ils concordent.

---

## 12 décembre — le §7 perd son tableau, sur GO de Marc

**GO reçu, mot pour mot** : « GO retirer le tableau des plafonds, publier le reste ».

F4 du modèle d'intégration interdit à toute page publique d'annoncer un plafond chiffré tant que la
question #99 n'est pas tranchée. Le §7 en annonçait deux :

```
| Découverte, essai gratuit, offre non lisible | 90 appels de mesure par organisation  |
| Offre payante                                | 160 appels de mesure par espace       |
```

Le tableau est retiré. La protection reste énoncée — c'est une clause en faveur du Client — et la
phrase qui remplace le tableau dit ce que l'annexe **n'**engage pas :

> La présente annexe **ne fixe pas la valeur de ce plafond**. Elle n'engage donc aucun chiffre :
> conformément à l'article 3.2 des conditions générales, seuls les quotas de l'offre, décrits à la
> section 2, sont dus.

Sans cette phrase, un lecteur pourrait lire un engagement dans un paragraphe qui n'en porte plus.

## Ce qui a été vérifié avant de publier un contrat public

**Les quotas de l'annexe concordent avec le catalogue codé**, ligne par ligne, relus dans
`autumn/autumn.config.ts` du dépôt produit :

```
suivi par mois     150 / 2 000 / 5 000 / 15 000     ESSENTIEL/PRO/AGENCE lignes 197-199, Découverte 209
contenus livrés    1 / 5 / 20 / 50                  idem
espaces de mesure  1 / 1 / 3 / 10                   idem
clés API           2 / 10 / 10 / 25                 idem
prix               89 / 249 / 690 €, 49 € par client supplémentaire
```

C'est la vérification qui comptait : publier une annexe dont les quotas divergent du code serait plus
grave que le tableau retiré, puisque l'article 3.2 des CGV dit « seul ce qui y figure est dû ».

**Aucun autre plafond chiffré ne subsiste** dans `legal/`, `app/`, `components/` ni `lib/`.

**Les CGV citent cette annexe six fois** — articles 2.1 (iv), 3.1, 3.2, 6.3, 9.1 et 12.1 — **toujours
en prose, jamais par un lien**. Donc la route `/legal/offres-et-tarifs` suffit à les rendre exactes ;
le lien de pied de page est un autre lot (`site/lien-legal-pied-de-page`), hors de ce GO.

## Une clause que la décision autopilote rendra à amender

La section 9 porte, en reprenant l'article 4.1 des conditions générales :

> **TextOS livre des brouillons et ne publie rien** (article 4.1).

C'est **exact aujourd'hui** et le restera jusqu'à l'amendement de l'article 4.1, qui reste une décision
de Marc (10/12/2026 : l'acceptation du sujet cesse d'être humaine par sujet, la publication reste
soumise à son autorisation). Publier cette annexe ne crée pas la contradiction : elle redit ce que les
CGV servies disent. **Mais les deux documents devront être amendés dans le même geste**, sinon
l'annexe survivra à la clause qu'elle cite.

## Et le gate a attrapé la page de l'annexe avec la garde publiée la veille

Premier gate de cette branche : **`result: fail`**, `verify:a3r`, dans les deux modes `editorial`.

```
tests/titre-suffixe-unique.test.ts
  E. aucune page ne réécrit la marque dans son propre title
     → app/(fr)/legal/offres-et-tarifs/page.tsx:22   title: "Offres et tarifs — TextOS"
  B. zéro page au suffixe doublé
     → legal/offres-et-tarifs.html → « Offres et tarifs — TextOS | TextOS »
```

La page a été écrite le **11/12 au matin**, et la garde est entrée dans `main` le **11/12 à 12:01**,
avec le lot des treize suffixes doublés. En fusionnant `main` dans cette branche j'ai apporté la garde
à une page plus ancienne qu'elle — et la garde a refait, sur un quatorzième cas, le travail qu'elle
avait fait sur treize.

Corrigé : `title: "Offres et tarifs"`, la convention des pages légales voisines
(`cgv/page.tsx:22`, `legal/page.tsx:10`). Le suffixe a un seul propriétaire, et ce n'est pas la page.

C'est le même mécanisme que la chaîne rouge du 11/12 : **trois branches vertes séparément, rouges
assemblées**. Une branche verte avant l'entrée d'une garde n'est pas verte après. Le gate est le seul
endroit où ça se voit, et c'est la raison de le lancer sur l'arbre fusionné plutôt que sur la branche.
