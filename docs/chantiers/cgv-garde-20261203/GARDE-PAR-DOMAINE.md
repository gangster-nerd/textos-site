# La garde des pages légales, portée sur le domaine — et la mesure qui a évité une adresse morte

**Date** 03/12/2026 · **Branche** `chantier/cgv-garde-sur-main` · **Base** `origin/main` @ `9a47f41`
**Write-set** `gangster-nerd/textos-site` seul, sur branche isolée. Rien n'est fusionné, aucune PR.

La correction elle-même est **déjà en production** (`9a47f41` : marqueur, zéro courriel). Ce lot
n'apporte que l'amélioration de la garde et la trace de la mesure qui a décidé de l'intérim.

---

## 1. La mesure qui a évité la publication d'une adresse morte

Une branche d'adresse de rôle existait, substituant les cinq occurrences par une adresse sur un
domaine réel. **Elle n'a pas été publiée**, et c'est une mesure qui l'a arrêtée.

```
gmail.com    MX  NOERROR  5 réponses   <- TÉMOIN : l'instrument voit les MX
textos.io    MX  NOERROR  0 réponse    <- aucun MX
textos.io    A   NOERROR  1 réponse    (34.111.179.208 — répartiteur web)
textos.xyz   MX  NXDOMAIN              <- ce domaine n'existe pas
```

Par DNS-sur-HTTPS (`dns.google`), seule voie disponible depuis ces conteneurs.

**Les deux domaines nommés dans ce dépôt sont inutilisables** : l'un n'a aucun MX, l'autre n'existe
pas. Par la règle de repli SMTP, un courrier vers le premier serait tenté contre son enregistrement
A — un hôte web. **Aucune remise réelle n'a été testée**, donc rien n'est affirmé comme certain.

Ce qui suffit à la décision : **publier sur une page légale un moyen de contact dont rien n'établit
qu'il reçoit, c'est y affirmer quelque chose de faux.** Un marqueur dit « à définir ». Une adresse
morte ment. **Retirer une exposition en la remplaçant par une affirmation fausse, ce n'est pas la
retirer.**

### Le témoin, et une correction que je me dois

J'ai d'abord reproché à la mesure d'origine d'avoir été faite depuis un conteneur dont le résolveur
ne répond qu'aux enregistrements A — il rend `ENODATA` sur MX pour `gmail.com` comme pour n'importe
quoi. **C'était une inférence sur une méthode que je n'avais pas vue, et elle était fausse** : la
mesure d'origine passait par un résolveur DNS-sur-HTTPS, avec un `NODATA` valide et un SOA en
autorité. Le mode d'échec que je décrivais ne s'y appliquait pas.

**Ce qui tient de ma critique, et c'est la moitié qui compte : il n'y avait pas de témoin.** Une
mesure négative sans contrôle positif ne dit pas si l'instrument voit quoi que ce soit. Interroger
`gmail.com` d'abord est ce qui transforme un « 0 réponse » en constat.

La leçon est symétrique : **j'ai critiqué un instrument que je n'avais pas mesuré**, au moment même
où je reprochais une mesure sans contrôle. Le reproche était juste ; sa justification ne l'était pas.

## 2. La garde, et pourquoi elle porte sur le DOMAINE

`tests/legal-no-personal-contact.test.ts`. Une version plus faible est déjà en production ; celle-ci
la remplace.

**Elle ne contient aucune donnée personnelle.** Motifs construits par FORME, jamais par la chaîne
cherchée. Écrire la valeur la publierait exactement comme le fichier qu'elle contrôle : **un contrôle
qui expose ce qu'il protège ne protège rien.**

**Domaine, jamais partie locale.** Une page légale a besoin d'une adresse réelle — interdire toute
adresse serait interdire la page. Ce qui identifie une personne est la **partie locale** ; le
**domaine** est public, déjà présent dans le texte légal, et le nommer dans un message d'échec
n'expose rien. La garde compare donc l'ensemble des domaines à une liste déclarée, et ne lit,
n'affiche ni ne stocke jamais une partie locale.

**LIMITE, nommée plutôt que tue :** une adresse personnelle sur le domaine de l'organisation
**passerait**. Aucun contrôle mécanique ne distingue une adresse de rôle d'une adresse privée sur le
même domaine. Ce que cette garde attrape est l'adresse chez un fournisseur grand public — la forme
qu'avait l'incident réel. **Ce n'est pas une couverture totale, et la fiche ne le laisse pas croire.**

**Aucun domaine réel n'est autorisé**, parce qu'aucun n'est établi comme recevant du courrier. Il ne
reste que les domaines réservés à la documentation (RFC 2606). Le jour où un domaine recevant du
courrier est décidé, il s'ajoute dans la liste — et le test force ce passage. Une liste permissive
accepterait la prochaine adresse en silence ; **une liste qui autorise un domaine inutilisé est une
liste qui dort.**

**Deux pins en `toBe`, pas des seuils** : la liste des domaines, et le code postal restant à
exactement 1. Le second n'approuve pas l'adresse de la ligne 8 — il refuse toute adresse
**supplémentaire** et force la mise à jour du test quand la décision est rendue.

**Portée du code postal limitée à `legal/`, et c'est mesuré** : « cinq chiffres isolés » produit
**310 faux positifs** sur l'export entier. Étendue, la garde serait bruyante, donc désactivée, donc
inutile. Le volet courriel, lui, balaie `legal/**` ET tout l'export.

**Le volet export ÉCHOUE explicitement si `out/` manque** (convention de
`tests/a2r-exact-render-parity.test.ts:7`), jamais un `skipIf`.

### Éprouvée, y compris dans le sens où elle doit se taire

```
M1 — adresse PERSONNELLE          × domaine(s) non déclaré(s) → gmail.com
M2 — adresse de RÔLE non établie  × domaine(s) non déclaré(s) → textos.io
M3 — adresse d'EXEMPLE (RFC 2606)   Tests 4 passed        <- elle DOIT passer
M4 — code postal supplémentaire   × séquences de 5 chiffres dans legal/ : 2: expected 2 to be 1
```

**M3 est la mutation qui distingue une garde d'un refus.** Une garde qui refuserait tout passerait
M1, M2 et M4 aussi, et ne discriminerait rien.

Et vérifié explicitement, parce que c'est l'état réel du dépôt : **la garde passe avec ZÉRO
adresse.** Un marqueur n'a pas de domaine, et une liste de domaines autorisés ne doit pas exiger
qu'il y en ait un. `4/4` sur `legal/cgv.md` à 0 courriel, 5 marqueurs.

## 3. Ce qui reste à Marc

| Question | Pourquoi elle n'est pas la mienne |
|---|---|
| **Quel domaine recevant du courrier** | Les deux domaines du dépôt sont inutilisables. L'établir demande un envoi réel. |
| **La ligne 8** — adresse postale (1 source / 3 export), nom civil (1/3), SIREN (1/3) | Retirer l'établissement d'une page légale est une décision de publication, pas un nettoyage. Et je ne conclus aucune obligation juridique en lisant une page. |

## 4. Ce que ce lot ne fait pas

Aucune réécriture d'historique. Aucune adresse inventée. Aucune modification de l'adresse postale.
Aucune conclusion juridique. Aucune suppression de branche.
