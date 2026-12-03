# Lot A — Client opérateur des cinq lectures TextOS

Client **minimal, testé**, qui exécute cinq lectures **déjà exposées** de l'API TextOS
et rend un **reçu exploitable** au webmaster.

Rien dans le navigateur, le rendu, ni le build public. **Aucun appel privé depuis une
surface publique** : ces modules vivent sous `scripts/`, et un contrôle vérifie qu'
**aucun fichier de code du dépôt** ne mentionne `textos-api` en dehors de deux
emplacements autorisés — `scripts/textos-api/` et `tests/textos-api-*`.

Ce contrôle **borne** l'ensemble au lieu d'énumérer des répertoires. Sa version
précédente parcourait `app/`, `components/` et `lib/` : trois répertoires sur onze, donc
ni `content/`, ni `contracts/`, ni `public/`, ni `product-manifest/` — et son nom
annonçait « ni `content/` » alors que sa boucle ne l'incluait pas. **Un contrôle qui
énumère les cas connus protège du passé ; un contrôle qui borne un ensemble protège de
l'inconnu**, y compris d'un répertoire qui n'existe pas encore. Un second contrôle mesure
la couverture du parcours lui-même, pour qu'une réduction du parcours ne vide pas le
premier de son sens sans rougir.

## Le jeton

**Ce client n'écrit, ne lit ni ne journalise aucun en-tête `Authorization`.** Il n'envoie
que `content-type` et `accept`. **Cet invariant-là est vérifié** par un contrôle sur les
en-têtes réellement passés à `fetch`. Aucune valeur de jeton, aucun identifiant
d'authentification, aucun fichier d'authentification n'entre dans le dépôt ni dans le
reçu. Les reçus détaillés sont écrits sous `.artifacts/`, qui est ignoré par git.

**La portée de cette phrase est exactement celle-là, et pas plus large.** Elle parle des
*identifiants d'authentification*. Elle ne dit pas, et ne pourrait pas dire, qu'aucun
identifiant interne n'entre dans ce dépôt : ce dépôt est **public**, une documentation y
parle forcément d'une cible, et une version antérieure de ce fichier y a laissé un
identifiant d'environnement, un identifiant d'espace et un nom d'hôte de certification
pendant une journée — trente lignes sous un invariant énoncé trop largement. Les
paramètres sont depuis donnés en **exemple**, et le code ne code plus aucune cible en
dur : `--host` et `--workspace` sont obligatoires. Un contrôle de sortie cherche désormais
la **forme** de ces identifiants dans les fichiers suivis, pas leurs valeurs — un test qui
chercherait la valeur réelle la réintroduirait.

Retirer ces valeurs de HEAD ne les retire pas de l'historique public : cette décision-là,
et celle d'une éventuelle rotation, ne m'appartiennent pas.

### Ce que ce client ne peut pas attester — et ce que le mandat affirmait à tort

Qu'une identification soit **ajoutée en transit** ne lui est pas visible. Un secret réseau
enregistré sur l'environnement pour un hôte est injecté par le proxy, hors de la vue du
code : c'est une propriété de l'**environnement**, pas du client, et elle se vérifie
là-bas.

Le mandat d'origine de ce lot affirmait : « l'en-tête `Authorization` est injecté par le
proxy réseau de cet environnement, pour cet hôte ». **C'était une intention, pas un état
du système.** Mesuré le 2026-12-03 à 09:26 UTC sur l'environnement de cet exécutant :
**aucun secret réseau n'y existait pour aucun hôte TextOS.**

(L'inventaire des hôtes qui *portent* un secret réseau ne figure pas ici. Dans un dépôt
public, la liste des services auxquels un environnement est authentifié est de la
reconnaissance d'exploitation : elle n'apprend rien au lecteur sur le mécanisme, et
beaucoup à qui cherche une surface. Le fait utile est celui énoncé ci-dessus.)

Rien n'était donc injecté, et les `401 invalid_bearer_token` observés portaient une
requête **sans aucune identification** — ce qui est exactement ce que le diagnostic
permis dit (« authentification non reçue dans cet exécutant ») et pourquoi ce diagnostic
était le bon même quand sa justification était fausse.

La phrase a été citée comme un fait dans le reçu, cette documentation et la description
de la PR pendant une journée, alors que `get_environment` était à un appel de distance.
**Une prémisse de mandat n'est pas une mesure**, et celle-ci n'avait pas été vérifiée —
ni par la session qui l'a écrite, ni par celle qui l'a appliquée.

Une identification enregistrée dans **un** environnement ne prouve d'ailleurs aucun accès
depuis **un autre** : le reçu porte l'identité *déclarée* de l'environnement, jamais une
identification vérifiée.

## Cible

`--host` et `--workspace` sont **obligatoires** : ce dépôt est public, aucune cible n'y
est codée en dur, et les valeurs ci-dessous sont des **exemples de forme**, pas la cible.

| | |
|---|---|
| hôte | `<hôte de votre déploiement>` — par exemple `mon-app.vercel.app` |
| espace | `<identifiant de l'espace>` — un UUID |
| route | `POST https://<hôte>/api/v1/workspaces/<espace>/invoke` (`content-type: application/json`) |

Le mécanisme s'explique aussi bien, et mieux, sans valeurs réelles.

### Tous les alias d'un même déploiement ne se valent pas

Un déploiement Vercel peut être servi par plusieurs noms d'hôte, et **un alias protégé
par Vercel Authentication intercepte avant l'application**. Le symptôme est net, et se
lit sur une seule requête anonyme :

| ce que vous recevez | ce que ça veut dire |
|---|---|
| `302` vers `vercel.com/sso-api?url=…` | la **protection de plateforme** répond ; l'application n'est pas atteinte, et **aucun jeton applicatif n'y passera**, quelle que soit la clé |
| `401` + `www-authenticate: Bearer realm="…"` | l'**application** répond ; l'authentification applicative est atteinte, et c'est l'hôte qui est à un jeton près |
| `405` + `x-matched-path: /api/v1/workspaces/[workspaceId]/invoke` | le routage a apparié **exactement cette route** et le contrôle de méthode a tourné |

Visez l'hôte qui répond du second ou du troisième. Mesuré le 2026-12-03 à 11:52 UTC :
sur ce déploiement, deux alias servent le même code et **un seul** atteint le
gestionnaire. *Ce qui a la forme d'une réponse n'en est pas une* — une page de protection
est une réponse HTTP, pas une réponse de l'application.

Hôte **unique**, en un seul morceau. Un autre alias sert le même déploiement mais
**n'est pas le même nom d'hôte**, et le secret réseau est enregistré par hôte. Le client
utilise `redirect: "manual"` et **ne suit aucune redirection**.

## Le contrôle de sortie, et ce qu'il ne couvre pas

Un contrôle borne tous les fichiers suivis par git et cherche des **formes**, jamais des
valeurs : un test qui vérifierait l'absence d'un identifiant réel en le citant pour le
chercher le réintroduirait, et le contrôle serait lui-même la fuite.

**Formes couvertes** : identifiant d'environnement · identifiant de déploiement · hôte de
déploiement de certification · UUID d'espace (hors UUID manifestement synthétiques, dont
tous les chiffres hexadécimaux sont identiques) · jeton d'API préfixé de longueur réelle ·
valeur opaque derrière le mot `Bearer` · clé machine au format natif, dans sa forme
complète à trois parties.

**Deux limites, énoncées pour qu'on ne les découvre pas en les franchissant.**

La première : ce contrôle ne couvre **que** ces formes. Il ne certifie pas l'absence de
tout secret. Une version antérieure de cette documentation affirmait « aucune valeur de
jeton exposée, confirmé » alors que le contrôle ne cherchait **aucun** jeton — l'affirmation
dépassait la mesure, et elle penchait du côté rassurant. Les trois formes de jeton ont été
ajoutées depuis, et la mesure passe.

La seconde : **une donnée personnelle n'a pas de forme.** Un courriel, une adresse postale,
un nom ne seront jamais rattrapés par ce mécanisme, et c'est structurel, pas un oubli. Ces
surfaces se vérifient autrement.

**Pourquoi les motifs décrivent des valeurs et non des mots.** La documentation de ce dépôt
nomme `Bearer`, `Authorization` et le préfixe des clés machine, et doit continuer à le
faire. Un motif sur le seul préfixe se déclencherait sur chaque phrase qui l'explique ;
les longueurs minimales et la structure complète ne se satisfont pas par accident. Un
contrôle qui crie sur du bruit finit désarmé par celui qui le lit, donc **une garde trop
large est une garde morte** — et un exemple complet écrit en clair dans un test ferait
échouer le contrôle sur son propre test, raison pour laquelle il est assemblé à l'exécution.

## La destination d'un export de détail est contrainte, et la contrainte est mesurée

`--export-documents-detail` écrit un fichier qui, avec `--include-document-titles`, porte
`originalName` — des titres de documents. **Un titre n'a aucune forme reconnaissable :
aucun contrôle de sortie ne le rattrapera s'il est committé.** La destination est donc
jugée, et jugée **avant la première lecture** : un refus qui arrive après les appels
empêche l'écriture mais pas la lecture, et ce n'est pas une garde, c'est un regret.

| destination | verdict |
|---|---|
| hors de tout arbre git | acceptée — rien à publier par accident |
| dans un arbre git, ignorée **et** non suivie (`.artifacts/`) | acceptée |
| dans un arbre git, non ignorée | **refusée**, sortie 2, aucun fichier écrit |
| **déjà suivie** par git, même si `.gitignore` la liste | **refusée** — ignoré et non suivi sont deux choses, et c'est le suivi qui décide de ce qui part dans un commit |

La racine du dépôt est résolue **depuis le répertoire de la destination**, pas depuis
celui de lancement : sinon une destination située dans un **autre** dépôt tombe hors de
la racine courante et passe pour « hors de tout dépôt ». La garde protégerait alors son
propre dépôt en laissant exposer celui du voisin. Et c'est git qu'on interroge, jamais le
chemin qu'on devine : un répertoire nommé `.artifacts` n'est pas forcément ignoré.

## Usage

```bash
pnpm textos:read-five \
  --host "<hôte de votre déploiement>" \
  --workspace "<identifiant de l'espace>" \
  --executant "<étiquette de l'exécutant>"

# une seule lecture
pnpm textos:read-five --host "<hôte>" --workspace "<espace>" \
  --executant "<étiquette>" --capability textos.list_documents@1

# bornes
pnpm textos:read-five --host "<hôte>" --workspace "<espace>" \
  --executant "<étiquette>" --max-pages 10 --timeout-ms 15000
```

`--host`, `--workspace` et `--executant` sont **obligatoires**. Les deux premiers parce
qu'un dépôt public n'est pas un endroit pour une cible interne, et parce qu'une cible
explicite à chaque exécution vaut mieux qu'une cible implicite. Le troisième parce que le
reçu doit porter l'identité déclarée de l'exécutant. `--help` liste toutes les options.

La **référence runtime** (`--runtime-deployment`, `--runtime-sha`, `--runtime-ref`,
`--runtime-observed-at`) n'a pas non plus de valeur par défaut : un identifiant de
déploiement est interne, et une référence codée en dur vieillit sans que personne
n'intervienne. Non fournie, le reçu déclare sa fraîcheur **inconnue** — ce qui est exact.

Codes de sortie : `0` les cinq lectures reçues et non partielles · `1` reçu produit mais
réception incomplète · `2` erreur interne ou violation du garde-fou de rédaction (aucun
reçu écrit).

## Les cinq lectures, et leurs contrats réels

| `capabilityId` | payload initial | scope | forme de `result` |
|---|---|---|---|
| `textos.get_opportunities@1` | `{}` | `authority:read` | objet `{ scope, persistedBriefs, runOpportunities, originSubjects }` |
| `textos.list_competitor_candidates@1` | `{"limit":100}` | `authority:read` | `{ items, next: string\|null }` |
| `textos.list_accepted_briefs@1` | `{}` | **`content:write`** | `{ briefs }` |
| `textos.list_documents@1` | `{}` | **`content:write`** | **un tableau directement**, pas `{ documents }` |
| `textos.list_github_connections@1` | `{"limit":100}` | `authority:read` | `{ connections, nextCursor: string\|null, providerVerification: "not_checked" }` |

Deux lectures exigent `content:write` : le vocabulaire de scopes machine V1.1 n'a pas de
`content:read`. **Ce contrat n'autorise aucune écriture.** Les cinq `capabilityId` sont
figés en dur dans `capabilities.ts` ; le client n'en appelle aucun autre et refuse toute
autre valeur **avant** de toucher au réseau.

Aucun `Idempotency-Key`, aucun `trustGrantId`, aucun appel à `/decisions` : ces cinq
opérations sont `inline`.

## Pagination — et ce qu'une interruption ne devient jamais

- **Candidats concurrents** : `result.next` est reporté dans `payload.after`, **sans
  transformation**. Curseur de 64 caractères hexadécimaux, limite 1–100 (défaut 40). La
  liste ne contient que les candidats **ayant une ancre**, et chaque item porte l'ancre
  **la plus récente**, pas son histoire.
- **Connexions GitHub** : `result.nextCursor` est reporté dans `payload.after`. Limite
  1–100 (défaut 25), curseur opaque de 128 caractères au plus.
- Pour ces deux-là, le parcours se poursuit jusqu'au curseur `null`. Un curseur
  **répété**, une page invalide, une erreur intermédiaire ou la **borne de sécurité**
  atteinte termine la lecture comme **`partial`**, avec le nombre de pages
  **réellement reçues**. **Une interruption ne devient jamais une liste complète.** La
  pagination ne garantit pas une photographie transactionnelle si les données changent
  pendant le parcours — le reçu le dit.
- **Documents** : au maximum les **50 jobs d'import les plus récents, sans curseur**
  (`jobId`, `originalName`, `status`, `createdAt`, `failureCode`, et `provenance` pour
  les textes transmis par un assistant). Un résultat de 50 ne dit **rien** du nombre de
  documents plus anciens : la complétude est `recent_window` et le reçu n'annonce
  **jamais** un inventaire historique exhaustif. Un document listé en échec ne contient
  pas forcément de texte exploitable.
- **Briefs acceptés** : `result.briefs`, sans pagination. Les identifiants liés aux
  mesures peuvent être nuls selon l'origine. La présence d'un brouillon n'établit **ni sa
  qualité ni sa publication**.
- **Opportunités** : `originSubjects` est renseigné **avant** les branches liées à la
  disponibilité des mesures, donc `runOpportunities.status = "no_panel_selected"` ne
  signifie **pas** « aucune source ».

  **Trois sections sont décomptées séparément** — sujets d'origine, briefs conservés,
  écarts mesurés du run — parce que « 3 sujets, 0 brief, 2 écarts » et « 0 sujet,
  3 briefs, 0 écart » ne décrivent pas le même espace et ne doivent pas rendre le même
  nombre.

  Et **« vide » n'est écrit que si les trois sections sont DÉCOMPTÉES et à zéro.**

  ```
    items comptés   5  (sections décomptées seulement — voir ci-dessous)
      sujets d'origine          ABSENTE, ANORMAL — toujours renseigné sur cette surface
      briefs conservés          3
      écarts mesurés du run     2
    ⚠ ce reçu ne dit PAS que cet espace est vide : au moins une section n'est
      pas décomptée. Une section non mesurée n'est pas une section vide, et une
      absence anormale est un défaut à signaler, pas un zéro.
  ```

  C'était un défaut mesuré : le compteur ne regardait que `originSubjects` et rendait
  `0` quand il manquait, donc `businessEmpty`, donc « réussite métier vide » — dans un
  reçu qui affichait par ailleurs « 3 briefs ». L'en-tête du descripteur promettait
  pourtant de **signaler sans effacer** ; c'est le compteur qui effaçait. **Le premier
  `200` depuis l'exécutant webmaster est le jalon du lancement : s'il annonçait « vide »
  un espace portant des briefs et des écarts, la preuve dirait le contraire de ce
  qu'elle établit.**

### Trois états par section, parce que « absent » n'est pas un seul état

| état | sens |
|---|---|
| `counted` | décompte réel, **zéro compris** — un zéro connu est un zéro |
| `not_measured` | le contrat **détermine** son absence, et la raison est connue |
| `absent_unexpected` | absente là où la surface la garantit — **défaut à signaler** |

`runOpportunities` est une **union fermée de cinq états**, et `gaps` n'existe que dans
`ready`. Son absence dans les quatre autres n'est donc **pas inconnue** : elle est
déterminée, avec sa raison — « pas mesuré : aucun panel sélectionné » se lit tout seul
et dit quoi faire, là où « clé non trouvée » laisserait croire à un défaut du client. Et
dans `ready`, `gaps` est toujours présent, donc `gaps: []` y est un **zéro connu** et
« vide » reste possible.

C'est pourquoi le drapeau s'appelle `emptinessNotEstablished` et non « unknown » : il
nomme ce qu'on **ne peut pas conclure**, pas une ignorance.

**La clé des écarts est `gaps`, et rien d'autre.** `items` existe dans le produit, mais
c'est le nom de la **projection MCP** de la même chose ; cette capacité est appelée par
`/invoke`, qui rend le view-model brut. Accepter `items` reviendrait à accepter un jour,
sans s'en apercevoir, une réponse qui ne vient pas de cette surface — exactement ce que
la garde de forme existe pour refuser. Un contrôle le vérifie.

**`originSubjects` est toujours renseigné sur cette surface** : l'affectation dans le
lecteur est inconditionnelle, et l'optionnel du type couvre les fixtures et les
sous-vues, pas `/invoke`. Son absence n'est donc pas une variante à tolérer — c'est un
défaut à signaler, ou une réponse venant d'ailleurs. La garde reste, son étiquette
change.

**Et la garde de forme doit rester structurelle et bruyante** : le descripteur déclare un
`outputContract`, mais rien ne le valide à l'exécution et la route rend le view-model
brut. La forme attendue peut donc changer sans que le contrat soit versionné.

### Le relevé de forme du premier `200` — il décrit, il n'arbitre pas

Le contrat de référence auquel ce client se compare a été **lu sur le code du produit**,
pas observé sur une réponse : plus solide qu'une supposition, **moins solide qu'une
observation**. L'alignement n'est donc pas confirmé tant qu'une réponse réelle n'est pas
arrivée — et six tests de ce dépôt ont déjà validé ce client contre un contrat inventé,
ce qui est la raison de ne pas se fier à un banc vert.

Chaque lecture porte donc un `shapeReport`, rendu dans le reçu :

```
  forme attendue  objet { scope, persistedBriefs, runOpportunities, originSubjects }
  forme OBSERVÉE  ÉCART par rapport au contrat de référence
    clés attendues absentes : originSubjects, productChangeOutcome, valueLoop
    clés non décrites        : autreChoseEntierement
    · clé(s) attendue(s) absente(s) : … — soit le produit rend autre chose que ce que
      la lecture de code décrivait, soit cette réponse ne vient pas de cette capacité ;
      non tranché ici
```

- `non_observe` **tant qu'aucun `200` n'est arrivé** — jamais « conforme » par défaut.
- Un écart nomme **les trois causes possibles** sans en trancher aucune : le produit rend
  autre chose, la réponse vient d'une autre surface, ou la lecture de code était
  incomplète. Un contrôle vérifie que le relevé ne porte aucun verdict du type « défaut
  du produit ».
- Il ne porte que des **noms de clés** et des étiquettes du vocabulaire connu, jamais une
  valeur de réponse — y compris pour un sixième statut de run, décrit comme possible et
  non recopié.

C'est aussi la raison pour laquelle l'état `absent_unexpected` est formulé comme une
**description** : il constate un écart avec un contrat lu sur du code, et ne dit pas qui
a tort.

## Réception et diagnostics

**Réussite conforme** : HTTP `200` + JSON + `kind: "result"` + le `capabilityId` demandé
+ un `result` de la forme attendue + un `traceId` non vide.

Un `result` bien formé mais **vide est une réussite métier vide**, jamais une panne
(`businessEmpty: true`). HTTP 200 avec du HTML, une autre capacité ou une forme
inattendue **n'est pas reçu**. HTTP 202 avec `kind: "job"` ne correspond pas au contrat
inline.

Les erreurs de `/invoke` sont des **problèmes JSON** avec `code`, `status` et `traceId`
**au niveau supérieur** — le client les lit là, et ne retombe sur `error.code` qu'en
dernier ressort : un lecteur qui n'inspecterait que `error.code` perdrait le diagnostic.

| observation | diagnostic permis | à ne jamais écrire |
|---|---|---|
| 401 `invalid_bearer_token` | authentification non reçue dans cet exécutant | « API indisponible », « accès métier validé » |
| 403 | refus applicatif — lire le code précis (`capability_not_enabled`, `operation_disabled`, refus de contrat) | « scope absent » sur le seul statut |
| 404 `not_found` | **ne distingue pas** à lui seul **quatre** cas : capacité non exposée, **version non exposée** d'une capacité qui existe, espace non autorisé masqué, ressource absente — conserver `traceId`, capacité, hôte, espace, puis vérifier le cas exact | « capacité non exposée » comme conclusion |
| 503 `api_temporarily_disabled` | interrupteur runtime/capacité à faire vérifier | « jeton faux » |
| 503 `api_control_plane_not_ready` | control plane à vérifier | liste vide |
| redirection, HTML, non-JSON | transport ou contrat inattendu | réponse métier |
| erreur réseau, délai dépassé | appel non reçu, détail technique borné | « absence de sources » |

### Exposition : une inférence à sens unique

La route vérifie l'**exposition avant l'authentification**. Vérifié sur l'hôte de la
recette le 2026-12-03 à 05:48 UTC, et corroboré par un témoin de F1 :

```
textos.get_opportunities@1     → 401 invalid_bearer_token
textos.does_not_exist@1        → 404 not_found
textos.get_opportunities@99    → 404 not_found
```

Donc un **401 atteste que la capacité est exposée**. L'inverse est **faux** : un 404
recouvre **quatre** cas indiscernables sur ce seul statut —

1. capacité absente ;
2. **version absente d'une capacité qui existe** (`@99` rend 404 alors que `@1` rend 401) ;
3. espace non autorisé masqué ;
4. ressource absente.

Les deux faces sont attachées aux diagnostics correspondants (`DIAGNOSTIC_NOTES`) et
vérifiées par les contrôles, y compris le fait qu'aucune note d'exposition ne s'attache à
un diagnostic qui ne la porte pas — un 403 qui hériterait de cette note produirait
exactement la conclusion fausse que le contrat interdit.

Ce tableau est **dans le code** (`PERMITTED_DIAGNOSIS` et `NEVER_WRITE` de `client.ts`),
reporté dans chaque reçu, et vérifié par les contrôles.

## Le reçu

**Contient** : date UTC de l'appel, hôte, espace, **identité déclarée de l'environnement
et de l'exécutant avec sa provenance** (une étiquette fournie n'est jamais présentée
comme une identification vérifiée automatiquement : `automaticallyVerified: false`),
référence runtime de F1 et sa provenance (`observedByThisClient: false`), version du
client, capacité, statut HTTP, code de problème, `traceId`, nombre de pages et d'items,
état de complétude, limites, refus attribués.

**Ne contient pas**, par défaut : corps métier privés, extraits de concurrents, noms de
dépôts, titres de documents, en-têtes, messages d'erreur arbitraires, valeurs de curseur,
ni aucune valeur de jeton.

Ce n'est pas qu'une intention : `auditReceiptRedaction()` applique une **allowlist de
clés** et des motifs interdits au reçu sérialisé, et **le CLI refuse d'écrire** un reçu
qui porte une violation (sortie `2`).

### Une allowlist de clés ne suffit pas : la règle de non-recopie

`notes` est une clé **autorisée**, donc une valeur de réponse recopiée dans une note
entrerait dans le reçu **sans faire rougir le garde-fou**. Trois fuites exactement de
cette forme ont été trouvées — et par un test, pas par une relecture :

| fuite | correction |
|---|---|
| `runOpportunities.status` recopié verbatim | seules les étiquettes du vocabulaire connu sont reportées ; toute autre est signalée **sans** être recopiée |
| `providerVerification` recopié quand inattendu | signalé sans être recopié |
| `title` du problème conservé en mémoire | `title` et `detail` ne sont plus conservés **du tout** — on ne retient pas ce qu'on s'est engagé à ne pas rapporter |

La règle qui en sort : **une valeur de réponse n'est jamais recopiée dans une note.** Une
note décrit une forme, un compte ou une étiquette connue — jamais un contenu reçu. Et
puisque nous n'avons observé aucune réponse 200, les vocabulaires connus sont forcément
incomplets : le défaut est donc de **ne pas recopier**.

Un contrôle à **sentinelles** verrouille cela : chaque champ de chaque réponse
synthétique porte une chaîne distinctive, et aucune ne doit ressortir — ni dans les
notes, ni dans le reçu, ni dans un refus. C'est ce contrôle qui a trouvé les trois
fuites ci-dessus, après qu'une relecture ligne à ligne les avait déclarées absentes.

Deux fichiers sont produits, sous `.artifacts/textos-api/` (ignoré par git) : le reçu
texte pour lecture humaine, et le reçu JSON pour reprise automatique.

## Export de détail des documents — deux niveaux, pas un

Le lot B a besoin du détail des jobs d'import pour qualifier un import en échec. Or
`originalName` est un **titre de document**, donc un contenu métier privé que le reçu
exclut. La réponse n'est pas de choisir entre les deux, c'est de **qualifier par
élimination** : en qualifiant *tous* les jobs de la fenêtre, un job unique en échec
s'identifie sans aucun titre.

```bash
# Niveau 1 — champs structurels, transmissible
pnpm textos:read-five --executant "<étiquette>" \
  --export-documents-detail .artifacts/textos-api/documents-detail.json
```

- Le drapeau est **obligatoire** : sans lui, rien n'est collecté — pas même en mémoire.
- La projection est une **allowlist** de quatre champs structurels : `jobId`, `status`,
  `createdAt`, `failureCode`. **Aucun titre, aucun contenu rédactionnel.** Tout autre
  champ est écarté, `provenance` et tout texte extrait compris.
- Ce niveau est **transmissible par construction** : il ne peut pas porter de titre,
  donc il ne peut pas en faire fuiter un par inadvertance.

```bash
# Niveau 2 — titres inclus, fichier LOCAL seulement
pnpm textos:read-five --executant "<étiquette>" \
  --export-documents-detail .artifacts/textos-api/documents-detail.json \
  --include-document-titles
```

- Second accord **explicite et distinct** du premier. Le drapeau des titres **seul** ne
  collecte rien : il ne contourne pas le premier.
- `originalName` est alors ajouté, et **rien d'autre**. Le fichier devient un **contenu
  métier privé** : fichier local, à ne pas transmettre, à ne pas coller dans une
  conversation.
- L'export porte `containsDocumentTitles` et un avertissement en tête qui change selon
  le niveau, pour qu'on sache ce qu'on a en main sans l'ouvrir.

Dans les deux cas, le fichier est **distinct du reçu**, **n'atteste rien**, et va sous
`.artifacts/` (ignoré par git).

Le reçu, lui, reste propre : un contrôle vérifie qu'aucun champ de document n'y entre
même quand l'export est produit, et que le garde-fou refuserait le reçu si quelqu'un
tentait de l'y greffer.

## Qualification des jobs — une SIXIÈME capacité, hors des cinq

Le mandat initial disait : *« Fixe les cinq `capabilityId` en dur dans l'outil ; il n'en
appelle pas d'autres. »* Ce périmètre a été **élargi après coup**, sur correction de F1
relayant une remarque de Marc. C'est signalé ici plutôt que fondu dans le décor.

**Pourquoi.** Les quatre champs structurels d'un job ne suffisent pas à dire qu'une
lecture a réussi. Un PDF image-seule rend `status: succeeded`, `failureCode: null` et
**zéro bloc** : avec les seuls champs du job, ce cas se lit comme une réussite alors que
le texte n'est pas exploitable, et il n'est refusé qu'en aval.

```bash
pnpm textos:read-five --executant "<étiquette>" \
  --qualify-documents \
  --export-documents-detail .artifacts/textos-api/documents-detail.json
```

`textos.read_document@1`, scope `content:write`, `inline`, **un appel par job abouti**
(les jobs en échec ne sont pas relus — leur classe est déjà déterminée).

`--qualify-job <id[,id]>` cible la qualification sur ces `jobId` seulement. Sans cible,
un appel part pour **chaque** job abouti de la fenêtre — jusqu'à 50 — alors qu'un seul
document est souvent cherché. Les jobs hors cible restent **listés** et classés
`needs_representation` : leur représentation n'a pas été demandée, ce n'est pas un
constat sur leur état. Le ciblage s'ajoute à la qualification par élimination, il ne la
remplace pas.

`--qualify-documents` **implique** la collecte du détail des documents, puisque la
qualification travaille sur les champs structurels des jobs. Cela ne change ni la charge
envoyée aux cinq lectures, ni le reçu — `buildReceipt` ne lit ni `documentsDetail` ni
`documentSignals`. L'exécution n'est donc pas tout à fait insensible à la qualification,
mais le reçu l'est, et l'écart n'atteint aucune sortie.

**Exposition vérifiée, forme non vérifiée.** Le 2026-12-03 à 06:03 UTC, sur l'hôte de la
recette, au moyen du discriminant 401/404 :

```
textos.read_document@1      → 401 invalid_bearer_token   (donc exposée)
textos.read_document@2      → 404 not_found
textos.read_documents@1     → 404 not_found
textos.get_document@1       → 404 not_found
```

La capacité existe donc bien sous ce nom exact. En revanche **la forme de son `result`
n'est pas vérifiée** : elle est décrite par F1, et aucune réponse 200 n'a pu être
observée faute de jeton. La validation est donc **tolérante** — elle signale ce qui
manque au lieu de rejeter une forme réelle encore inconnue.

### La règle : `UNSAFE` ⟺ zéro bloc, dans les deux sens

Reprise du produit (`local-adapter.ts`, `reading-failure.ts`) comme **règle**, pas comme
code : les entrées diffèrent — ce client lit une réponse d'API, le produit lit une base.

| classe | quand |
|---|---|
| `failed` | le job se déclare en échec (sans promesse qu'un texte exploitable existe) |
| `needs_representation` | lecture pas encore obtenue, ou signaux absents de la réponse |
| `read_refused` | lecture **émise et refusée** (401, 403, 404, forme inattendue, réseau) |
| `quality_contradicts_block_count` | `(quality === "UNSAFE") !== (blockCount === 0)` — contradiction |
| `quality_not_recognised` | `quality` hors du vocabulaire connu : règle inapplicable |
| `extraction_failed` | `UNSAFE` **et** zéro bloc — cohérent, texte perdu à l'extraction |
| `succeeded_readable` | qualité connue non `UNSAFE`, au moins un bloc |
| `not_applicable` | ni abouti ni en échec |

**Un `UNSAFE` avec des blocs n'est JAMAIS annoncé comme document exploitable.** C'était
le défaut corrigé : `quality` était collecté, vérifié pour sa présence, publié — et
jamais utilisé pour le verdict, qui ne regardait que `blockCount`. Mesuré avant/après sur
les trois entrées de la table de divergence :

```
entrée                           avant                    après
représentation non obtenue       inconsistent             needs_representation
UNSAFE · 1 bloc                  succeeded_readable  ⚠    quality_contradicts_block_count
GOOD · 0 bloc                    succeeded_not_readable   quality_contradicts_block_count
```

### Pourquoi le nom ne parle pas d'`UNSAFE`

L'invariant du parseur est une **équivalence**, donc le motif se déclenche aussi quand
**aucune valeur n'est `UNSAFE`** — `GOOD` avec zéro bloc, par exemple. Un nom en
`unsafe_*` dirait le contraire du code. Le tronc a renommé pour cette raison précise :
un autre classifieur pouvait s'aligner sur le **nom** plutôt que sur le comportement.

Et `GOOD · 0 bloc` n'est pas « lu mais vide » : **le parseur ne produit jamais cette
sortie.** L'annoncer comme un document illisible nommerait un état qui n'existe pas.
C'est une raison de classer en contradiction qui ne dépend pas de l'accord entre
classifieurs.

### `warnings: []` ouvre le chemin de décision sans rien y apporter

Une liste vide donne `warningCount = 0`, donc « présent », donc le contrôle de
complétude passe et le verdict file vers la suite. Les quatre contrôles du tronc
portent donc `warnings: []` **explicitement**, et passent par le vrai chemin de
réponse plutôt que par des signaux construits à la main :

| entrée (réponse complète) | classe |
|---|---|
| `succeeded`, sans qualité ni blocs | `needs_representation` |
| `UNSAFE` · 1 bloc · `warnings: []` | `quality_contradicts_block_count` |
| `GOOD` · 0 bloc · `warnings: []` | `quality_contradicts_block_count` |
| `DEGRADED` · 3 blocs · `warnings: []` | `succeeded_readable` |

Le quatrième dit qu'ici la liste vide ne signifie **rien** : il rougirait si quelqu'un
se mettait à la traiter comme un signal défavorable.

### Trois états à ne pas confondre

Le reçu doit distinguer **une représentation à lire**, **un refus d'accès** et **des
données contradictoires**. L'ancienne version les écrasait tous les trois dans
`inconsistent`, ce qui rendait « contradictoire » chaque document simplement pas encore
lu — faux, et alarmant pour rien.

`null` et `0` ne sont jamais confondus : « aucun bloc » et « nombre de blocs inconnu »
sont deux états différents, et les confondre ferait passer un document non exploitable
pour une réussite.

### Divergences résiduelles assumées avec le produit

54 combinaisons de `(quality, warnings, blockCount)` comparées à la règle du produit ;
**18 divergent, toutes dans deux familles délibérées, aucune accidentelle** (vérifié par un contrôle, qui échouerait si une troisième famille apparaissait) :

1. **`warnings` absent** (10 cas) — ce client rend `needs_representation` ; la règle du
   produit ne lit pas `warnings` et conclut quand même. Cause : les trois signaux
   `quality`, `warnings` et nombre de blocs ont été demandés ensemble comme la
   représentation complète. Ce client est donc **plus conservateur** : il ne conclut
   jamais « exploitable » là où le produit le ferait.
2. **`quality` hors du vocabulaire connu** (8 cas) — ce client rend
   `quality_not_recognised` ; la règle du produit applique `quality !== "UNSAFE"` et
   conclut « exploitable ». Le vocabulaire reste incomplet (aucune réponse 200 observée
   depuis ce client), et traiter une valeur inconnue comme « non UNSAFE » supposerait le
   cas favorable.

   **Cette famille ne contient plus aucune sortie réelle du parseur.** `DEGRADED` y
   tombait avant d'être ajouté au vocabulaire — sur une mesure, pas une supposition : le
   banc du lot B relève `text.pdf → partial · DEGRADED · 3 blocs` avec un job
   `succeeded`. L'exclure faisait classer `quality_not_recognised` une sortie normale.

Dans les deux familles, **ce client est le plus conservateur**, et ce n'est pas une
affirmation : un contrôle mesure sur la grille entière qu'**aucune combinaison ne fait
dire « exploitable » à ce client là où la règle du produit ne le dirait pas**. Un second
contrôle vérifie que la réciproque se produit bien — le produit est parfois plus
permissif — pour que l'alignement de ces familles reste une **décision** et non une
amélioration silencieuse.

**Pourquoi les règles diffèrent légitimement** : le produit valide la qualité à sa
**frontière d'ingestion**, sur une donnée qu'il écrit lui-même (`contracts/model.ts`
restreint `status`, `local-adapter.ts` refuse ce qui sort du vocabulaire). Ce client lit
une **réponse d'API dont il n'a jamais observé la forme**, et `extractDocumentSignals`
passe la valeur telle quelle. Deux sources, deux règles, aucune contradiction.

Le reçu porte cette asymétrie en une phrase, sans porter aucune donnée de qualification :
celle-ci vit dans un artefact distinct.

### Ce que la qualification n'établit pas

**Le jeton débloque la collecte, il ne garantit pas le diagnostic.** Les cinq lectures
peuvent réussir sans que le document visé soit qualifié — parce qu'il est hors de la
fenêtre des 50 jobs les plus récents, parce que son nom réel diffère, ou parce que son
état tombe dans `inconsistent`. « Cinq lectures reçues » et « cause établie » sont deux
résultats distincts. Aucun titre ni contenu n'entre dans cette qualification.

## Référence runtime — elle vieillit, et le reçu le montre

Le reçu reporte la référence fournie par F1 — déploiement, SHA, branche suivie — **avec
sa provenance et l'heure de son relevé**. C'est une **référence attendue, pas un SHA
observé par ce script** (`observedByThisClient: false`). Le reçu affiche en plus
`runtimeReferenceAgeMinutes` : l'écart entre le relevé et l'appel, pour qu'une référence
vieille de trois heures se lise comme telle.

Ce n'est pas théorique. Le 2026-12-03, une fusion dans le tronc a redéployé à 05:32:44Z
et déplacé l'alias : le tuple valable la veille à 20:00Z était faux le matin même.
**L'hôte n'a pas changé** — seul le SHA servi. D'où la règle que ce reçu applique :

> il atteste la référence qu'on lui a donnée, et **pas** le SHA servi au moment de
> l'appel.

Ce client ne mesure aucun SHA de déploiement. Attendez-vous à ce que l'alias bouge à
chaque fusion dans le tronc, et passez `--runtime-deployment`, `--runtime-sha`,
`--runtime-ref` et `--runtime-observed-at` pour une référence fraîche.

### Fraîcheur inconnue, déclarée bruyamment

Afficher l'âge le rend **lisible** ; un lecteur pressé peut encore passer à côté d'un
« 612 min » dans une colonne. Au-delà de **60 minutes**, le reçu déclare donc en toutes
lettres, et dans la synthèse :

```
  ███ FRAÎCHEUR DE CETTE RÉFÉRENCE : INCONNUE ███
  Elle précède cet appel de 612 min, au-delà de la fenêtre de 60 min.
  Cela ne dit PAS qu'elle est périmée : rien ne permet de l'affirmer non plus.
  Ne la citez ni comme décrivant le déploiement servi, ni comme ne le décrivant
  plus. […]
```

La fenêtre sort d'un fait, pas d'une intuition : pendant une intégration active, les
fusions dans le tronc tombent à moins d'une heure d'intervalle — c'est arrivé deux fois
le 2026-12-03 avant 06:10. Et comme la valeur par défaut est **codée en dur**, elle
vieillit sans que personne n'intervienne.

**Le libellé compte.** Au-delà d'une heure, la référence peut parfaitement décrire encore
le déploiement servi, si rien n'a été fusionné. Dire « périmée » affirmerait un résultat
**défavorable** à partir d'une absence de mesure — la faute symétrique de celle que ce
client refuse partout ailleurs. Ce qu'on sait est strictement qu'on ne sait pas, et c'est
cela qui est écrit.

**Un âge inconnu rend la fraîcheur inconnue**, sans la supposer ni la nier.

### La règle qui traverse tout ce client

> Une absence de mesure n'est ni un résultat favorable, ni un résultat défavorable —
> c'est une absence, et elle se déclare comme telle.

Elle s'applique au moins quatre fois ici, et c'est le même geste chaque fois :

| application | ce qui est refusé |
|---|---|
| `null` n'est pas `0` | « nombre de blocs inconnu » lu comme « aucun bloc » |
| fraîcheur inconnue | « pas d'heure de relevé » lu comme « référence fraîche » — ou comme « périmée » |
| un job vert n'est pas une lecture réussie | `succeeded` + zéro bloc lu comme exploitable |
| un 404 ne prouve pas la non-exposition | il recouvre aussi version absente, espace masqué, ressource absente |

Elle est consignée dans les réserves permanentes du reçu.

## Contrôles

```bash
npx vitest run tests/textos-api-reception.test.ts tests/textos-api-qualification.test.ts
```

139 contrôles : vrais tableaux vides, formes invalides, mauvais `capabilityId`, HTML en
200, 202 `kind: job`, `traceId` absent, refus JSON au niveau supérieur (401/403/404/503,
et la primauté du code de niveau supérieur sur `error.code`), redirection non suivie,
plusieurs pages, curseur répété / absent / invalide / trop long, borne de pages atteinte,
fenêtre des 50 documents, enveloppe `{ documents }` refusée, `originSubjects` absent
signalé, `providerVerification` inattendu signalé, garde-fou de rédaction, cloisonnement
des surfaces publiques, direction de l'inférence d'exposition, âge de la référence
runtime, isolation de l'export de détail des documents et séparation de ses deux niveaux,
qualification par élimination, classement des jobs (dont le cas central d'un job vert
à zéro bloc), `null` jamais confondu avec `0`, un appel de qualification par job abouti
seulement, fraîcheur inconnue de la référence runtime et sa fenêtre au bord exact.

**Limites de ces contrôles** : toutes leurs données sont **synthétiques** et le `fetch`
est injecté. Ils testent le **client** — le découpage des réponses, la pagination, la
classification, la rédaction du reçu. Ils ne testent **ni** le réseau réel, **ni** le
proxy, **ni** la présence d'une identification en transit, **ni** les formes réellement renvoyées par le
déploiement, **ni** l'autorisation de l'espace. **Des données synthétiques testent le
client ; elles ne sont jamais présentées comme des résultats dogfood.**

La **réception P01** n'est établie que par un premier vrai `200 kind: result` obtenu
depuis l'exécutant du webmaster identifié, avec le jeton machine raccordé.

## Fichiers

| fichier | rôle |
|---|---|
| `capabilities.ts` | les cinq capacités figées, plus la capacité de qualification : payload, scope, forme attendue, validation de curseur, limites |
| `qualification.ts` | classement des jobs d'import, et la règle `inconsistent` par conception |
| `client.ts` | transport (`redirect: manual`), classification de réception, tableau des diagnostics permis, pagination bornée |
| `receipt.ts` | assemblage du reçu, garde-fou de rédaction, rendu texte |
| `read-five.ts` | CLI opérateur |
