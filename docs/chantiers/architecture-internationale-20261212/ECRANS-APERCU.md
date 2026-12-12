# Les écrans qui ne vivent qu'en aperçu

**Mesuré le 12/12/2026.** Inventaire, pas campagne : rien n'est corrigé ici, et les fautes
rencontrées en chemin sont nommées sans être touchées.

## Pourquoi cette mesure

Parce qu'en corrigeant les hubs de sujet j'ai rencontré un mécanisme que personne n'avait nommé :
l'état vide du hub **était déjà écrit**, et le `notFound()` ne masquait pas un défaut — il différait
une relecture. Son texte disait « scaffolded from the governed corpus », du vocabulaire interne, et
« when articles land they will appear here », une promesse d'avenir. Les deux dormaient tant que
seul l'aperçu les voyait.

> **Rendre visible un écran déjà écrit ne le livre pas : ça le soumet pour la première fois aux
> règles.**

D'où la question : combien d'autres écrans sont dans cet état, et qu'est-ce qui les tient hors du
servi ?

## Méthode

Quatre constructions, deux références × deux modes, manifeste de chaque page (texte visible dans
`<main>` sans JavaScript, titre, directives `robots`, octets), puis différence. Code de sortie de
chaque construction lu avant toute lecture de résultat.

```
main @ b17e220              consommateur 29 pages · aperçu 40 pages
site/hub-vide-dit-vide @ 5ebe3d5   consommateur 29 pages · aperçu 40 pages
```

## Résultat : douze pages, et c'est tout

| | `main` | après le lot 2 |
|---|---|---|
| pages d'aperçu **seulement** | **12** | **12** |
| pages servies mais **blanches** | **8** | **0** |
| pages servies nettement plus maigres | 1 | 5 |

Les douze sont les articles brouillons d'`insights`, de 8 717 à 11 556 caractères visibles chacun —
environ 124 000 caractères de texte au total. Les huit pages blanches de `main` sont les hubs de
sujet, que le lot 2 ferme. Les « plus maigres » sont des états vides légitimes : un hub qui dit
n'avoir rien à montrer est plus court que le même hub listant ses articles.

## Ce qui les tient hors du servi

```
lib/config/preview-visibility.ts        previewVisibility.showDraftContent
app/(en)/insights/[slug]/page.tsx:50    generateStaticParams filtre dessus
app/(en)/insights/[slug]/page.tsx:262   notFound() de ceinture et bretelles
```

## Une configuration suffit-elle à les servir ? NON, et c'est délibéré

C'était la question qui comptait. La réponse est écrite dans le fichier, avec sa raison :

- `VERCEL_ENV === "production"` rend `showDraftContent: false`, **sans condition, et en premier**.
- `VERCEL_ENV === "production" && CONTENT_PREVIEW_MODE === "true"` **jette à la construction** —
  le déploiement échoue au lieu de servir.
- Le fichier **rejette explicitement** `allowIndexing === false` comme source de visibilité, et dit
  pourquoi : un déploiement de production avec l'indexation coupée ne doit pas exposer d'un coup
  tous les brouillons, *« a data-integrity failure, not a search-visibility one »*.

**Conséquence qui ferme l'inquiétude de départ : ouvrir le verrou d'indexation n'expose aucun
brouillon.** Les deux axes sont indépendants par construction, et la raison en est écrite sur place.
Ce qui servirait un brouillon, c'est de passer son `publicationStatus` à `published` — un acte
éditorial document par document, pas un interrupteur.

## Et la correction de ma propre formule

J'avais dit que ces douze textes n'avaient « jamais été relus aux règles ». **C'est faux, et la
mesure le dit.** `verify:product-manifest` lit `routedCollections`, qui retient tout dossier de
`content/` doté d'une page dynamique :

```
content/faq           1 fichier    page dynamique oui
content/insights     12 fichiers   page dynamique oui    ← les douze brouillons
content/methodology   4 fichiers   page dynamique oui
content/managed-corpus              page dynamique AUCUNE
```

Et la garde annonce **17 provenances résolues** = 12 + 4 + 1. Le texte des brouillons **est déjà
contrôlé** contre le manifeste produit.

## Ce qui n'est réellement lu par rien : la copie des écrans

La distinction est là, et c'est elle que mon cas du hub a révélée.

- **Le contenu** — le Markdown des douze — est couvert par `verify:product-manifest`.
- **La copie d'interface** — la prose anglaise écrite dans les `.tsx` — n'est lue par **aucune
  garde**. Aucune ne lit l'anglais d'un écran.

Les trois éléments d'interface réservés à l'aperçu :

| fichier | marqueur | texte |
|---|---|---|
| `app/(en)/insights/[slug]/page.tsx:354` | `data-role="draft-banner"` | « DRAFT · NOT PUBLIC » + « This article has not been published. It is served to reviewers only… » |
| `app/(en)/insights/page.tsx:104` | `data-role="draft-badge"` | « draft · not public » |
| `app/(en)/insights/topic/[slug]/page.tsx:251` | `data-role="topic-hub-draft-badge"` | « draft · not public » |

**Mesuré sur l'export servi** (29 pages, construction consommateur, code de sortie 0) : **0
occurrence** de chacun de ces cinq motifs. Ils ne se rendent que pour un document brouillon, et un
brouillon n'est jamais servi.

**Nommé sans être corrigé, comme le mandat le demande** : « draft · not public » et « DRAFT · NOT
PUBLIC » sont eux-mêmes du vocabulaire de registre interne. C'est juste et utile pour un relecteur,
et inatteignable par un client. Je ne les touche pas.

## Conclusion

**Le compte est petit et la question se ferme.** Douze pages, un seul mécanisme qui les tient, et ce
mécanisme ne cède pas à une variable d'environnement — il jette. Les trois éléments d'interface
réservés à l'aperçu ne peuvent pas atteindre le servi sans un changement de code.

Ce qui reste vrai, et qui est la leçon plutôt que le risque : **aucune garde ne lit la prose
anglaise d'un écran.** Le hub l'a montré parce qu'un `notFound()` l'avait différée pendant des mois.
Ce n'est pas une exposition en attente, c'est un angle mort de l'outillage — et il n'a rien de
spécifique à l'aperçu.
