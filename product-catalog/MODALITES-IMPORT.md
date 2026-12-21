# Provenance d'import — la projection des modalités d'offres

Ce répertoire porte une **copie épinglée** de `src/server/billing/offer-comparison-expected.json` du
dépôt `gangster-nerd/textos-v0`, sa somme SHA-256, et cette trace de revue. Même geste que
`product-manifest/` et que `textos-v0.billing-catalog.json`.

| | |
|---|---|
| Dépôt source | `gangster-nerd/textos-v0` |
| Référence | `306ec108c1d815269fc0827d43d3ab983d4aea5f` |
| Date de cette référence | 2026-12-20 |
| Sujet du commit | `feat(billing): MODALITES — l'instantané que la vitrine peut épingler` |
| Chemin source | `src/server/billing/offer-comparison-expected.json` |
| SHA-256 | `59a6d476c4f7f664c345b72520a825e516191d1b55e1f4be46aff4dec8db2454` |
| Octets | 2144 |
| Offres | 3 |
| Importé le | 2026-12-21 |

**Le commit nommé est celui qui AJOUTE le fichier**, vérifié par l'API GitHub (`.files[] → added`),
et non une tête de branche. C'est le contrôle appliqué à `a3c2e016e` pour le catalogue de
facturation, et pour la même raison : un épinglage date ce qu'il contient.

**Lu par l'API GitHub, pas par le clone local.** Le clone de `textos-v0` présent ici est
*superficiel* — 20 points de greffe — et ne contient pas ce commit. Plutôt que d'y écrire pour le
récupérer, le fichier a été lu par `gh api .../contents/...?ref=<sha>`. Aucune écriture n'a été faite
dans le dépôt produit.

## Pourquoi une projection, et non le module qui la produit

J'avais demandé « le fichier source du view-model ». C'était une erreur d'analogie, et la lane
Facturation l'a corrigée : un module TypeScript ne s'épingle pas depuis ce dépôt — il faudrait
l'exécuter contre un catalogue qu'on n'a pas, et on finirait par **recopier des nombres**, c'est-à-dire
par créer la seconde déclaration du même fait que les deux lanes passent la nuit à retirer.

Ce qui marche dans l'épinglage de `catalog-expected.json` n'est pas « un fichier source » : c'est
**un fichier de données dérivé et commité**, régénérable chez le producteur
(`pnpm billing:offers:snapshot`) et tenu en phase par une garde qui échoue tant qu'il ne l'a pas été.
**Une copie périmée ici se voit d'abord là-bas.**

## Ce que la projection déclare

| | Découverte | Essai (14 j) | Payant |
|---|---|---|---|
| `workspaces` | 1 · allowance | 3 · allowance | 3 · allowance |
| `tracking_units` | 150 · **monthly** | 500 · **once_for_trial** | 5 000 · **monthly** |
| `delivered_contents` | 1 · **once** | 3 · **once_for_trial** | 20 · **monthly** |
| `api_invocations` | 100 · monthly | 10 000 · monthly | 10 000 · monthly |
| `api_keys` | 2 · allowance | 10 · allowance | 10 · allowance |
| carte | non | **non** | oui |
| sortie | `none` | `reverts_to: free` | **`null` — non établie** |

### Trois lectures que ce tableau impose, et qu'une page ne doit pas lisser

1. **L'essai n'est pas « Pro pendant 14 jours ».** Un dixième du suivi mensuel de Pro, un septième
   de ses contenus, et ces deux compteurs sont plafonnés pour **toute la durée**, là où les trois
   autres sont bien ceux de Pro. Écrire « Pro gratuit pendant 14 jours » créerait l'obligation
   commerciale nouvelle que le mandat interdit.
2. **Dans Découverte, deux régimes cohabitent.** Le contenu livré est accordé **une seule fois,
   jamais renouvelé** ; les 150 unités de suivi sont mensuelles. Une page qui écrirait « 1 contenu
   et 150 unités par mois » promettrait un contenu par mois que le produit n'accorde pas.
3. **`exit: null` se lit « non établie », pas « aucune ».** Et le dépôt du site confirme pourquoi :
   l'article 11.2 des CGV annonce une résiliation « depuis son espace ou par courriel à
   `[[CONTACT-À-DÉFINIR]]` ». **Même en ayant lu les CGV, « résiliable à tout moment » n'est pas
   publiable** : la moitié du moyen annoncé est un gabarit non rempli.

## Ce que cette copie autorise, et ce qu'elle n'autorise pas

Elle autorise une **surface dérivée** : une page des modalités peut lire ces valeurs et leur
périodicité au lieu de les retaper. `tests/modalites-produit.test.ts` garde les trois lectures
ci-dessus **avant** qu'une page existe — l'ordre importe, une surface écrite d'abord et gardée
ensuite aurait déjà choisi ses nombres.

Elle n'autorise **aucune copie commerciale** : les identifiants restent en anglais parce que ce sont
des clés, la traduction appartient à la surface, et la surface ne doit jamais pouvoir **choisir** la
périodicité.

## Épreuves de retrait, mesurées

```
1. essai/tracking_units : once_for_trial → monthly   (la dérive exacte qu'une recopie produirait)
   → « ses deux compteurs commerciaux sont plafonnés pour TOUTE LA DURÉE » rougit

2. 150 → 1500 dans la copie, somme inchangée
   → échec au CHARGEMENT, avant tout banc, avec le SHA à ré-importer dans le message
```
