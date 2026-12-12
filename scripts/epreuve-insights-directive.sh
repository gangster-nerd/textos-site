#!/usr/bin/env bash
# ÉPREUVE DE RETRAIT — `tests/insights-directive-explicite.test.ts`.
#
# Le défaut corrigé était INVISIBLE dans l'état courant du dépôt : verrou fermé, la ligne fautive
# rendait la bonne valeur. Il ne se déclenchait qu'une fois le verrou ouvert. Cette épreuve doit
# donc exercer LES DEUX ÉTATS, et l'acte 1 reconstruit verrou ouvert pour montrer le piège réarmé
# dans le HTML réellement servi — pas seulement dans la logique.
#
# RÈGLES APPLIQUÉES : restauration par copie ; ancre dont l'unicité est assertée ; trait muté
# affiché avant mesure ; codes de sortie capturés séparément, jamais chaînés par `&&` ; et chaque
# acte qui lit l'export reconstruit, pour ne pas rougir sur l'export de l'acte précédent.
set -uo pipefail

export PATH=/opt/node24/bin:$PATH
BANC="tests/insights-directive-explicite.test.ts"
PAGE="app/(en)/insights/page.tsx"
OUVERT=(env PUBLIC_INDEXABLE_BUILD=true PUBLIC_ORIGIN_APPROVED=true SITE_ORIGIN=https://epreuve.invalid)
TMP="$(mktemp -d)"
cp "$PAGE" "$TMP/page.orig"
restaurer() { cp "$TMP/page.orig" "$PAGE"; }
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

pose() { # pose <témoin-une-ligne> <présent|absent>
  local t="$1" attendu="$2"
  if grep -qF "$t" "$PAGE"; then trouve=present; else trouve=absent; fi
  if [ "$trouve" = "$attendu" ]; then
    echo "      mutation posée (témoin « $t » : $trouve)"
    return 0
  fi
  echo "      ✗ MUTATION NON POSÉE : témoin « $t » attendu $attendu, trouvé $trouve"
  ECHECS=$((ECHECS + 1)); restaurer; return 1
}

mesurer() { # mesurer <numéro> <ferme|ouvert|aucun>
  local n="$1" mode="$2"
  case "$mode" in
    ferme)  pnpm build > "$TMP/b-$n.log" 2>&1; echo "      build verrou fermé : $?" ;;
    ouvert) "${OUVERT[@]}" pnpm build > "$TMP/b-$n.log" 2>&1; echo "      build verrou ouvert : $?" ;;
    aucun)  echo "      (acte logique : aucune reconstruction nécessaire)" ;;
  esac
  if [ "$mode" != "aucun" ]; then
    local d
    d=$(grep -oE '<meta name="robots" content="[^"]*"' out/insights.html || echo 'AUCUNE DIRECTIVE')
    echo "      /insights émet : $d"
  fi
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

echo "ÉPREUVE DE RETRAIT — /insights déclare sa directive"
echo "banc : $BANC"

# ─────── ACTE 1 : le piège d'origine, réarmé, et mesuré sur un build VERROU OUVERT.
echo
echo "──────── ACTE 1 — la ligne d'origine est remise (verrou ouvert → aucune directive)"
muter "$PAGE" '    robots: {
      // Les deux conditions se composent : le site doit être ouvert à l'\''indexation, ET cette page
      // doit avoir quelque chose à montrer. Le jour où un premier article est publié, elle devient
      // indexable d'\''elle-même, sans qu'\''on y revienne.
      index: siteConfig.allowIndexing && listeQuelqueChose,
      follow: true,
    },' \
                '    robots: siteConfig.allowIndexing ? undefined : { index: false, follow: true },'
pose 'allowIndexing ? undefined' present && mesurer 1 ouvert
restaurer

# ─────── ACTE 2 : la directive existe mais ne regarde que le verrou. C'est la faute de forme :
# une condition voisine mise pour la bonne.
echo
echo "──────── ACTE 2 — la directive ne regarde que le verrou, plus le contenu"
muter "$PAGE" '      index: siteConfig.allowIndexing && listeQuelqueChose,' \
                '      index: siteConfig.allowIndexing,'
pose 'index: siteConfig.allowIndexing,' present && mesurer 2 ouvert
restaurer

# ─────── ACTE 3 : `follow` tombe. La page cesse de laisser passer le signal vers les autres.
echo
echo '──────── ACTE 3 — follow devient faux'
muter "$PAGE" '      index: siteConfig.allowIndexing && listeQuelqueChose,
      follow: true,' \
                '      index: siteConfig.allowIndexing && listeQuelqueChose,
      follow: false,'
pose 'follow: false,' present && mesurer 3 aucun
restaurer

# ─────── ACTE 4 : les métadonnées cessent de lire le MÊME prédicat que le corps. Deux filtres,
# donc deux vérités possibles sur la même page.
echo
echo "──────── ACTE 4 — les métadonnées comptent tout, brouillons compris"
muter "$PAGE" '  const listeQuelqueChose = entreesVisibles().length > 0;' \
                '  const listeQuelqueChose = listInsightEntries().length > 0;'
pose 'listInsightEntries().length > 0' present && mesurer 4 ouvert
restaurer

# ─────── ACTE 5 : restauration, et les DEUX états mesurés sur le rendu réel.
echo
echo "──────── ACTE 5 — après restauration : les deux états, sur le HTML servi"
if grep -qF 'index: siteConfig.allowIndexing && listeQuelqueChose,' "$PAGE"; then
  echo "      ✓ la page est revenue à son état d'origine"
else
  echo "      ✗ RESTAURATION INCOMPLÈTE — ne pas committer en l'état"; ECHECS=$((ECHECS + 1))
fi
for mode in ferme ouvert; do
  if [ "$mode" = ferme ]; then pnpm build > "$TMP/b5f.log" 2>&1; else "${OUVERT[@]}" pnpm build > "$TMP/b5o.log" 2>&1; fi
  echo "      build verrou $mode : $?"
  D=$(grep -oE '<meta name="robots" content="[^"]*"' out/insights.html || echo 'AUCUNE')
  echo "        /insights       : $D"
  MUETTES=$(python3 -c "
import glob,re
print(len([f for f in glob.glob('out/**/*.html',recursive=True) if not re.search(r'<meta name=\"robots\"', open(f,encoding='utf-8').read())]))")
  echo "        pages muettes   : $MUETTES"
  case "$D" in *noindex*) ;; *) echo "      ✗ /insights ne dit pas noindex sur une section vide"; ECHECS=$((ECHECS+1));; esac
  [ "$MUETTES" -eq 0 ] || { echo "      ✗ $MUETTES page(s) sans directive"; ECHECS=$((ECHECS+1)); }
done
npx vitest run "$BANC" > "$TMP/a5.log" 2>&1
code=$?
echo "      code de sortie de vitest : $code"
grep -E "Tests +[0-9]" "$TMP/a5.log" | tail -1 | sed 's/^/          /'
[ "$code" -eq 0 ] || { echo "      ✗ LE BANC NE PASSE PLUS"; ECHECS=$((ECHECS + 1)); }

echo
if [ "$ECHECS" -eq 0 ]; then
  echo "ÉPREUVE RÉUSSIE — 5 actes, les deux états du verrou mesurés sur le HTML servi."
  exit 0
fi
echo "ÉPREUVE ÉCHOUÉE — $ECHECS acte(s) en défaut."
exit 1
