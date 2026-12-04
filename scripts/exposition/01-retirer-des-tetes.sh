#!/usr/bin/env bash
# Retire `textos/runs/**` de la TÊTE des branches qui en portent, en gardant `projection.json`.
#
# Ce script N'EFFACE RIEN de l'historique : il ajoute un commit de retrait. Les fichiers restent
# lisibles dans les commits antérieurs. Pour les retirer réellement, voir 02-reecrire-historique.sh.
#
#   ./01-retirer-des-tetes.sh              décrit ce qui serait fait, ne touche à rien
#   ./01-retirer-des-tetes.sh --appliquer  crée les commits EN LOCAL, ne pousse pas
#   ./01-retirer-des-tetes.sh --pousser    crée les commits ET les pousse
#
# La poussée est séparée exprès : elle est visible publiquement, donc elle est une décision.
set -euo pipefail

BRANCHES=(
  "claude/charming-goodall-rqm9nu"
  "claude/compassionate-johnson-3kwq7g"
  "ctc/p06-paquet-preuves-reading-cited-sources-20261203"
)

MODE="${1:-decrire}"
case "$MODE" in
  decrire|--appliquer|--pousser) ;;
  *) echo "usage: $0 [--appliquer|--pousser]" >&2; exit 2 ;;
esac

git fetch --quiet origin

for b in "${BRANCHES[@]}"; do
  if ! git rev-parse --verify --quiet "origin/$b" >/dev/null; then
    echo "  $b : ABSENTE du distant — ignorée"
    continue
  fi
  # Ce que porte la tête, hors la projection qui doit rester.
  mapfile -t fichiers < <(git ls-tree -r --name-only "origin/$b" \
    | grep '^textos/runs/' | grep -v '/projection\.json$' || true)
  n=${#fichiers[@]}
  if [ "$n" -eq 0 ]; then echo "  $b : rien à retirer"; continue; fi

  echo "  $b : $n fichier(s) à retirer"
  [ "$MODE" = "decrire" ] && continue

  git checkout --quiet -B "retrait/$b" "origin/$b"
  # `git rm` SANS `--cached`, et c'est une correction d'un essai raté : avec `--cached`, les
  # fichiers restaient sur le disque en non-suivis, et le `checkout` de la branche SUIVANTE
  # refusait de les écraser. Le script s'arrêtait à la deuxième branche. Ici on travaille dans un
  # clone dédié, donc retirer du disque est sans conséquence ; qui veut garder le paquet en
  # garde une copie hors du dépôt.
  printf '%s\0' "${fichiers[@]}" | xargs -0 git rm --quiet --
  git commit --quiet -m "Retire les paquets recus de la tete de cette branche

Le depot est PUBLIC. Ces fichiers portent des empreintes de commit et le nom du
depot prive. Ils sont retires du suivi ; projection.json est conserve.

Ce commit ne supprime rien de l'historique : il arrete la distribution a partir
d'ici. Le retrait reel demande une reecriture, qui est une decision distincte."
  echo "    commit $(git rev-parse --short HEAD) sur retrait/$b"

  if [ "$MODE" = "--pousser" ]; then
    git push --quiet origin "retrait/$b:$b"
    echo "    poussé vers origin/$b"
  fi
done

echo
echo "Rappel : un retrait de tête ne retire pas les fichiers de l'historique public."
