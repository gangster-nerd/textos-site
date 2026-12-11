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
