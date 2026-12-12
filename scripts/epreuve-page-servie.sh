#!/usr/bin/env bash
# ÉPREUVE DE RETRAIT — tests/page-servie-non-vide.test.ts
#
# Cette garde lit l'EXPORT. Donc chaque acte RECONSTRUIT, et vérifie le code de sortie de la
# construction avant de lire quoi que ce soit : un acte qui ne reconstruit pas juge l'export de
# l'acte précédent, ce qui s'est déjà produit dans l'épreuve du storyboard.
#
# Les fichiers mutés s'appellent tous deux `page.tsx`. Ils sont sauvegardés PAR CHEMIN : une
# sauvegarde par nom court a déjà fait écrire le contenu de l'un dans l'autre, en annonçant vert.
set -uo pipefail
export PATH=/opt/node24/bin:$PATH
cd "$(dirname "$0")/.."

GARDE=tests/page-servie-non-vide.test.ts
HUB='app/(en)/insights/topic/[slug]/page.tsx'
ART='app/(en)/insights/[slug]/page.tsx'
SAUVE=$(mktemp -d)
cle() { printf '%s' "$1" | tr '/[]() ' '_____'; }
sauver() { cp "$1" "$SAUVE/$(cle "$1")"; }
rendre() { cp "$SAUVE/$(cle "$1")" "$1"; }
trap 'for f in "$HUB" "$ART" "$GARDE"; do [ -f "$SAUVE/$(cle "$f")" ] && rendre "$f"; done; rm -rf "$SAUVE"' EXIT
for f in "$HUB" "$ART" "$GARDE"; do sauver "$f"; done

VERDICT=0

construire() {
  rm -rf .next out
  pnpm build > /tmp/epreuve-build.log 2>&1
  local c=$?
  if [ "$c" -ne 0 ]; then
    echo "    CONSTRUCTION ÉCHOUÉE (code $c) — rien à mesurer"
    tail -3 /tmp/epreuve-build.log | sed 's/^/      /'
    return 1
  fi
  local n; n=$(find out -name '*.html' | wc -l)
  echo "    construit : $n pages"
  return 0
}

rouge_sur() { # $1 = groupe, $2 = fichier attendu
  local sortie code
  sortie=$(npx vitest run "$GARDE" --reporter=verbose 2>&1); code=$?
  if [ "$code" -eq 0 ]; then echo "    ROUGE ATTENDU, VERT OBTENU — la garde ne discrimine pas"; return 1; fi
  if ! grep -E '(FAIL|×|✕)' <<< "$sortie" | grep -q "$1\."; then
    echo "    rouge, mais pas sur le groupe $1 — refus pour la mauvaise raison"
    grep -E 'FAIL|×|✕' <<< "$sortie" | head -3 | sed 's/^/      /'
    return 1
  fi
  if [ -n "${2:-}" ] && ! grep -F "$2" <<< "$sortie" > /dev/null; then
    echo "    rouge sur le bon groupe, mais sans nommer $2"; return 1
  fi
  echo "    rouge sur le groupe $1, en nommant $2"
  return 0
}

echo "=== ACTE 1 — l'arbre corrigé est vert ==="
if construire; then
  npx vitest run "$GARDE" > /dev/null 2>&1
  if [ $? -eq 0 ]; then echo "    vert (attendu)"; else echo "    ROUGE alors que l'arbre est corrigé"; VERDICT=1; fi
else VERDICT=1; fi

echo "=== ACTE 2 — on rend au hub vide son \`notFound()\` ==="
python3 - "$HUB" <<'PY'
import sys
p = sys.argv[1]; s = open(p, encoding="utf-8").read()
# `const canonical` apparaît DEUX fois — dans generateMetadata et dans le composant — et
# l'assertion l'a refusé plutôt que de muter au hasard. `const jsonLd` n'est que dans le composant.
ancre = "  const jsonLd = {"
assert s.count(ancre) == 1, f"ancre non unique : {s.count(ancre)}"
s = s.replace(ancre, "  if (publicOnly && visible.length === 0) notFound();\n" + ancre)
open(p, "w", encoding="utf-8").write(s)
PY
if grep -q "visible.length === 0) notFound()" "$HUB"; then
  echo "  mutation appliquée"
  if construire; then rouge_sur "B" "insights/topic" || VERDICT=1; else VERDICT=1; fi
else echo "  MUTATION NON APPLIQUÉE — rien n'a été éprouvé"; VERDICT=1; fi
rendre "$HUB"

echo "=== ACTE 3 — on rend à la sentinelle son \`notFound()\` ==="
python3 - "$ART" <<'PY'
import sys, re
p = sys.argv[1]; s = open(p, encoding="utf-8").read()
m = re.search(r"  if \(slug === EMPTY_CORPUS_SENTINEL\) \{\n    // Rendu PAR LE SERVEUR.*?\n  \}\n", s, re.S)
assert m, "bloc de rendu de la sentinelle introuvable"
s = s[:m.start()] + "  if (slug === EMPTY_CORPUS_SENTINEL) notFound();\n" + s[m.end():]
open(p, "w", encoding="utf-8").write(s)
PY
if grep -q "EMPTY_CORPUS_SENTINEL) notFound()" "$ART"; then
  echo "  mutation appliquée"
  if construire; then rouge_sur "B" "__empty_insights__" || VERDICT=1; else VERDICT=1; fi
else echo "  MUTATION NON APPLIQUÉE — rien n'a été éprouvé"; VERDICT=1; fi
rendre "$ART"

echo "=== ACTE 4 — on rend à la sentinelle son titre « Not found » ==="
python3 - "$ART" <<'PY'
import sys
p = sys.argv[1]; s = open(p, encoding="utf-8").read()
old = '      title: "No insights published yet",'
assert s.count(old) == 1
open(p, "w", encoding="utf-8").write(s.replace(old, '      title: "Not found",'))
PY
if grep -q 'title: "Not found"' "$ART"; then
  echo "  mutation appliquée"
  if construire; then rouge_sur "D" "__empty_insights__" || VERDICT=1; else VERDICT=1; fi
else echo "  MUTATION NON APPLIQUÉE — rien n'a été éprouvé"; VERDICT=1; fi
rendre "$ART"

echo "=== ACTE 5 — l'instrument ne peut pas se satisfaire sur zéro page ==="
python3 - "$GARDE" <<'PY'
import sys
p = sys.argv[1]; s = open(p, encoding="utf-8").read()
old = 'const pages = globSync("out/**/*.html").sort();'
assert s.count(old) == 1
open(p, "w", encoding="utf-8").write(s.replace(old, 'const pages = globSync("out/**/*.aucune-extension").sort();'))
PY
if grep -q "aucune-extension" "$GARDE"; then
  echo "  mutation appliquée — la garde ne voit plus aucune page"
  npx vitest run "$GARDE" > /dev/null 2>&1
  if [ $? -ne 0 ]; then echo "    rouge : le témoin d'anti-vacuité tient"
  else echo "    VERT sur zéro page — la garde se satisfait à vide"; VERDICT=1; fi
else echo "  MUTATION NON APPLIQUÉE — rien n'a été éprouvé"; VERDICT=1; fi
rendre "$GARDE"

echo
if [ "$VERDICT" -eq 0 ]; then echo "VERDICT : la garde discrimine, et chaque faute est nommée par son groupe."
else echo "VERDICT : ÉPREUVE ÉCHOUÉE."; fi
exit "$VERDICT"
