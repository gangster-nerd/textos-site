# Ce qui change pour un visiteur — production contre branche

**Avant** : `6c3add64`, le SHA servi en production (déploiement du 25/11/2026).
**Après** : `chantier/i18n-d1-html-lang`.
**Méthode** : un export statique complet de chaque côté, construits séparément, comparés
**élément par élément** sur les 28 pages. Aucune déduction : tout ce qui suit est lu dans le HTML
livré.

Ce document ne recommande rien et ne dit pas que le lot est prêt à publier. Il dit ce qui change.

---

## 1. La correction à faire d'emblée : les « 13 pages » ne changent pas de langue

Le dossier porte depuis ce matin une inquiétude sur treize pages dont la langue déclarée serait en
jeu. **Mesuré sur les deux exports, leur `<html lang>` ne bouge pas** : la production les sert déjà
en `en`, et la branche les sert en `en`.

Le désaccord sur ces treize pages opposait **deux branches de travail**, pas la production à la
branche. L'autre branche (`site/langue-racine-et-registre-20261201`) les aurait déclarées
**françaises** alors que leur texte est anglais ; cette branche-ci ne les touche pas.

**Rien à décider là-dessus pour publier ce lot.** Que ces pages *deviennent* françaises reste une
décision de traduction, séparée, et aucune ligne de ce lot ne la préempte.

---

## 2. Ce qu'un visiteur voit changer

### 2.1 Trois pages cessent de se déclarer anglaises alors qu'elles sont françaises

| Page | `<html lang>` avant | après |
|---|---|---|
| `/` (accueil français) | `en` | **`fr`** |
| `/legal` (documents légaux) | `en` | **`fr`** |
| `/legal/cgv` (conditions générales) | `en` | **`fr`** |

C'est le défaut d'accessibilité en vigueur sur le site public. `<html lang>` est ce que lisent **en
premier** un lecteur d'écran, la césure typographique, le sélecteur CSS `:lang()` et les moteurs.
Sur ces trois pages, tout ce qui est hors du contenu principal — le lien d'évitement, l'en-tête, le
pied de page — était annoncé en anglais à un lecteur d'écran français.

Les CGV sont la page la plus concernée : 18 928 caractères de texte français, déclarés anglais.

**Effet secondaire, sur ces trois pages seulement** :

| Élément | avant | après |
|---|---|---|
| lien d'évitement (1er élément au clavier) | « Skip to content » | « **Aller au contenu** » |
| `aria-label` de la navigation | « Main » / « Legal » | « **Navigation principale** » / « **Informations légales** » |

Les **libellés des liens** de navigation (« Insights », « Methodology », « FAQ », « Privacy ») ne
changent pas : ils nomment des pages dont le contenu est anglais, et un libellé traduit mentirait
sur sa destination. Ils sont désormais marqués comme étant en anglais, pour qu'un lecteur d'écran
français les prononce correctement.

### 2.2 Deux pages gagnent un sélecteur de langue visible

| Page | avant | après |
|---|---|---|
| `/` | aucun sélecteur ; un lien « English version » aligné à droite | **sélecteur : « Français » (page courante) · « English » → `/en`** |
| `/en` | aucun sélecteur ; un lien « Version française » | **sélecteur : « English » (page courante) · « Français » → `/`** |

La langue courante est affichée sans être cliquable, et porte `aria-current` : un lecteur d'écran
annonce « vous êtes ici ». Les noms de langue sont écrits **dans leur propre langue** — « Français »,
jamais « French ».

**Les 26 autres pages n'ont pas de sélecteur**, et c'est délibéré : elles n'existent que dans une
langue. Un sélecteur y proposerait un choix qui n'existe pas.

**Rien n'est mémorisé** : ce sont des liens. Aucun cookie, aucun stockage sur l'appareil du
visiteur, aucune redirection automatique. La page `/privacy` reste donc exacte quand elle écrit
qu'aucune donnée n'est collectée en dehors du formulaire de demande de mesure.

### 2.3 Les aperçus de partage des deux pages légales cessent d'être anglais

Quand `/legal` ou `/legal/cgv` est partagé sur un réseau social ou une messagerie :

| Page | `og:title` avant | après |
|---|---|---|
| `/legal` | « TextOS — Authority Intelligence System » | « **Documents légaux — TextOS** » |
| `/legal/cgv` | « TextOS — Authority Intelligence System » | « **Conditions générales de vente et d'utilisation — TextOS** » |

Même chose pour la description de partage, qui passe de l'accroche anglaise au résumé français
déjà écrit sur chaque page. **Aucun texte n'a été rédigé pour cela** : ces titres et descriptions
existaient déjà sur les pages, et une valeur posée en dur les écrasait.

### 2.4 Les 28 pages déclarent la langue de leur aperçu de partage

`og:locale` était **absent partout**. Il vaut désormais `fr_FR` sur les trois pages françaises et
`en_US` sur les autres, en accord avec le `<html lang>` de chacune.

**Pour 15 pages, c'est le seul changement** : `/404`, `/authors/marc-prempain`, `/faq`,
`/faq/does-textos-automatically-verify-claims`, `/insights`, les quatre `/methodology/*`,
`/privacy`, les trois `/reference-preview/*`, `/request-measurement` et
`/request-measurement/received`. Leur texte, leur titre et leurs liens sont identiques à ceux en
ligne aujourd'hui.

### 2.5 La page « introuvable » et les trois pages d'aperçu de référence

Ces quatre-là sont nommées à part parce qu'elles ont failli changer plus que prévu, et qu'elles
sont les seules du site à vivre hors d'une racine de langue.

**`/404`** — la page affichée pour toute adresse inconnue. Pour le visiteur, **rien ne change
d'autre que l'ajout d'`og:locale`** : même titre, même texte, même cadre. Il a fallu une correction
pour en arriver là : la restructuration lui avait fait perdre le suffixe « | TextOS » de son titre
et sa description de partage, parce que cette page n'a aucun gabarit parent dont hériter. Trouvé en
comparant les deux exports, pas en relisant le code, et épinglé par un test.

**`/reference-preview/*`** (trois pages) — **seul `og:locale` est ajouté**, et il est désormais tiré
de la langue que chaque document déclare, et non d'une valeur posée sur la page. Elles composaient
leur propre aperçu de partage, ce qui leur faisait perdre la langue déclarée par leur racine : un
mécanisme de Next.js, pas un oubli. Leur texte, leur titre et leurs liens sont identiques à ceux en
ligne.

---

## 3. Ce qui ne change pas, et qui a été protégé explicitement

**Aucune copie publique n'a été réécrite.** Les deux accroches anglaises de partage sont
conservées **au caractère près** :

```
og:title        « TextOS — Authority Intelligence System »
og:description  « Measure authority presence in AI answer engines — reproducibly and defensibly. »
```

Cela mérite d'être dit parce que **j'ai failli les changer**. Ma première version du correctif
réparait les pages françaises en supprimant ces deux valeurs pour **toutes** les langues — et
l'`og:description` anglaise devenait alors la description de page. Je ne l'ai vu qu'en comparant
les deux exports. Un test épingle désormais ces deux chaînes : toute modification future les fait
échouer.

Également inchangé :

- **les 28 URL publiques** — aucune adresse ne change, aucun lien entrant ni signet ne casse ;
- **le texte de toutes les pages** — ce lot ne traduit rien et ne rédige rien ;
- **les prix, les plafonds, les offres, les disponibilités** — rien n'y touche, et le contrôle qui
  vérifie que le site ne promet pas plus que le produit passe ;
- **les libellés de navigation** et le nom « TextOS » ;
- **9 pages de hub de sujets vides** (`/insights/topic/*`) — identiques des deux côtés.

---

## 4. Ce qui reste faux après ce lot

Nommé, pas omis.

1. **Les coordonnées personnelles dans les conditions générales.** `out/legal/cgv.html` contient
   l'adresse de courriel personnelle de Marc (cinq fois, en lien cliquable), une adresse postale et
   un numéro SIREN. **Préexistant** — ce lot ne touche aucun contenu légal. Aujourd'hui le site
   entier est en `noindex` et n'est pas référencé, mais `noindex` empêche l'indexation, pas la
   visibilité : la page est lisible par quiconque l'ouvre dès la publication. **C'est une décision
   qui appartient à Marc**, et elle est en tension avec l'obligation légale d'identification de
   l'éditeur dans des conditions de vente.

2. **Neuf pages sans attribut de langue** : les hubs de sujets `/insights/topic/*` et
   `/insights/__empty_insights__`. Ce ne sont pas des pages du site mais le document d'erreur de
   Next, produit parce que ces hubs n'ont aucun contenu publié à montrer. Elles portent `noindex` et
   sont absentes du plan du site. **Inchangé par ce lot**, dans les deux sens.

3. **Aucun `hreflang` n'est émis aujourd'hui — et ce qui sera émis à la publication est
   désormais MESURÉ, plus supposé.** La déclaration destinée aux moteurs est conditionnée au
   verrou d'indexation, donc absente de l'export courant. J'avais écrit « elle s'activera avec la
   publication » sans l'avoir vérifié. Construit avec l'indexation activée, voici ce qui sort :

   ```
   /     hreflang=fr  https://<origine>/      hreflang=en  https://<origine>/en
   /en   hreflang=fr  https://<origine>/      hreflang=en  https://<origine>/en
   ```

   URL absolues, réciproques, chaque version se listant elle-même. Ce sont les **deux exigences
   qui, non tenues, font IGNORER les annotations** plutôt que les dégrader (documentation Google,
   lue à la source : « *Each language version must list itself as well as all other language
   versions* », « *If two pages don't both point to each other, the tags will be ignored* »,
   « *Alternate URLs must be fully-qualified* »). Elles sont tenues parce que les deux pages
   dérivent d'une seule table.

4. **`/authors/marc-prempain` est trop courte pour être mesurée** : 51 caractères de texte. Elle
   est déclarée anglaise parce qu'elle est servie avec les pages anglaises ; la mesure automatique
   ne tranche pas. Ce n'est pas un verdict faible, c'est une absence de verdict.

5. **Une seule paire de traductions existe** (`/` ↔ `/en`). Les 26 autres pages n'ont pas de
   version dans une autre langue, et ce lot n'en crée aucune.

6. **Aucun `x-default`, et c'est conforme.** La documentation de Google le présente comme
   facultatif (« *Consider adding* », « *recommended* » — jamais « must »), précise que
   « *the language of the page is irrelevant* » et qu'il « *was designed for language selector
   pages* ». Le site n'a pas de page de sélection de langue : poser un `x-default` reviendrait à
   désigner arbitrairement une page de repli pour les visiteurs dont la langue n'est couverte par
   aucune version. L'omettre est le comportement conforme, et c'est une décision, pas un oubli.

---

## 5. Comment ce relevé a été produit

```
export AVANT : 6c3add64 construit dans un worktree isolé   28 pages HTML
export APRÈS : branche construite dans le dépôt            28 pages HTML
comparaison  : par page, sur 11 éléments lus dans le HTML livré
               <html lang> · <main lang> · og:locale · og:title · og:description · <title>
               présence du sélecteur · liens du sélecteur · aria-current
               lien d'évitement · aria-label de navigation

résultat     : 19 pages changées · 9 documents d'erreur identiques des deux côtés
               dont 3 changent de <html lang> · 2 gagnent le sélecteur
               et 15 ne changent QUE par l'ajout de og:locale
```
