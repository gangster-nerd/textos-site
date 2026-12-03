# Réconciliation avec `site/langue-racine-et-registre-20261201`

Cette branche (`chantier/i18n-d1-html-lang`) est désignée branche d'intégration. L'autre branche,
`site/langue-racine-et-registre-20261201` @ `cf0618dafdda8f50abe26464fdde76a9b44686a0`, a fait une
partie du même travail **deux jours avant** cette session, avec la même base `6c3add64`. Je ne la
citais nulle part : je ne l'avais pas vue, et personne ne me l'avait nommée.

> **La désignation dit qui intègre, pas qui avait raison.** L'autre branche a quatre commits de
> travail réel, un correctif que je n'avais pas, et deux défauts qu'elle a trouvés avant moi.

---

## 1. Le désaccord de FAIT, tranché par la mesure

Les deux branches ne disent pas la même chose sur la langue de 14 pages. Ce n'est pas un conflit de
fusion : c'est une question de fait.

**Méthode** : `detectContentLanguage` (lot L2) sur le texte du `<main>` de chaque page, en-tête,
pied et navigation retirés. Fixtures = l'export réel, jamais une phrase composée depuis les listes
testées. **Les deux branches ont été BUILDÉES**, et chacune mesurée sur son propre export — je n'ai
pas déduit la sortie de l'autre de ses messages de commit.

### Son export (`cf0618da`), mesuré

```
404.html                                  lang=fr  détecté=fr    fr=   4 en=   0
index.html                                lang=fr  détecté=fr    fr= 129 en=  22
legal.html                                lang=fr  détecté=fr    fr=  14 en=   0
legal/cgv.html                            lang=fr  détecté=fr    fr= 929 en=   0
en.html                                   lang=en  détecté=en    fr=   0 en= 194
authors/marc-prempain.html                lang=fr  détecté=null  fr=   0 en=   1   (51 car. : trop court)
faq.html                                  lang=fr  détecté=en    fr=   0 en=   5   ← DÉSACCORD
faq/does-textos-…-verify-claims.html      lang=fr  détecté=en    fr=   1 en= 234   ← DÉSACCORD
insights.html                             lang=fr  détecté=en    fr=   0 en=   4   ← DÉSACCORD
methodology/authority-presence.html       lang=fr  détecté=en    fr=   0 en= 216   ← DÉSACCORD
methodology/direct-indirect-total.html    lang=fr  détecté=en    fr=   1 en= 204   ← DÉSACCORD
methodology/measurement-quality-ledger    lang=fr  détecté=en    fr=   0 en= 204   ← DÉSACCORD
methodology/not-observable-is-not-zero    lang=fr  détecté=en    fr=   0 en= 199   ← DÉSACCORD
privacy.html                              lang=fr  détecté=en    fr=   0 en=  12   ← DÉSACCORD
reference-preview/… (×3)                  lang=fr  détecté=en    fr=   0 en=3/7/10 ← DÉSACCORD
request-measurement.html                  lang=fr  détecté=en    fr=   0 en=  13   ← DÉSACCORD
request-measurement/received.html         lang=fr  détecté=en    fr=   0 en=  21   ← DÉSACCORD

TOTAL hors documents d'erreur : fr=4  en=14  indécis=1
```

**13 pages déclarent `lang="fr"` pendant que leur texte est anglais**, avec des marges qui ne
laissent pas de place au doute : 234, 216, 204, 199 marqueurs anglais contre 0 ou 1 français.

### Mon export, même méthode

Les 15 pages anglaises déclarent `en`, les 3 françaises déclarent `fr`, `authors/marc-prempain`
déclare `en` et son texte (51 caractères) ne tranche pas — l'anglais est le choix du groupe qui
le sert, et c'est la seule page où la mesure ne départage pas.

### Ce que je ne conclus PAS

**Son raisonnement n'est pas absent, il porte sur autre chose.** Son commit `5594d1f` écrit :

> « le français reste à la RACINE sans préfixe, les autres langues sont préfixées. décision d'URL
> assumée : prefixer toutes les langues changerait CHAQUE url française déjà indexée, et
> `output: "export"` n'émet aucune 301 »

C'est une décision d'**URL**, et elle est bonne : ne pas déplacer les routes existantes, et le
motif `output: "export"` n'émet aucune 301 est exact et vérifiable. Le défaut n'est pas là. Il est
qu'**une politique d'URL a été appliquée comme si elle disait la langue du contenu** : « la racine
est française » est devenu « les pages de la racine sont françaises », ce que le texte contredit.

**Une condition de sa prémisse, à verser au dossier** : « chaque URL française déjà indexée ».
Mesuré sur son propre export comme sur le mien, `out/robots.txt` rend `User-Agent: * / Disallow: /`
et chaque page porte `noindex, nofollow` — `siteConfig.allowIndexing` est faux. **Aucune URL n'est
indexée aujourd'hui.** Cela n'invalide pas sa conclusion (ne pas casser d'URL reste juste : liens
entrants, signets, partages), mais cela en retire l'argument le plus fort, et il faut le dire.

**Et son choix d'URL est retenu** : ma branche ne préfixe rien non plus. Les 28 URL sont
inchangées. Nous étions d'accord sur l'URL ; nous divergions sur la langue.

---

## 2. Ce que je reprends d'elle, fichier par fichier

| Fichier | Décision | Raison |
|---|---|---|
| `lib/i18n/copy-guards.ts` | **repris**, adapté sur un seul nom | Le défaut qu'il corrige est réel et je ne l'avais pas vu : seize fichiers de `tests/` protègent la copie publique par motifs **français ou anglais**. Publier une langue de plus en l'état, c'est publier de la copie commerciale **sans garde**. Son test de complétude fait rougir la CI si une langue déclarée n'a pas ses motifs. Adapté : `SITE_LOCALES`/`SiteLocale` → `CONTENT_LOCALES`/`ContentLocale`. **Aucun motif ajouté, retiré ni modifié.** Provenance en en-tête. |
| son `tests/i18n-foundation.test.ts` | **repris en partie** → `tests/copy-guards.test.ts` | Les cas de gardes et d'accents sont repris tels quels. **Écartés** : les cas sur `siteLocaleOfPath`, `htmlLangOfPath` et `DEFAULT_SITE_LOCALE = "fr"`, qui épinglent la classification que §1 réfute. Les reprendre aurait importé une classification fausse avec un correctif juste. |
| le repli d'accents | **repris, et appliqué à MON détecteur** | Voir §3 : le même défaut était dans mon code. |
| `app/not-found.tsx` (sa version) | **écarté — nous avions déjà la même solution** | Elle a trouvé indépendamment que `not-found.tsx` perd son statut global sous layouts racines multiples, et lui a donné sa propre coquille. C'est exactement ma correction de D1. Rien à prendre : convergence, pas emprunt. |
| `app/(en)/not-found.tsx` (404 par groupe) | **écarté, avec mesure** | Sous `output: "export"`, un `not-found` de groupe n'émet **aucun fichier distinct** : son propre `out/` ne contient que `404.html`. Le raffinement n'a pas d'artefact. Je le note comme utile le jour où le site cesserait d'être statique. |
| son 404 en français | **écarté** | Le 404 s'affiche pour toute URL inconnue d'un site dont 15 pages sur 18 sont anglaises. `DEFAULT_CONTENT_LOCALE = "en"` est dérivé de cette mesure. Son 404 français est cohérent avec sa classification, qui est celle que §1 réfute. |
| `lib/site/route-source.ts` (résolution agnostique du groupe) | **écarté, et c'est discutable** | Elle **découvre** les groupes présents sous `app/` ; mon `lib/routes/page-file.ts` les **dérive** de `CONTENT_LOCALES`. Les deux résolvent le même défaut, qu'elle décrit mieux que moi : « le manifeste d'attribution rendait une liste VIDE sans rien signaler ». Sa forme est plus générale (un groupe non linguistique comme `(marketing)` serait trouvé) ; la mienne est plus stricte (un groupe qui n'est pas une locale est un défaut, pas une route). **Je garde la mienne parce qu'elle est déjà raccordée à six appelants et couverte par mutation**, pas parce qu'elle serait meilleure. À rouvrir si un groupe non linguistique apparaît. |
| son registre `locales.ts` (`SITE_LOCALES`, `siteLocaleOfPath`) | **écarté** | `siteLocaleOfPath` déduit la langue du **chemin** ; ma table la tient du **contenu** (déclarée par document, lot L3) et la vérifie sur le texte rendu. Déduire la langue du chemin est précisément ce qui a produit les 13 désaccords. |
| ses remappages de chemins de test (8 fichiers) | **écarté** | Mêmes fichiers, même correction, déjà faite ici via `resolvePageFile`. Convergence. |

**Aucune fusion automatique n'a été faite.** Aucun `git merge`, aucun `cherry-pick`, aucun
force-push. Les deux fichiers repris ont été copiés et relus ligne à ligne, avec leur provenance.

---

## 3. Le même défaut était dans MON code, et elle me l'a fait trouver

Son correctif `cf0618d` porte sur les gardes de copie. **Mon détecteur de langue avait le même
défaut, et je ne l'avais pas vu.**

```
AVANT, sur une phrase française réelle :
  précomposé → fr, 11 marqueurs
  décomposé  → fr,  9 marqueurs     ← « très », « précises », « après », « méthode » perdus
```

`detectContentLanguage` tokenisait sans replier les accents. Un accent combinant n'étant pas une
lettre, `après` décomposé se découpe en `apre` + `s` et ne correspond à aucune entrée. La marge
tenait sur cette phrase ; **elle ne tiendrait pas sur un texte court**, et c'est précisément sur les
textes courts que mon détecteur rend déjà `null`.

Portée connue et bornée : la liste `fr` compte **3 entrées accentuées sur 53** (`après`, `très`,
`être`), la liste `en` **zéro** — ce qui recoupe exactement le relevé que l'autre branche cite de la
lane espagnole (fr 3/53, en 0/41). Corrigé par le même remède : replier les **deux** côtés, le texte
et la liste. Le repli ne peut pas faire marquer l'anglais sur du français ici : aucune des trois
entrées repliées n'est un mot anglais.

**Et un piège que j'ai introduit en portant son test** : écrite en caractère brut, la forme
décomposée disparaîtrait si un éditeur normalisait le fichier en NFC — le test resterait **vert** en
ayant cessé d'éprouver le cas. Elle est donc écrite en échappement `́`, avec la raison à côté.

---

## 4. Vérification demandée par Marc — sur LE MÊME export

Un seul `out/`, construit une fois, 28 pages.

```
── <html lang> ─────────────────────────────────────────────────────────────────
/                                    lang=fr  texte détecté=fr  fr= 131 en=  22  → ACCORD
/legal                               lang=fr  texte détecté=fr  fr=  14 en=   0  → ACCORD
/legal/cgv                           lang=fr  texte détecté=fr  fr= 932 en=   0  → ACCORD
/methodology/authority-presence      lang=en  texte détecté=en  fr=   0 en= 216  → ACCORD
/404                                 lang=en  texte détecté=en  fr=   0 en=   7  → ACCORD

── cas d'accent décomposé, rejoué ──────────────────────────────────────────────
« Résultat garanti » === « Re+U+0301sultat garanti » ?  false   (16 vs 17 octets)
  garde fr  précomposé → ["guarantee"]
  garde fr  décomposé  → ["guarantee"]
  détecteur précomposé → fr  fr=11 en=0
  détecteur décomposé  → fr  fr=11 en=0
```

Les cinq pages s'accordent, et le cas d'accent est rejoué **sur les deux mécanismes** : la garde de
copie (la sienne) et le détecteur de langue (le mien, corrigé par le sien).

---

## 5. Portes

```
$ pnpm typecheck                                           exit 0
$ pnpm vitest run tests/copy-guards.test.ts                7 passed (7)
diff d'échecs vs 6c3add64 : 34 / 34, NOUVEAUX 0
```

Aucune dépendance ajoutée. Rien dans `legal/`, rien dans `textos-v0`, aucun contact avec l'autre
branche ni avec la lane Multilingue.

## 6. Ce qui reste ouvert

- **Les 13 pages en désaccord** : ma classification est celle de l'export, et elle est en vigueur
  sur cette branche. Si l'intention produit est que ces pages **deviennent** françaises, c'est une
  décision de traduction (lot L3 / L4 et une acceptation éditoriale), pas une correction
  d'attribut — et déclarer `fr` avant de traduire serait revenir au défaut que D1 a corrigé, dans
  l'autre sens et sur treize pages au lieu de trois.
- **`authors/marc-prempain`** : 51 caractères, la mesure ne tranche pas. Déclarée `en` par son
  groupe. À revoir si la page s'étoffe.
- **`lib/site/route-source.ts`** : à rouvrir si un groupe de routes non linguistique apparaît.
