# L4 — `hreflang` et `sitemap` : ce qui était déjà fait, et ce que je refuse d'ajouter

Branche : `chantier/i18n-d1-html-lang` · suit la réconciliation et le relevé

```
Objectif utilisateur : un moteur de recherche qui trouve une version d'une page trouve aussi ses
                       autres langues, et n'en sert pas une au mauvais lecteur.
Responsable        : Webmaster / CTO site (session Claude), sous F1
Composants touchés : tests/locale-tree.test.tsx (section G) · le relevé
                     AUCUN code de production modifié
Données / config   : aucune
Dépendances        : D1, L2 (table d'alternatives), L3. Le raccord P1 s'est révélé NON requis.
Validations        : RELEASE lancé — verify:delivery off et demo, verify:product-manifest
Autorisation       : F1, 03/12/2026 — « Ouvre L4 […] je te rends la décision, je ne te la
                     commande pas. »
Prochaine action   : aucune. L4 est clos sans ajout de mécanisme ; les raisons sont ci-dessous.
```

---

## 1. La dépendance qui bloquait ce lot n'existait pas

L4 a attendu le raccord P1 parce qu'on m'avait dit que `hreflang` exige un `x-default`, et que
`x-default` désigne la version **source** d'un document — donc qu'il fallait savoir quelle version
est la source. **La prémisse était fausse**, et je l'ai vérifiée à la source plutôt que de prendre
sa rétractation pour argent comptant.

Documentation Google, « Localized versions of your page », lue en entier :

| Question | Ce que la page dit |
|---|---|
| `x-default` obligatoire ? | **Non.** « *Consider adding a fallback page* », « *This value is recommended* ». Jamais « must » ni « required ». |
| Sa langue importe-t-elle ? | **Non.** « *There's no need to specify a language code for the `x-default` value* », « *the language of the page is irrelevant.* » |
| À quoi sert-il ? | « *While you can use the `x-default` value for any page, it was designed for language selector pages* ». |
| Faut-il désigner une version source ? | **La page ne le dit nulle part.** Elle parle de lier vers la langue « *originating/dominant* » comme conseil de maillage, pas comme désignation requise. |

**Donc `x-default` ne demande aucune provenance.** Ce lot n'avait jamais besoin de P1.

En revanche la page impose **deux exigences que la rétractation ne mentionnait pas**, et elles ne
dégradent pas : elles **annulent**.

> « *Each language version must list itself as well as all other language versions.* »
> « *If two pages don't both point to each other, the tags will be ignored.* »
> « *Alternate URLs must be fully-qualified, including the transport method (http/https).* »

Une annotation non réciproque ou relative **ne vaut pas moins qu'une bonne — elle ne vaut rien**,
et rien ne le signale.

---

## 2. Ce que L4 devait livrer était déjà livré par L2

Construit avec l'indexation activée — la seule façon de voir ce que la publication émettra :

```
/     hreflang=fr  https://<origine>/      hreflang=en  https://<origine>/en     ABSOLUES
/en   hreflang=fr  https://<origine>/      hreflang=en  https://<origine>/en     ABSOLUES

réciprocité : / se liste elle-même ✓ et renvoie vers /en ✓
              /en se liste elle-même ✓ et renvoie vers / ✓
VERDICT : COMPLÈTE
```

Les deux exigences dures sont tenues, **et pour une raison de conception, pas par chance** : les
deux pages dérivent d'une **seule** table (`lib/i18n/alternates.ts`, L2). Avant L2, le couple était
recopié dans chaque page ; deux copies peuvent diverger, et une divergence aurait fait **ignorer
les annotations des deux pages à la fois**, sans bruit.

**Il n'y avait donc rien à construire.** Ce qui manquait, c'est la preuve : j'avais écrit dans le
relevé « elle s'activera avec la publication » **sans l'avoir vérifié**. C'est corrigé, et mesuré.

---

## 3. Ce que ce lot ajoute : deux verrous, zéro mécanisme

`tests/locale-tree.test.tsx` section G.

1. **`metadataBase` est posée et absolue.** C'est elle qui rend les `hreflang` qualifiés : Next.js
   résout `alternates.languages` contre elle. La retirer ferait sortir des URL relatives, donc
   ignorer toutes les annotations. Vérifié par mutation — retirée, le test rougit en la nommant.
2. **La table est réciproque et chaque version se liste elle-même**, puisque c'est la table qui
   produit ce qui est émis.
3. **Un contrôle de l'émission réelle**, qui dort aujourd'hui (`allowIndexing` est faux, donc zéro
   `<link rel="alternate">` dans l'export) et **se réveille le jour de la publication** : tout
   `hreflang` émis doit être absolu, réciproque et se lister lui-même. C'est un **skip déclaré**,
   pas une preuve — la mesure d'aujourd'hui a été faite à la main, avec un build à indexation
   activée, et elle est reportée ci-dessus.

---

## 4. Trois choses que je n'ajoute pas, et pourquoi

| Non ajouté | Raison |
|---|---|
| **`x-default`** | Facultatif, « *designed for language selector pages* », et **le site n'en a pas**. En poser un désignerait arbitrairement la page servie aux visiteurs dont la langue n'est couverte par aucune version. L'omettre est conforme : la page de Google dit « Consider adding », pas « must ». |
| **Annotations `xhtml:link` dans le `sitemap`** | Google accepte trois méthodes et **une seule suffit** ; les balises HTML sont déjà en place et correctes. Les ajouter au `sitemap` créerait une **seconde source de vérité** à tenir d'accord avec la première — exactement la duplication que L2 a supprimée, et dont la divergence ferait ignorer les annotations. Le gain serait nul, le risque réel. |
| **Sélecteur de langue sur les pages de contenu** | **Zéro famille de traductions dans le corpus**, mesuré : 17 documents, tous `en`, aucun `translationFamilyId`. Le monter maintenant livrerait un composant qui ne rendrait jamais rien. C'est le troisième mécanisme sans consommateur que j'écarte dans ce chantier, après le point d'injection des familles et le garde-fou de marché. |

**Le jour où une première traduction est publiée**, les trois se rouvrent ensemble — et c'est alors
le contenu, pas le mécanisme, qui manquera.

---

## 5. Sorties brutes

```
$ SITE_ORIGIN=… PUBLIC_ORIGIN_APPROVED=true PUBLIC_INDEXABLE_BUILD=true pnpm build
  ✓ Compiled successfully
  pages portant un hreflang : 2
  VERDICT réciprocité : COMPLÈTE
  x-default : absent sur les deux (décision, §4)
  sitemap : 2 <url>, 0 annotation xhtml:link

$ pnpm vitest run tests/locale-tree.test.tsx        23 passed (23)
mutation « metadataBase retirée » :
  AssertionError: metadataBase absente pour fr: expected undefined to be an instance of URL
$ pnpm typecheck                                    exit 0
```

**Et une erreur d'instrument, consignée parce qu'elle a failli produire un faux rapport.** Mon
premier relevé des `hreflang` annonçait `hreflang=f href=r` sur toutes les pages — une rupture
totale. C'était **mon script** : en cheerio, `.map(...).get()` **aplatit** les tableaux, et je
destructurais donc des **caractères**. Le site était correct depuis le début. Corrigé avec
`toArray()`, et la raison est écrite dans le test pour que personne ne la repaie.

C'est la deuxième fois aujourd'hui qu'un instrument faux m'a presque fait rapporter un désastre
inexistant — après les 186 échecs de `vitest` qui venaient des copies de `.artifacts/`. **Un
instrument se vérifie avant la chose qu'il mesure.**
