# La garde qui empêche une coordonnée personnelle d'atteindre une page légale

**Date** 03/12/2026 · **Branche** `chantier/cgv-garde-coordonnees` · **Base** `origin/main` @ `315d0d6`
**Contient** la fusion de `f1/cgv-adresse-de-role-20261201` @ `04fb3b8` (fusion propre) + la garde.
**Write-set** `gangster-nerd/textos-site` seul, sur branche isolée. Rien n'est fusionné, aucune PR.

---

## 0. LE FAIT QUI A CHANGÉ LA DÉCISION — mesuré après coup

Ce lot a d'abord fusionné `f1/cgv-adresse-de-role-20261201`, qui substitue une adresse de rôle sur
un domaine réel. **Elle n'est pas publiée, et voici pourquoi.**

### La mesure, avec son témoin

```
gmail.com    MX  NOERROR  5 réponses   <- TÉMOIN : l'instrument voit les MX
textos.io    MX  NOERROR  0 réponse    <- aucun MX
textos.io    A   NOERROR  1 réponse    (34.111.179.208 — répartiteur web)
textos.xyz   MX  NXDOMAIN              <- ce domaine n'existe pas
```

Par DNS-sur-HTTPS (`dns.google`), le seul chemin disponible depuis ces conteneurs.

### Pourquoi le témoin n'est pas une précaution de style

Une première mesure, faite depuis un conteneur, avait conclu « aucun MX ». Elle était sans valeur :

```
dans le conteneur :  textos.io  MX → ENODATA
                     gmail.com  MX → ENODATA     <- et gmail a évidemment des MX
                     google.com MX, TXT, NS → ENODATA
                     résolveur 8.8.8.8 / 8.8.4.4, mais il ne répond QU'AUX enregistrements A
```

**Le résolveur de nos conteneurs ne répond à aucun type autre que A.** Un « aucun MX » obtenu là
aurait dit la même chose de n'importe quel domaine. La conclusion se trouvait être juste ; la mesure
ne l'établissait pas. C'est pourquoi la mesure refaite porte un témoin : **un instrument se vérifie
avant la chose qu'il mesure.**

### La décision qui en découle

`textos.io` n'a aucun MX. Par la règle de repli SMTP, un expéditeur tenterait l'enregistrement A —
un hôte web. **Aucune remise réelle n'a été testée**, donc rien n'est affirmé comme certain. Mais ce
qui suffit : **publier sur une page légale un moyen de contact dont rien n'établit qu'il reçoit,
c'est y affirmer quelque chose de faux.**

Un marqueur dit « à définir ». Une adresse morte ment. **Retirer une exposition en la remplaçant par
une affirmation fausse, ce n'est pas la retirer.** Le marqueur est donc l'état d'intérim livré, et
la fusion de la branche d'adresse de rôle reste dans l'historique de cette branche — elle dit
honnêtement que cette option a été envisagée, et le commit suivant dit pourquoi elle ne part pas.

### Conséquence sur la garde

**Aucun domaine réel n'est autorisé**, parce qu'aucun n'est établi comme recevant du courrier. La
liste ne contient plus que les domaines réservés à la documentation (RFC 2606). Le jour où un
domaine recevant du courrier est décidé, il s'ajoute dans la liste, et le test force ce passage.

---

## 1. Ce lot NE refait PAS la correction — elle existait déjà

J'avais préparé une substitution par marqueur sur `chantier/cgv-coordonnees`. **C'était un doublon :**
`f1/cgv-adresse-de-role-20261201` existe depuis le 1er décembre et fait le travail. Deux corrections
divergentes d'un même fichier légal auraient été pires que le défaut.

**`chantier/cgv-coordonnees` est donc périmée et ne doit pas être prise.** Elle reste poussée — je ne
supprime pas une référence distante — mais elle est à écarter.

Ce que la branche de F1 fait, mesuré **par forme, sans afficher aucune adresse** :

```
main @ 315d0d6   legal/cgv.md   5 occurrences · domaine(s) : gmail.com
branche F1       legal/cgv.md   5 occurrences · domaine(s) : textos.io
fusion à sec sur main            exit 0
```

## 2. Un compte que j'ai rapporté faux, deux fois

J'ai d'abord annoncé **6** occurrences du courriel dans `out/legal/cgv.html`. J'avais écrit
`grep -oc` : **`-c` compte les LIGNES contenant une correspondance, pas les correspondances.**

J'ai corrigé en 20 (html) + 10 (txt) = 30. **Et ce lot le confirme arithmétiquement** : après la
correction de F1, l'export porte exactement 30 occurrences du domaine de rôle pour 5 dans la source
— soit **6 formes de rendu par occurrence** (texte rendu, `href` de `mailto:`, charge RSC, et le
`.txt`). 5 × 6 = 30.

Le chiffre faux a circulé : il a été porté tel quel à Marc avant ma correction. **Un sous-compte
minore un défaut**, et c'est la raison pour laquelle cette fiche le rectifie plutôt que de le
mentionner.

## 3. Ce qui RESTE, avec ses comptes, et que je ne décide pas

La ligne 8 est la clause d'identification de l'Éditeur. Elle porte, dans la même phrase, quatre
données distinctes. Après la correction de F1 :

| Donnée | `legal/cgv.md` | export entier |
|---|---|---|
| courriel (domaine de rôle) | 5 | 30 |
| adresse postale de l'établissement | 1 | 3 |
| nom civil complet | 1 | 3 |
| SIREN | 1 | 3 |

**Retirer l'établissement d'une page légale est une décision de publication, pas un nettoyage.** Je
ne décide pas ce qu'une mention légale conserve, et je ne conclus aucune obligation juridique en
lisant une page. Ces trois lignes sont remontées avec leurs comptes, sans proposition.

**Une question reste ouverte et n'est pas la mienne** : le domaine de l'adresse de rôle. Cette garde
y survit — voir §4, le pin force une relecture au lieu de casser.

## 4. La garde

`tests/legal-no-personal-contact.test.ts`. Deuxième fois dans la journée qu'une donnée personnelle
de Marc atteint ce dépôt ; cette garde existe pour qu'il n'y ait pas de troisième.

**Elle ne contient aucune donnée personnelle.** Les motifs sont construits par FORME — forme d'une
adresse, forme d'un code postal — jamais par la chaîne cherchée. Écrire la valeur la publierait
exactement comme le fichier qu'elle contrôle : **un contrôle qui expose ce qu'il protège ne protège
rien.** C'est ma faute du matin, en transcrivant un motif de `grep` dans deux fiches.

**Elle porte sur le DOMAINE, jamais sur la partie locale.** Une page légale a besoin d'une adresse
réelle : interdire toute adresse serait interdire la page. Ce qui identifie une personne est la
partie locale ; le domaine est public — il est déjà dans le texte légal. La garde compare donc
l'**ensemble des domaines** à une liste déclarée, et ne lit, n'affiche ni ne stocke jamais une
partie locale. Les messages d'échec nomment le fichier et le domaine, rien d'autre.

**Limite nommée** : une adresse personnelle sur le domaine de l'organisation passerait. Aucun
contrôle mécanique ne distingue une adresse de rôle d'une adresse privée sur le même domaine. Ce que
cette garde attrape, c'est l'adresse chez un fournisseur grand public — la forme qu'avait l'incident.

**Deux pins, et ce sont des `toBe`, pas des seuils :**

- la liste des domaines autorisés **enregistre une décision prise**. Si les coordonnées changent de
  domaine, le test échoue et quelqu'un revient ici. C'est le but : une liste permissive accepterait
  silencieusement la prochaine adresse ;
- le code postal restant est **exactement 1**. Le pin n'approuve pas l'adresse : il refuse toute
  adresse **supplémentaire** et force la mise à jour du test quand la décision est rendue.

**Portée du code postal limitée à `legal/`, et c'est mesuré** : « cinq chiffres isolés » a de vrais
faux positifs — **310 sur l'export entier** (nombres de caractères, identifiants, années), et un
dans une de mes propres fiches. Étendue au dépôt, la garde serait bruyante, donc désactivée, donc
inutile. Le volet **courriel**, lui, balaie `legal/**` ET tout l'export : la forme d'une adresse ne
se confond avec rien.

**Le volet export ÉCHOUE explicitement si `out/` manque** (convention de
`tests/a2r-exact-render-parity.test.ts:7`), jamais un `skipIf` : c'est le défaut corrigé trois fois
aujourd'hui.

### Éprouvée dans les deux volets

`legal/cgv.md` ramené à l'état de `main` par copie, puis reconstruit :

```
M1 — retour à l'adresse PERSONNELLE (état de main)
  × aucun domaine de courriel hors de la liste déclarée
    AssertionError: legal/cgv.md : domaine(s) non déclaré(s) → gmail.com

M2 — l'adresse de RÔLE, celle qu'on a failli publier
  × aucun domaine de courriel hors de la liste déclarée
    AssertionError: legal/cgv.md : domaine(s) non déclaré(s) → textos.io

M3 — une adresse SUPPLÉMENTAIRE, pour éprouver le pin
  × le code postal restant est EXACTEMENT celui d'une décision en attente
    AssertionError: séquences de 5 chiffres dans legal/ : 2: expected 2 to be 1

volet EXPORT, sur l'état d'avant reconstruit
  × aucun domaine de courriel non déclaré dans l'export
    AssertionError: legal/cgv.html → gmail.com · legal/cgv.txt → gmail.com
```

**M2 est la mutation qui compte** : la garde refuse désormais l'adresse de rôle elle-même, parce
qu'aucun domaine réel n'est établi. Elle aurait arrêté la publication que ce lot a arrêtée.

Restaurée par copie, 4/4 au vert. **Restauration par copie et non par `git checkout --`** : ce geste
m'a détruit du travail non commité quatre fois aujourd'hui, et `checkout` ne connaît que le dernier
commit.

## 5. Le rendu, regardé — pas le fichier

```
/legal/cgv   statut 200 · <html lang>=fr · 19110 car. · 0 erreur console · aucune redirection
             adresses visibles : 5 · domaines : ["textos.io"]
             liens mailto (domaines) : textos.io ×5
```

Le domaine personnel n'apparaît **nulle part** dans la page servie. Corriger le markdown sans
regarder le rendu n'aurait rien prouvé : la page est figée dans l'export, et `out/legal/cgv.txt` est
une charge RSC dérivée du même source.

## 6. Les trois vérifications demandées sur l'i18n, sur l'arbre PUBLIÉ

L'i18n est entrée dans `main` à `315d0d6`. Cette branche en part, donc la construction ci-dessus
**est** l'arbre publié — plus fort qu'une Preview.

**Le `lang` rendu**, dans un navigateur :

```
✓ /          lang=fr ·  3542 car. · 0 erreur console
✓ /legal     lang=fr ·   417 car. · 0 erreur console
✓ /legal/cgv lang=fr · 19110 car. · 0 erreur console
✓ /en        lang=en ·  5976 car. · 0 erreur console
✓ /privacy   lang=en ·   374 car. · 0 erreur console
```

**Le lien réciproque, sur la paire réelle** `/` ↔ `/en` :

```
✓ /    sélecteur présent · courant "Français" (non cliquable, aria-current)
       liens : [{ href: "/en", hreflang: "en", texte: "English" }]
✓ /en  sélecteur présent · courant "English"
       liens : [{ href: "/", hreflang: "fr", texte: "Français" }]
```

Un seul lien de chaque côté, réciproque, endonymes, et la langue courante affichée sans être
cliquable — un lien vers la page qu'on lit n'emmène nulle part.

**L'absence de suggestion sur une page sans équivalent** — le cas qui dit si elle se tait quand elle
doit se taire :

```
✓ navigateur ANGLAIS sur /legal (AUCUNE contrepartie)
    navigator.languages=["en-GB"] · <html lang>=fr · url=/legal
    suggestion=null · lien=null
```

Elle se tait. Et sur `/`, même navigateur, elle parle et pointe vers `/en` sans déplacer personne.
`6/6` cas de suggestion, `5/5` pages porteuses de locale.

## 7. Ce que ce lot ne fait pas

Aucune réécriture d'historique ni proposition de réécriture — travail séparé par Marc. Aucune
modification de l'adresse postale. Aucune adresse inventée. Aucune conclusion juridique. Aucune
suppression de branche distante.
