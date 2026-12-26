# Pourquoi la ligne « À la fin » de `/tarifs` doit changer

**Ce document ne corrige rien et ne publie rien.** Il n'est ni un correctif, ni un
diff, ni un patch : il ne touche ni `main`, ni la grille tarifaire, ni aucune
garde. Il existe pour qu'un défaut mesuré et son fondement contractuel survivent
à la perte d'un conteneur — deux ont été perdus le 24/12 au soir.

Un correctif vérifié existe, gaté sur les quatre profils, et il n'a pas pu être
poussé : la commande a été refusée cinq fois par le classificateur du mode auto,
motif « Undermining Oversight ». La cause est **inconnue** — l'hypothèse qui
semblait la meilleure, « ce lot modifie l'assertion d'une garde existante », a
été démentie le 25/12 par un autre lot qui en modifie une aussi et qui est passé.

---

## 1. Où

```
components/site/ModalitesSurface.tsx        fonction `Sortie()`
  `exit === null`                           rend `c.nonEtabli` sans distinguer le genre d'offre
  branche `reverts_to`                      rend `offre.exit.planId` BRUT

lib/i18n/modalites-copy.ts:130              nonEtabli: "Non établi à ce jour"
lib/i18n/modalites-copy.ts:132              retombeSur: "Retour à l'offre"
```

`modalites-copy.ts:130` **n'est pas le défaut** : c'est un libellé générique,
légitime, employé ailleurs dans la grille. C'est son emploi en colonne payante
qui est faux, pas la chaîne.

## 2. Ce qui est servi, mot pour mot

Mesuré sur la production le 25/12/2026, page `/tarifs`, ligne « À la fin » :

```
Découverte   —
Essai Pro    « Retour à l'offre free »      ← identifiant interne sur une surface commerciale
Pro          « Non établi à ce jour »       ← contredit par les CGV du même site
```

Chaque phrase apparaît **deux fois** dans le HTML brut : une en texte visible,
une dans la charge RSC qui duplique l'arbre. Un compte de 2 et un compte de 1
sont donc tous deux justes, sur deux objets différents.

## 3. Pourquoi chacune doit changer

### « Non établi à ce jour » — faux contre le contrat de l'entreprise

`legal/cgv.md`, **article 11.2**, servi publiquement depuis le 21 novembre 2026 :

> « La résiliation prend effet à la fin de la période en cours.
>   **Le compte revient alors à l'offre gratuite.** »

Un rapporteur l'a formulé mieux que nous : *« on me demande 249 € par mois en
m'écrivant qu'on ne sait pas ce qui se passe au terme »*. Deux contre-recettes
l'ont établi indépendamment, dont une qui a vérifié les articles 11.2 et 11.5.

La raison inscrite dans le code pour justifier « non établi » **était périmée, et
elle portait sur autre chose** : elle disait « jamais "résiliable à tout moment" :
l'article 11.2 renvoie à un destinataire qui n'existe pas encore ». Le MOYEN de
résilier dépendait en effet d'un gabarit non rempli. **La CONSÉQUENCE n'en a
jamais dépendu** — le même article l'énonçait déjà, huit jours avant que la case
n'apparaisse.

Ce qui doit être écrit est donc la conséquence que le contrat énonce, **dans ses
termes**, et rien de plus. Pas le moyen : ni « à tout moment », ni délai, ni prise
en charge. La case dit ce qu'il advient à la fin, pas comment on y va.

### « Retour à l'offre free » — un identifiant interne servi au public

`free` est le `planId` de la projection produit
(`product-catalog/textos-v0.offer-comparison.json`), rendu tel quel.

C'est la même faute que « Discovery » → « Découverte », corrigée deux jours plus
tôt, et elle tombe sous une interdiction permanente du Release Owner : *« aucun
identifiant interne ne doit être visible »*.

Le nom commercial exact est **Découverte**. Il ne doit pas être écrit à la main :
l'offre gratuite est celle dont `prixMensuel` est `null` dans
`lib/config/tarifs.ts`, et l'annexe la nomme. Une seconde déclaration qu'aucun
test ne compare est la faute que `OFFRES_PAYANTES` corrige juste au-dessus dans
le même fichier.

Et un `planId` qu'on ne sait pas nommer ne se rend **pas** en identifiant brut :
il se rend « non établi ». Mieux vaut une case qui dit qu'on ne sait pas qu'une
case qui montre la plomberie.

## 4. Comment vérifier que c'est corrigé

Sur le servi, pas sur les sources :

```
curl -s https://textos-site.vercel.app/tarifs | grep -oF "Non établi à ce jour"  | wc -l
curl -s https://textos-site.vercel.app/tarifs | grep -oF "Retour à l'offre free" | wc -l
```

**Attention au piège, et il est réel** : « Non établi à ce jour » ne doit pas
tomber à zéro sur la page. C'est un libellé générique employé ailleurs dans la
grille. Ce qui doit disparaître est son occurrence **dans la ligne « À la fin »,
colonne payante** — visée par `data-ligne="sortie"` et `data-colonne="paid"`.
Compter la chaîne nue ferait lire une régression qui n'existe pas.

## 5. Une garde existante tient l'état faux

`tests/modalites-ecran.test.ts` **exige** aujourd'hui la présence de
« Non établi à ce jour » dans cette cellule. Autrement dit : un banc tient
l'erreur comme une obligation, et toute correction le fait rougir.

Le contrôle de permissions qui refuse la poussée n'a donc pas tort sur la
**forme** — une garde dont on change l'attendu peut masquer une surveillance.
Le fond, lui, est à l'envers : ici la surveillance protège une phrase qu'un
contrat public dément depuis cinq semaines.

L'assertion doit changer, et la raison doit être écrite dans la garde plutôt que
portée par un diff : **la conséquence du 11.2 est due, le moyen ne l'est pas.**
