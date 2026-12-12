#!/usr/bin/env bash
# ÉPREUVE DE RETRAIT — tests/directive-robots-explicite.test.ts
#
# Une garde qui ne rougit pas quand on lui rend son défaut ne garde rien. Et un refus pour la
# mauvaise raison ressemble exactement à un refus pour la bonne : chaque acte vérifie donc QUEL
# groupe rougit, et que les autres restent verts.
#
# Chaque acte vérifie d'abord que sa mutation a bien été APPLIQUÉE. Une mutation jamais appliquée
# rend zéro, ce qui se lit comme « ma garde ne discrimine pas » alors que rien n'a été éprouvé.
set -uo pipefail
export PATH=/opt/node24/bin:$PATH
cd "$(dirname "$0")/.."

GARDE=tests/directive-robots-explicite.test.ts
METHODE='app/(en)/methodology/[slug]/page.tsx'
HUB='app/(en)/insights/topic/[slug]/page.tsx'
SAUVE=$(mktemp -d)
# ATTENTION : les trois fichiers surveillés s'appellent tous `page.tsx`. Une première version de
# cette épreuve les sauvegardait sous ce nom court, donc une seule copie survivait, et la
# restauration écrivait le contenu du hub dans la route de méthode. L'épreuve annonçait VERT EN
# CORROMPANT L'ARBRE, et seul `git status` l'a vu. La clé de sauvegarde est donc le chemin, aplati.
cle() { printf '%s' "$1" | tr '/[]() ' '_____'; }
sauver() { cp "$1" "$SAUVE/$(cle "$1")"; }
rendre() { cp "$SAUVE/$(cle "$1")" "$1"; }
trap 'for f in "$METHODE" "$HUB" "$GARDE"; do [ -f "$SAUVE/$(cle "$f")" ] && rendre "$f"; done; rm -rf "$SAUVE"' EXIT
for f in "$METHODE" "$HUB" "$GARDE"; do sauver "$f"; done

VERDICT=0
rouge_sur() { # $1 = groupe attendu, $2 = fichier attendu dans le nom du test
  local sortie code
  sortie=$(npx vitest run "$GARDE" --reporter=verbose 2>&1); code=$?
  if [ "$code" -eq 0 ]; then echo "    ROUGE ATTENDU, VERT OBTENU — la garde ne discrimine pas"; return 1; fi
  if ! grep -qE "^\s*[×✕].*$1\." <<< "$(grep -oE '[×✕][^×✕]*' <<< "$sortie")" && ! grep -q "$1\." <<< "$(grep -E '(FAIL|×|✕)' <<< "$sortie")"; then
    echo "    rouge, mais pas sur le groupe $1 — refus pour la mauvaise raison"
    grep -E 'FAIL|×|✕' <<< "$sortie" | head -4 | sed 's/^/      /'
    return 1
  fi
  if [ -n "${2:-}" ] && ! grep -F "$2" <<< "$sortie" > /dev/null; then
    echo "    rouge sur le bon groupe, mais sans nommer $2"; return 1
  fi
  echo "    rouge sur le groupe $1, en nommant $2"
  return 0
}

echo "=== ACTE 1 — l'arbre corrigé est vert ==="
npx vitest run "$GARDE" > /dev/null 2>&1; C=$?
if [ "$C" -eq 0 ]; then echo "  vert (attendu)"; else echo "  ROUGE alors que l'arbre est corrigé"; VERDICT=1; fi

echo "=== ACTE 2 — on rend à la route de méthode sa directive absente ==="
python3 - "$METHODE" <<'PY'
import sys
p = sys.argv[1]; s = open(p, encoding="utf-8").read()
old = """    robots: {
      index: siteConfig.allowIndexing && doc.frontmatter.indexingPolicy === "index",
      follow: true,
    },"""
new = """    robots:
      doc.frontmatter.indexingPolicy === "noindex"
        ? { index: false, follow: true }
        : undefined,"""
assert s.count(old) == 1, f"ancre absente dans {p}"
open(p, "w", encoding="utf-8").write(s.replace(old, new))
PY
if grep -q ": undefined," "$METHODE"; then
  echo "  mutation appliquée"
  rouge_sur "B" "methodology" || VERDICT=1
else
  echo "  MUTATION NON APPLIQUÉE — rien n'a été éprouvé"; VERDICT=1
fi
rendre "$METHODE"

echo "=== ACTE 3 — on rend au hub de sujet sa directive absente ==="
python3 - "$HUB" <<'PY'
import sys, re
p = sys.argv[1]; s = open(p, encoding="utf-8").read()
old = """    robots: {
      index: siteConfig.allowIndexing && hasPublic,
      follow: true,
    },"""
new = """    robots:
      siteConfig.allowIndexing && hasPublic
        ? undefined
        : { index: false, follow: true },"""
assert s.count(old) == 1, f"ancre absente dans {p}"
open(p, "w", encoding="utf-8").write(s.replace(old, new))
PY
if grep -q "? undefined" "$HUB"; then
  echo "  mutation appliquée"
  rouge_sur "B" "insights/topic" || VERDICT=1
else
  echo "  MUTATION NON APPLIQUÉE — rien n'a été éprouvé"; VERDICT=1
fi
rendre "$HUB"

echo "=== ACTE 4 — on rend au hub son \`follow\` asservi au verrou ==="
python3 - "$HUB" <<'PY'
import sys
p = sys.argv[1]; s = open(p, encoding="utf-8").read()
old = "      follow: true,\n    },"
new = "      follow: siteConfig.allowIndexing,\n    },"
assert s.count(old) == 1, f"ancre non unique dans {p}: {s.count(old)}"
open(p, "w", encoding="utf-8").write(s.replace(old, new))
PY
if grep -q "follow: siteConfig.allowIndexing" "$HUB"; then
  echo "  mutation appliquée"
  rouge_sur "D" "insights/topic" || VERDICT=1
  # et le groupe B doit rester vert : ce défaut-ci n'est pas une directive absente
  if npx vitest run "$GARDE" -t "ne peut pas valoir" > /dev/null 2>&1; then
    echo "    le groupe B reste vert (le défaut est bien nommé par D seul)"
  else
    echo "    le groupe B rougit aussi — les deux fautes ne sont pas distinguées"; VERDICT=1
  fi
else
  echo "  MUTATION NON APPLIQUÉE — rien n'a été éprouvé"; VERDICT=1
fi
rendre "$HUB"

echo "=== ACTE 5 — on fait indexer une route sans consulter le verrou ==="
python3 - "$HUB" <<'PY'
import sys
p = sys.argv[1]; s = open(p, encoding="utf-8").read()
old = "      index: siteConfig.allowIndexing && hasPublic,"
new = "      index: hasPublic,"
assert s.count(old) == 1
open(p, "w", encoding="utf-8").write(s.replace(old, new))
PY
if grep -q "index: hasPublic," "$HUB"; then
  echo "  mutation appliquée"
  rouge_sur "C" "insights/topic" || VERDICT=1
else
  echo "  MUTATION NON APPLIQUÉE — rien n'a été éprouvé"; VERDICT=1
fi
rendre "$HUB"

echo "=== ACTE 6 — l'instrument lui-même ne peut pas se satisfaire à vide ==="
python3 - "$GARDE" <<'PY'
import sys
p = sys.argv[1]; s = open(p, encoding="utf-8").read()
old = '  ["app", "-name", "page.tsx", "-o", "-name", "page.ts"],'
new = '  ["app", "-name", "aucun-fichier-de-ce-nom.tsx"],'
assert s.count(old) == 1
open(p, "w", encoding="utf-8").write(s.replace(old, new))
PY
if grep -q "aucun-fichier-de-ce-nom" "$GARDE"; then
  echo "  mutation appliquée — la garde ne voit plus aucune page"
  npx vitest run "$GARDE" > /dev/null 2>&1
  if [ $? -ne 0 ]; then echo "    rouge : le témoin d'anti-vacuité tient"; else
    echo "    VERT sur zéro page — la garde se satisfait à vide"; VERDICT=1; fi
else
  echo "  MUTATION NON APPLIQUÉE — rien n'a été éprouvé"; VERDICT=1
fi
rendre "$GARDE"

echo
if [ "$VERDICT" -eq 0 ]; then echo "VERDICT : la garde discrimine, et chaque faute est nommée par son groupe."
else echo "VERDICT : ÉPREUVE ÉCHOUÉE."; fi
exit "$VERDICT"
