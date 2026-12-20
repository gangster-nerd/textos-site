# `/request-measurement` — un défaut réparé, deux décisions à prendre

Mesuré et écrit le 20/12/2026. Branche `site/request-measurement`, poussée, **non fusionnée**.
Rien n'est publié.

---

## 1. Réparé : la confirmation affirmait une réception impossible

Le même export servait les deux pages :

```
/request-measurement           « This form is not accepting submissions yet.
                                 No request can be recorded at this time. »
/request-measurement/received  <title>Request received.</title>   <h1>Request received.</h1>
```

La page de formulaire branchait sur le mode de conversion ; la confirmation ne branchait sur rien.
En mode `off` il n'y a pas d'endpoint et le formulaire n'est pas même rendu : **aucune demande n'a pu
être reçue.** L'URL est atteignable — `/privacy` lie le parcours, et `noindex` n'empêche personne
d'ouvrir un lien.

**Pourquoi aucune garde ne l'attrapait**, et c'est le point à retenir : la liste
`FORBIDDEN_CONVERSION_PHRASES` interdit douze formulations — « automatically », « within 24 »,
« you will receive ». Toutes **promettent**. « Request received. » ne promet rien : elle **constate**,
au passé. Une liste de promesses interdites ne voit pas un constat faux.

Le correctif ne contient **aucune phrase nouvelle** : en `off`, la page rend le titre du formulaire
et son message d'indisponibilité, deux chaînes déjà gouvernées et déjà servies à côté. Mesuré dans
les deux modes constructibles, avec le même banc non réécrit :

| mode | formulaire | confirmation |
|---|---|---|
| `off` | indisponible | « Request a measurement » + le message d'indisponibilité |
| `demo` | actif | « Request received. » — identique à avant |

Le mode `live` n'est pas constructible ici (il exige un endpoint et des mentions légales publiées) :
je ne prétends pas l'avoir vérifié.

---

## 2. DÉCISION 1 — la page n'existe qu'en anglais

```
app/(en)/request-measurement           présent
app/(fr)/request-measurement           ABSENT
/privacy elle-même                     anglophone seule
```

Le parcours commercial du site, et la page de confidentialité qui y mène, n'existent **que** en
anglais, sur un site dont l'accueil est bilingue et dont la langue racine est le français.

Cela rejoint l'inventaire `docs/chantiers/architecture-internationale-20261212/INVENTAIRE.md` : c'est
la même classe de question, et elle ne se tranche pas page par page. Deux lectures :

- **le parcours commercial est anglophone par décision** — alors l'accueil français ne devrait pas y
  conduire, et il faut vérifier qu'il n'y conduit pas ;
- **le parcours doit suivre les deux langues** — alors c'est un lot de traduction, à cadrer avec la
  décision de domaine que l'inventaire attend déjà.

Je n'ai rien traduit : écrire la version française serait créer de la copy commerciale sans
décision.

---

## 3. DÉCISION 2 — le seul lien entrant de tout l'export vient de `/privacy`

Mesuré sur les 31 pages exportées : **une seule** lie le parcours, et c'est la politique de
confidentialité. Son contexte :

> « TextOS has not yet published a legal notice for the measurement-request form. Until it does, no
> live submission is accepted — see the measurement-request page. »

Ce lien est **cohérent avec l'état du produit** : il existe pour dire que rien n'est accepté. Mais il
a pour conséquence que la seule route vers la page de demande passe par la politique de
confidentialité. Ni l'accueil, ni les tarifs, ni la méthodologie n'y mènent.

Tant que le mode est `off`, c'est défendable — il n'y a rien à proposer. **La décision se pose le
jour où le mode passe à `demo` ou `live` :** où le CTA doit-il apparaître, et sur quelles surfaces ?
C'est la même question que le périmètre des gardes de copie
(`docs/chantiers/gardes-copie-20261220/DOSSIER.md` §3), et les deux gagneraient à être tranchées
ensemble.

---

## 4. Ce que ce dossier ne dit pas

Il ne dit pas que le parcours est prêt. Il dit que la contradiction technique est levée, et que les
deux questions restantes sont éditoriales. L'activation commerciale reste une décision de Marc
(A1.5), et rien dans ce lot ne l'approche.
