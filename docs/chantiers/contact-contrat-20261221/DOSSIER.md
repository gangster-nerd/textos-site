# `ACQ10-04` — le canal de contact du contrat

Écrit le 21/12/2026. Branche `site/contact-raccorde`, **non fusionnée**. Rien n'est publié.

**Ce dossier ne choisit pas l'adresse.** Publier un canal de contact dans un document qui fixe des
délais de résiliation et des droits d'export de données est une décision de Marc. Il prépare les
deux moitiés : l'emplacement raccordé, et la liste exacte de ce qui en dépend.

---

## 1. Ce que le contrat promet aujourd'hui à un destinataire qui n'existe pas

| emplacement | ce que l'article engage |
|---|---|
| **préambule** | l'identification de l'Éditeur et le moyen légal de le joindre |
| **7.2** | le signalement sans délai d'une utilisation non autorisée des accès |
| **11.2** | la résiliation d'un abonnement payant par courriel |
| **15.1** | l'export des données, le changement de fournisseur et l'effacement (Data Act, ch. VI) |
| **19.3** | la réception des notifications contractuelles adressées à TextOS |

```
legal/cgv.md         5 × [[CONTACT-À-DÉFINIR]]
out/legal/cgv.html  10   — 5 visibles, 5 dans la charge React
out/legal/cgv.txt    5
```

**Trois comptes, tous justes, qu'il ne faut pas confondre.** « 5 » et « 15 » ont circulé ; l'un
compte les occurrences visibles, l'autre toutes celles de tous les fichiers servis.

### Une correction de mon propre relevé

J'ai diffusé « **articles 1**, 7.2, 11.2, 15.1 et 19.3 », et d'autres sessions l'ont repris. **Le
premier emploi n'est pas dans l'article 1** : il est dans le **préambule**, à la clause qui
identifie les parties. Le « 1 » venait de l'ordre d'apparition, pas du document — vérifié ligne 8,
qui ne suit aucun article numéroté. Un numéro déduit du rang ressemble en tout point à un numéro lu.

Le banc déduit désormais chaque article **du document**, et compare au déclaré : il ne peut plus
reprendre une erreur de relevé.

### Le marqueur n'est pas un oubli

Il a **remplacé**, le 03/12/2026, l'adresse personnelle de l'éditeur qui était servie publiquement
(`docs/chantiers/cgv-coordonnees-20261203/FICHE.md`). Il a corrigé un défaut plus grave, et il en
est devenu un à son tour : un lecteur voit un gabarit non rempli dans un document qui engage.

---

## 2. Le raccordement — et pourquoi ce n'est PAS une variable d'environnement

J'allais en écrire une. `app/(fr)/legal/cgv/page.tsx` l'interdit, et sa raison est bonne :

> « Rien n'est reformulé ici, et **aucune donnée n'est injectée à l'exécution** : un document qui
> engage ne doit pas pouvoir différer selon le moment où il est lu. Le diff du fichier est la seule
> trace d'un changement de version, et c'est voulu. »

Une adresse venant de l'environnement ferait varier le **contrat** selon le déploiement, sans trace
dans le dépôt. La valeur vit donc dans `lib/legal/coordonnees.ts`, **commitée** : elle ne peut
changer que par un diff daté et attribué.

```
lib/legal/coordonnees.ts
  CONTACT_DU_CONTRAT = null          ← la seule ligne à changer, et elle est à Marc
  EMPLOIS_DU_CONTACT                   les cinq emplacements, avec ce que chacun engage
  resoudreContactDuContrat(texte)      substitue les cinq ensemble
```

**Tant que la valeur est `null`, le texte est rendu inchangé** et le marqueur reste servi. C'est
délibéré : masquer le trou par une formule d'attente écrirait une clause que personne n'a validée,
et un contrat ne se répare pas en le reformulant soi-même.

### Éprouvé dans les deux états, sans attendre la décision

```
valeur absente   texte inchangé · 5 marqueurs servis
valeur posée     0 marqueur · l'adresse prise par les CINQ emplois
                 (mesuré avec une valeur synthétique, puis restauré)
```

---

## 3. CE QUE MARC DOIT SAVOIR AVANT DE CHOISIR LA VALEUR

**Une adresse de courriel sera rendue en lien `mailto:` cliquable.** Mesuré, pas déduit :

```
<a href="mailto:contact@epreuve.invalid">contact@epreuve.invalid</a>
10 liens mailto dans cgv.html · 20 occurrences de l'adresse au total
```

`ReactMarkdown` + `remarkGfm` autolient les adresses. Conséquence : l'adresse choisie sera
**moissonnable** par un robot le jour où `Disallow: /` sera levé. Trois options, à sa main :

1. **une adresse dédiée** (pas personnelle — c'est ce que le lot du 03/12 a retiré) ;
2. **une URL de formulaire** : le mécanisme accepte n'importe quelle chaîne, et une URL n'est pas
   autoliée en `mailto:` ;
3. **une adresse postale ou une formule de renvoi** — mais alors les articles 7.2, 11.2, 15.1 et
   19.3 promettent un « courriel », et le contrat devrait être relu en conséquence. **Ce n'est pas
   une modification que je peux faire** : c'est un acte juridique.

**L'option 3 touche le texte contractuel ; les options 1 et 2 ne touchent qu'une ligne de code.**

---

## 4. Ce que ce lot ne fait pas

- Il ne choisit pas la valeur, et ne propose pas d'adresse.
- Il ne modifie **pas une lettre** de `legal/cgv.md`.
- Il ne ferme pas `ACQ10-04` : le grief est que le contrat désigne un destinataire inexistant, et
  il le désigne toujours. Ce lot fait que **le jour où Marc tranche, une seule ligne change**, et
  qu'entre-temps l'état est compté, localisé et gardé au lieu d'être subi.

Portes : `tsc` 0 · `verify:a3r` GREEN · suite complète 76/76 fichiers, 1452 tests.
