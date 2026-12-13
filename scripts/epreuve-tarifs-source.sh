#!/usr/bin/env bash
# ÉPREUVE DE RETRAIT — tests/tarifs-une-seule-source.test.ts
#
# La garde affirme qu'il n'y a qu'une source de prix dans ce dépôt : la donnée doit correspondre à
# l'annexe contractuelle servie. Une garde qui ne rougit pas quand on fait diverger les deux ne
# garde rien, et un prix faux sur une page publique est une affirmation fausse, pas une coquille.
#
# Sauvegarde PAR CHEMIN : une sauvegarde par nom court a déjà fait écrire le contenu d'un fichier
# dans un autre en annonçant vert (12/12/2026).
set -uo pipefail
export PATH=/opt/node24/bin:$PATH
cd "$(dirname "$0")/.."

GARDE=tests/tarifs-une-seule-source.test.ts
DONNEE=lib/config/tarifs.ts
ANNEXE=legal/offres-et-tarifs.md
SAUVE=$(mktemp -d)
cle() { printf '%s' "$1" | tr '/[]() .' '______'; }
sauver() { cp "$1" "$SAUVE/$(cle "$1")"; }
rendre() { cp "$SAUVE/$(cle "$1")" "$1"; }
trap 'for f in "$GARDE" "$DONNEE" "$ANNEXE"; do [ -f "$SAUVE/$(cle "$f")" ] && rendre "$f"; done; rm -rf "$SAUVE"' EXIT
for f in "$GARDE" "$DONNEE" "$ANNEXE"; do sauver "$f"; done

VERDICT=0

rouge_sur() { # $1 = groupe attendu
  local sortie code
  sortie=$(npx vitest run "$GARDE" --reporter=verbose 2>&1); code=$?
  if [ "$code" -eq 0 ]; then echo "    ROUGE ATTENDU, VERT OBTENU — la garde ne discrimine pas"; return 1; fi
  if ! grep -E '(FAIL|×|✕)' <<< "$sortie" | grep -q "$1\."; then
    echo "    rouge, mais pas sur le groupe $1 — refus pour la mauvaise raison"
    grep -E 'FAIL|×|✕' <<< "$sortie" | head -3 | sed 's/^/      /'
    return 1
  fi
  echo "    rouge sur le groupe $1"
  return 0
}

echo "=== ACTE 1 — l'arbre est vert ==="
npx vitest run "$GARDE" > /dev/null 2>&1
if [ $? -eq 0 ]; then echo "  vert (attendu)"; else echo "  ROUGE alors que rien n'est muté"; VERDICT=1; fi

echo "=== ACTE 2 — un prix de la donnée cesse de correspondre à l'annexe ==="
python3 - "$DONNEE" <<'PY'
import sys
p = sys.argv[1]; s = open(p, encoding="utf-8").read()
old = "    prixMensuel: 89,"
assert s.count(old) == 1
open(p, "w", encoding="utf-8").write(s.replace(old, "    prixMensuel: 99,"))
PY
if grep -q "prixMensuel: 99," "$DONNEE"; then
  echo "  mutation appliquée (89 → 99)"
  rouge_sur "B" || VERDICT=1
else echo "  MUTATION NON APPLIQUÉE — rien n'a été éprouvé"; VERDICT=1; fi
rendre "$DONNEE"

echo "=== ACTE 3 — la donnée invente une recharge que l'annexe ne porte pas ==="
python3 - "$DONNEE" <<'PY'
import sys
p = sys.argv[1]; s = open(p, encoding="utf-8").read()
old = '  { nom: "Pack Conquête", contenu: "25 contenus livrés", prix: 149, validite: "12 mois" },'
assert s.count(old) == 1
open(p, "w", encoding="utf-8").write(
    s.replace(old, old + '\n  { nom: "Pack inventé", contenu: "999 contenus", prix: 777, validite: "12 mois" },')
)
PY
if grep -q "prix: 777" "$DONNEE"; then
  echo "  mutation appliquée (recharge à 777 €)"
  rouge_sur "C" || VERDICT=1
else echo "  MUTATION NON APPLIQUÉE — rien n'a été éprouvé"; VERDICT=1; fi
rendre "$DONNEE"

echo "=== ACTE 4 — le facteur annuel cesse d'être celui du contrat ==="
python3 - "$DONNEE" <<'PY'
import sys
p = sys.argv[1]; s = open(p, encoding="utf-8").read()
old = "export const MOIS_FACTURES_PAR_AN = 10;"
assert s.count(old) == 1
open(p, "w", encoding="utf-8").write(s.replace(old, "export const MOIS_FACTURES_PAR_AN = 12;"))
PY
if grep -q "MOIS_FACTURES_PAR_AN = 12" "$DONNEE"; then
  echo "  mutation appliquée (×10 → ×12)"
  rouge_sur "D" || VERDICT=1
else echo "  MUTATION NON APPLIQUÉE — rien n'a été éprouvé"; VERDICT=1; fi
rendre "$DONNEE"

echo "=== ACTE 5 — l'annexe perd son emphase : l'instrument ne doit pas se taire ==="
python3 - "$ANNEXE" <<'PY'
import sys, re
p = sys.argv[1]; s = open(p, encoding="utf-8").read()
# On retire l'emphase autour des montants : la garde ne trouve plus aucun montant à comparer.
n = re.sub(r"\*\*(\d[\d   ]*\s*€)\*\*", r"\1", s)
assert n != s, "aucun montant en gras à retirer"
open(p, "w", encoding="utf-8").write(n)
PY
if ! grep -q '\*\*89 €\*\*' "$ANNEXE"; then
  echo "  mutation appliquée (emphase retirée)"
  rouge_sur "A" || VERDICT=1
else echo "  MUTATION NON APPLIQUÉE — rien n'a été éprouvé"; VERDICT=1; fi
rendre "$ANNEXE"

echo
if [ "$VERDICT" -eq 0 ]; then echo "VERDICT : la garde discrimine, et chaque faute est nommée par son groupe."
else echo "VERDICT : ÉPREUVE ÉCHOUÉE."; fi
exit "$VERDICT"
