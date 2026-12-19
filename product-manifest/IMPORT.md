# Provenance d'import du manifeste de vérité produit

> The checksum detects byte-level divergence between the pinned manifest and its pinned checksum.
> The source workflow run and artifact are recorded separately as import provenance.

Ce fichier **est** cette trace séparée. C'est un enregistrement de revue, pas une preuve
cryptographique : le manifeste, son `.sha256` et ce document sont commités ensemble et peuvent donc
être modifiés ensemble. Ce qu'il apporte est la **traçabilité** — savoir quel run a produit la copie
épinglée, et pouvoir la retélécharger pour la comparer à la main.

## Import courant

| | |
|---|---|
| Dépôt source | `gangster-nerd/textos-v0` |
| Génération locale | `pnpm manifest:build` sur `87510cea86cc0a747c9c58669066003abe5d4654`, 19/12/2026 par F1 |
| Artefact | `textos-v0-capability-manifest-87510cea86cc0a747c9c58669066003abe5d4654` |
| `snapshotCommit` | `87510cea86cc0a747c9c58669066003abe5d4654` |
| SHA-256 | `4cb9f14655f0a815adf78e2f7dc4997be5d66ede1a8741c620bf24e5d1726765` |
| Importé le | 2026-12-19 |
| Entités | 40 |

## Procédure de réimport

```
gh run download <runId> -R gangster-nerd/textos-v0 \
  -n textos-v0-capability-manifest-<sha>
```

Copier **les deux fichiers ensemble** vers `product-manifest/` :
`capability-manifest.json` → `textos-v0.capability-manifest.json`, et son `.sha256`. Les importer
séparément produirait un couple incohérent que le chargement refuse.

Puis mettre ce document à jour dans la même PR, et exécuter `pnpm verify:product-manifest`.

## Import sans GitHub Actions (décision de Marc du 30/10/2026)

GitHub Actions n'est plus payé : le run `push` sur `main` ne produit plus d'artefact. Le manifeste
se génère alors en local, depuis le SHA exact de `main`, puisqu'il est reproductible à l'octet :

```
cd textos-v0
```
```
git fetch origin main
```
```
git checkout --detach origin/main
```
```
pnpm install --frozen-lockfile
```
```
pnpm manifest:build
```

Copier ensemble `.artifacts/capability-manifest.json` et son `.sha256` vers `product-manifest/`, comme
ci-dessus. Dans le tableau « Import courant », remplacer « Run » et « Artefact » par « Génération
locale : `pnpm manifest:build` sur `<sha>` », puis lancer `pnpm verify:product-manifest`.

Le `snapshotCommit` doit être un commit de `main`. Un manifeste généré sur une branche ou une PR n'est
pas importable, pour la même raison qu'un artefact `validation-*`.

## Règles

- **Seul** un manifeste dont le `snapshotCommit` est un commit de `main` est importable (artefact du run `push`, ou génération locale ci-dessus). Un artefact de pull request
  (`validation-*`) porte un `snapshotCommit` de fusion synthétique — un commit éphémère qu'aucun
  consommateur ne peut retrouver.
- Le manifeste peut être régénéré à l'identique depuis son `snapshotCommit` : `pnpm manifest:build`
  dans `textos-v0` à ce commit produit le même octet. C'est la vérification indépendante disponible
  aujourd'hui, et elle ne dépend d'aucune confiance envers ce dépôt.

## Renforcement possible, non revendiqué

Faire télécharger l'artefact par la CI du site et vérifier son digest GitHub ou une attestation
donnerait une preuve d'origine que ce dispositif n'a pas. Ce n'était pas dans le périmètre de
C0A-SITE et ne doit pas être présenté comme acquis.
