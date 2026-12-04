#!/usr/bin/env bash
# Retire `textos/runs/**` de TOUT l'historique, en gardant `projection.json`.
#
# IRRÉVERSIBLE une fois poussé. Change l'identifiant de chaque commit réécrit, casse tout clone
# existant de ces branches, et ne rappelle pas ce que des tiers ont déjà copié. Ce script ne
# pousse jamais : il prépare un miroir réécrit et s'arrête en affichant la commande de poussée.
#
#   ./02-reecrire-historique.sh [dossier-de-travail]
#
# Prérequis : git-filter-repo (`pip install git-filter-repo`).
set -euo pipefail

TRAVAIL="${1:-$(mktemp -d)}"
DEPOT="https://github.com/gangster-nerd/textos-site.git"
MIROIR="$TRAVAIL/textos-site.git"

command -v git-filter-repo >/dev/null || { echo "git-filter-repo absent : pip install git-filter-repo" >&2; exit 1; }

# Un miroir FRAIS, jamais un dépôt de travail : filter-repo refuse d'opérer sur un clone qui a
# déjà servi, et réécrire sous un répertoire de travail en cours est une source d'erreur.
rm -rf "$MIROIR"
git clone --quiet --mirror "$DEPOT" "$MIROIR"
cd "$MIROIR"

compter() { git rev-list --all --objects -- 'textos/runs/' | awk 'NF>1' | wc -l; }
avant_entrees=$(compter)
avant_commits=$(git rev-list --all --count)

# L'exception est NOMMÉE et étroite : seul `projection.json` survit sous `textos/runs/`.
# Un retrait en bloc du chemin l'emporterait aussi, et la page de revue cesserait de se construire.
git filter-repo --force --filename-callback '
return None if (filename.startswith(b"textos/runs/") and not filename.endswith(b"/projection.json")) else filename
'

apres_entrees=$(compter)
apres_commits=$(git rev-list --all --count)

echo
echo "  entrées textos/runs/ atteignables : $avant_entrees → $apres_entrees"
echo "  commits                           : $avant_commits → $apres_commits"

# CONTRÔLE, et non confiance : on vérifie que rien ne subsiste, et que la projection a survécu.
reste=0
for b in $(git for-each-ref --format='%(refname:short)' refs/heads/); do
  n=$(git ls-tree -r --name-only "$b" | grep '^textos/runs/' | grep -vc '/projection\.json$' || true)
  [ "$n" -gt 0 ] && { echo "  RESTE : $b porte encore $n fichier(s)"; reste=1; }
done
[ "$reste" -eq 0 ] && echo "  aucune branche ne porte plus de paquet reçu"

if git cat-file -e 'revue/ctc-reading-cited-sources:textos/runs/ctc-reading-cited-sources/projection.json' 2>/dev/null; then
  echo "  projection.json : conservée"
else
  echo "  projection.json : PERDUE — ne poussez pas, la page de revue ne se construirait plus" >&2
  exit 1
fi

cat <<FIN

Miroir réécrit : $MIROIR
Rien n'a été poussé.

La poussée est la décision de Marc, et elle est irréversible :

    cd $MIROIR && git push --force --mirror origin

Elle réécrit TOUTES les références du dépôt, y compris celles qui n'ont jamais porté de paquet.
Prévenez quiconque a un clone : leurs branches cesseront de correspondre.
FIN
