#!/usr/bin/env bash
# ÉPREUVE DE RETRAIT — `tests/titre-suffixe-unique.test.ts`.
#
# Deux causes distinctes ont été corrigées, et l'épreuve les réarme SÉPARÉMENT : une épreuve qui
# les retirerait ensemble ne dirait pas laquelle des deux gardes tient.
#
# L'ACTE 4 EST LE PLUS IMPORTANT, et c'est celui qu'on n'aurait pas pensé à écrire : il remet le
# suffixe en dur SANS `{ absolute }`, c'est-à-dire la forme qui était juste pour `out/404.html` et
# fausse pour les neuf 404 imbriqués. Un banc qui ne vérifierait que `out/404.html` resterait vert.
#
# RÈGLES APPLIQUÉES : restauration par copie ; ancre dont l'unicité est assertée ; témoin affiché
# avant mesure ; codes de sortie capturés séparément ; chaque acte reconstruit, pour ne pas rougir
# sur l'export du précédent. Aucun accent grave dans un `echo` à guillemets doubles.
set -uo pipefail

export PATH=/opt/node24/bin:$PATH
BANC="tests/titre-suffixe-unique.test.ts"
LEGAL="app/(fr)/legal/page.tsx"
NF="app/not-found.tsx"
TMP="$(mktemp -d)"
cp "$LEGAL" "$TMP/legal.orig"
cp "$NF" "$TMP/nf.orig"
restaurer() { cp "$TMP/legal.orig" "$LEGAL"; cp "$TMP/nf.orig" "$NF"; }
trap 'restaurer; rm -rf "$TMP"' EXIT
ECHECS=0

muter() {
  python3 - "$1" "$2" "$3" <<'PY'
import sys
f, old, new = sys.argv[1], sys.argv[2], sys.argv[3]
s = open(f, encoding="utf-8").read()
n = s.count(old)
assert n == 1, f"ancre non unique dans {f} : {n} occurrence(s) — mutation NON posée"
open(f, "w", encoding="utf-8").write(s.replace(old, new))
PY
}

pose() { # pose <témoin-une-ligne> <fichier>
  if grep -qF "$1" "$2"; then
    echo "      mutation posée : « $1 »"
    return 0
  fi
  echo "      ✗ MUTATION NON POSÉE : témoin « $1 » absent de $2"
  ECHECS=$((ECHECS + 1)); restaurer; return 1
}

titres() { # titres <motif-de-fichier>
  python3 - "$1" <<'PY'
import glob, re, sys, html
for f in sorted(glob.glob("out/" + sys.argv[1], recursive=True))[:3]:
    m = re.search(r"<title>([^<]*)</title>", open(f, encoding="utf-8").read())
    if m: print(f"        {f[4:]:44s} {html.unescape(m.group(1))}")
PY
}

mesurer() { # mesurer <numéro> <motif-à-afficher>
  local n="$1" motif="$2"
  pnpm build > "$TMP/b-$n.log" 2>&1; echo "      build : $?"
  titres "$motif"
  npx vitest run "$BANC" > "$TMP/a-$n.log" 2>&1
  local code=$?
  echo "      code de sortie de vitest : $code"
  grep -E "Tests +[0-9]" "$TMP/a-$n.log" | tail -1 | sed 's/^/          /'
  if [ "$code" -eq 0 ]; then
    echo "      ✗ LE BANC N'A PAS VU LE RETRAIT"
    ECHECS=$((ECHECS + 1))
  else
    echo "      ✓ le banc a rougi"
    grep -E "^ +× " "$TMP/a-$n.log" | head -4 | sed 's/^/          /'
  fi
}

echo "ÉPREUVE DE RETRAIT — un seul suffixe de titre"
echo "banc : $BANC"

# ─────── ACTE 1 : cause (a) réarmée — une page réécrit le suffixe.
echo
echo '──────── ACTE 1 — /legal réécrit le suffixe dans son propre titre'
muter "$LEGAL" 'title: "Documents légaux",' 'title: "Documents légaux — TextOS",'
pose 'title: "Documents légaux — TextOS",' "$LEGAL" && mesurer 1 "legal.html"
restaurer

# ─────── ACTE 2 : la garde de source (groupe E) doit voir la même faute à l'écriture.
echo
echo '──────── ACTE 2 — la même faute, vue dans la SOURCE et non dans le rendu'
muter "$LEGAL" 'title: "Documents légaux",' 'title: "Documents légaux | TextOS",'
pose 'title: "Documents légaux | TextOS",' "$LEGAL" && mesurer 2 "legal.html"
restaurer

# ─────── ACTE 3 : cause (b) réarmée sans suffixe du tout. Le 404 global perd le sien, puisque
# aucun gabarit parent ne l'atteint.
echo
echo '──────── ACTE 3 — le 404 global perd son suffixe (plus de valeur absolue, plus de suffixe)'
muter "$NF" '  title: { absolute: "Page not found | TextOS" },' '  title: "Page not found",'
pose 'title: "Page not found",' "$NF" && mesurer 3 "404.html"
restaurer

# ─────── ACTE 4 : LE CAS QU'ON N'AURAIT PAS PENSÉ À ÉCRIRE. Le suffixe revient en dur, SANS
# `{ absolute }` : `out/404.html` redevient correct, et les neuf 404 imbriqués doublent. Un banc
# qui ne regarderait que `out/404.html` resterait vert.
echo
echo '──────── ACTE 4 — suffixe en dur sans valeur absolue : le 404 global juste, les imbriqués faux'
muter "$NF" '  title: { absolute: "Page not found | TextOS" },' '  title: "Page not found | TextOS",'
if pose 'title: "Page not found | TextOS",' "$NF"; then
  pnpm build > "$TMP/b-4.log" 2>&1; echo "      build : $?"
  echo "      le 404 global :"
  titres "404.html"
  echo "      un 404 imbriqué :"
  titres "insights/topic/*.html"
  npx vitest run "$BANC" > "$TMP/a-4.log" 2>&1
  code=$?
  echo "      code de sortie de vitest : $code"
  grep -E "Tests +[0-9]" "$TMP/a-4.log" | tail -1 | sed 's/^/          /'
  if [ "$code" -eq 0 ]; then
    echo "      ✗ LE BANC N'A PAS VU LE CAS IMBRIQUÉ — il ne regarde que out/404.html"
    ECHECS=$((ECHECS + 1))
  else
    echo "      ✓ le banc a rougi, et sur les pages imbriquées"
    grep -E "^ +× " "$TMP/a-4.log" | head -3 | sed 's/^/          /'
  fi
fi
restaurer

# ─────── ACTE 5 : restauration, et le recensement complet.
echo
echo '──────── ACTE 5 — après restauration : les 28 titres recensés'
if grep -qF 'title: { absolute: "Page not found | TextOS" },' "$NF" \
  && grep -qF 'title: "Documents légaux",' "$LEGAL"; then
  echo "      ✓ les deux fichiers sont revenus à leur état d'origine"
else
  echo "      ✗ RESTAURATION INCOMPLÈTE — ne pas committer en l'état"; ECHECS=$((ECHECS + 1))
fi
pnpm build > "$TMP/b-5.log" 2>&1; echo "      build : $?"
DOUBLES=$(python3 -c "
import glob,re,html
n=0
for f in glob.glob('out/**/*.html',recursive=True):
    m=re.search(r'<title>([^<]*)</title>',open(f,encoding='utf-8').read())
    if not m: continue
    t=html.unescape(m.group(1)).strip()
    if re.search(r'(—|\|)\s*TextOS\$', re.sub(r'\s*\|\s*TextOS\$','',t)): n+=1
print(n)")
TOTAL=$(find out -name '*.html' | wc -l)
echo "      pages exportées : $TOTAL · au suffixe doublé : $DOUBLES"
[ "$DOUBLES" -eq 0 ] || { echo "      ✗ il reste des suffixes doublés"; ECHECS=$((ECHECS+1)); }
npx vitest run "$BANC" > "$TMP/a-5.log" 2>&1
code=$?
echo "      code de sortie de vitest : $code"
grep -E "Tests +[0-9]" "$TMP/a-5.log" | tail -1 | sed 's/^/          /'
[ "$code" -eq 0 ] || { echo "      ✗ LE BANC NE PASSE PLUS"; ECHECS=$((ECHECS + 1)); }

echo
if [ "$ECHECS" -eq 0 ]; then
  echo "ÉPREUVE RÉUSSIE — 5 actes, les deux causes réarmées séparément."
  exit 0
fi
echo "ÉPREUVE ÉCHOUÉE — $ECHECS acte(s) en défaut."
exit 1
