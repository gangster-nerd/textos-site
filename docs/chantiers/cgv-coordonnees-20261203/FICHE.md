# Les CGV publiées ne portent plus de moyen de contact personnel

**Date** 03/12/2026 · **Branche** `chantier/cgv-coordonnees` · **Base** `origin/main` @ `f959357`
**Write-set** `gangster-nerd/textos-site` seul, sur branche isolée. Rien n'est fusionné, aucune PR.

**Base `main` et non la branche i18n**, parce que ce lot est prioritaire et doit être prenable seul.
Il ne dépend d'aucun autre, et aucun autre n'en dépend.

---

## 1. Ce qui était publié

`legal/cgv.md` est lu à la construction par `app/legal/cgv/page.tsx` et rendu tel quel : le texte
servi **est** le fichier versionné. L'export fige le résultat dans `out/`.

Comptes d'**occurrences** sur l'export, avant correction :

| Donnée | `out/legal/cgv.html` | `out/legal/cgv.txt` |
|---|---|---|
| adresse de courriel personnelle | **20** | **10** |
| adresse postale de l'établissement | 2 | 1 |
| nom civil complet | 2 | 1 |
| SIREN | 2 | 1 |

Dans la source : 5 occurrences du courriel (lignes 8, 72, 119, 153, 187), 1 de l'adresse postale,
1 du nom civil, 1 du SIREN — toutes dans `legal/cgv.md`, **seul fichier suivi du dépôt** à les
porter (`git grep`).

**CORRECTION D'UN COMPTE QUE J'AVAIS RAPPORTÉ.** J'ai d'abord annoncé « 6 occurrences du courriel
et 2 de l'adresse postale ». C'était faux : j'avais écrit `grep -oc`, et **`-c` compte les LIGNES
contenant une correspondance, pas les correspondances.** Le vrai compte est 30 pour le courriel sur
l'ensemble de l'export, soit 3,3 fois ce que j'ai dit. Un sous-compte minore un défaut : c'est la
même famille d'erreur que tout le reste de la journée, cette fois dans l'instrument de comptage.

## 2. Ce que ce lot fait, et strictement rien de plus

Les **cinq** occurrences du courriel sont remplacées par un marqueur unique et explicite :

```
[[CONTACT-À-DÉFINIR]]
```

**Pas une adresse inventée, et pas un faux-semblant plausible.** Un marqueur qu'on ne peut pas
prendre pour une adresse, trivialement repérable, et qui dit de lui-même qu'une décision manque.

**Quelle adresse professionnelle doit le remplacer est une décision de Marc.** Et retirer un moyen
de contact d'une page légale n'est pas un nettoyage : **c'est une décision de publication.** Ce lot
la prépare, il ne la prend pas.

## 3. Ce qui RESTE, et pourquoi je n'y touche pas

La ligne 8 est la clause d'identification de l'Éditeur. Elle porte, dans la même phrase, le
courriel **et** l'adresse postale de l'établissement **et** le SIREN **et** le nom civil complet.

```
après correction, sur l'export entier :
  courriel            0 occurrence
  adresse postale     3 occurrences   ← décision en attente
  nom civil           3 occurrences   ← décision en attente
  marqueur           15 occurrences   (5 source × 3 formes de rendu)
```

On m'a demandé les cinq occurrences du courriel : c'est ce que j'ai fait. **Je ne décide pas pour
Marc ce qu'une mention légale doit conserver** — et je ne lis pas une page pour en conclure une
obligation juridique. Les trois autres données sont signalées avec leurs comptes, sans proposition.

## 4. La garde, et ce qu'elle refuse de prétendre

`tests/legal-no-personal-contact.test.ts`. Deuxième fois dans la journée qu'une donnée personnelle
de Marc atteint ce dépôt ; cette garde existe pour qu'il n'y ait pas de troisième.

**Elle ne contient aucune donnée personnelle, et c'est une exigence de sa conception.** Les motifs
sont construits par FORME — forme d'une adresse de courriel, forme d'un code postal — jamais par la
chaîne cherchée. Écrire la valeur dans le test la publierait dans le dépôt public exactement comme
le fichier qu'elle contrôle : **un contrôle qui expose ce qu'il protège ne protège rien.** C'est la
faute que j'ai commise ce matin dans deux fiches, en transcrivant un motif de `grep`.

Quatre assertions :

1. `legal/` contient bien des documents — sinon la garde ne garde rien ;
2. **aucune adresse de courriel hors domaines réservés à la documentation** (RFC 2606), dans
   `legal/**` ;
3. **le code postal restant est EXACTEMENT 1** — un `toBe`, pas un `toBeLessThanOrEqual`. Ce pin
   n'approuve rien : il **refuse toute adresse supplémentaire** et il **force la mise à jour de ce
   test** le jour où Marc tranche. Un seuil accepterait le statu quo en silence ;
4. **aucune adresse non réservée dans l'EXPORT** — et ce test **échoue explicitement** si `out/`
   manque, convention de `tests/a2r-exact-render-parity.test.ts:7`. Une garantie sur le rendu qui
   s'ignore faute de construction ne garantit rien ; c'est le défaut corrigé trois fois aujourd'hui.

**POURQUOI L'ASSERTION SUR LE CODE POSTAL NE PORTE QUE SUR `legal/`**, et ce n'est pas une
commodité : un motif de forme « cinq chiffres isolés » a de vrais faux positifs. Mesuré sur cette
fiche même — elle en contient un, `19129`, qui est le nombre de caractères de la page rendue.
Étendre l'assertion au dépôt entier rendrait la garde bruyante, donc désactivée, donc inutile. Le
volet **courriel**, lui, porte sur `legal/**` ET sur l'export entier : la forme d'une adresse de
courriel ne se confond avec rien.

**Éprouvée sur l'état d'avant.** Lancée contre l'export construit avant la correction, elle rouge :

```
× DÉCISIF : aucune adresse de courriel non réservée dans l'export
AssertionError: fichiers exportés portant une adresse non réservée :
  legal/cgv.html (20), legal/cgv.txt (10)
```

## 5. Le rendu, regardé — pas seulement le fichier

Corriger le markdown sans vérifier le rendu n'aurait rien corrigé : la page est figée dans l'export,
et `out/legal/cgv.txt` est une charge RSC dérivée du même source. Page servie dans un vrai
navigateur :

```
statut HTTP                      200
texte rendu                      19129 caractères
courriels VISIBLES dans le texte 0
liens mailto                     0
marqueurs visibles               5
erreurs console                  0
url finale                       /legal/cgv   (aucune redirection)
extrait  …article 293 B du Code général des impôts), joignable à [[CONTACT-À-DÉFINIR]] ; ci-après…
```

`<html lang>` y vaut `en` : c'est l'état de `main`, que la branche i18n corrige en `fr`. Ce n'est
pas un défaut de ce lot et les deux branches sont indépendantes.

## 6. Ce que ce lot ne fait pas

- **Aucune réécriture d'historique**, aucune proposition de réécriture. L'inventaire des références
  historiques est un travail distinct, explicitement séparé par Marc.
- **Aucune adresse de remplacement inventée.**
- **Aucune autre modification des pages légales** que les cinq substitutions.
- **Aucune conclusion juridique.** Que la loi exige ou non un moyen de contact dans une mention
  légale n'est pas une question que je tranche en lisant une page.
