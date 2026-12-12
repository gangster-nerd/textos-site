#!/usr/bin/env bash
# ÉPREUVE DE RETRAIT — `tests/storyboard-sans-javascript.test.ts`.
#
# La garantie porte sur ce qu'un visiteur VOIT. Deux actes la mesurent donc dans un vrai
# navigateur, pas seulement dans le HTML : l'acte 1 reproduit le défaut d'origine et exige que
# Chromium le voie, l'acte 6 exige qu'il ne le voie plus.
#
# RÈGLES APPLIQUÉES : restauration par copie, jamais `git checkout` ; mutation posée par une ancre
# dont l'unicité est assertée, et trait muté affiché avant mesure ; codes de sortie capturés
# séparément, jamais chaînés par `&&`.
#
# La garde lit l'EXPORT : CHAQUE acte reconstruit avant de mesurer, y compris celui qui ne porte
# que sur la source. Sans cela, un acte lit l'export laissé par le précédent et rougit sur un test
# qui n'est pas le sien — c'est arrivé au premier passage, où l'acte 4 a rougi deux tests dont un
# hérité de l'acte 3.
set -uo pipefail

export PATH=/opt/node24/bin:$PATH
BANC="tests/storyboard-sans-javascript.test.ts"
COMPO="components/product/ValueStory.tsx"
TMP="$(mktemp -d)"
cp "$COMPO" "$TMP/compo.orig"
restaurer() { cp "$TMP/compo.orig" "$COMPO"; }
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

mesurer() { # mesurer <numéro> <reconstruire:oui|non>
  local n="$1" rebuild="$2"
  if [ "$rebuild" = "oui" ]; then
    pnpm build > "$TMP/build-$n.log" 2>&1
    echo "      build : $?"
  else
    echo "      (pas de reconstruction demandée pour cet acte)"
  fi
  npx vitest run "$BANC" > "$TMP/acte-$n.log" 2>&1
  local code=$?
  echo "      code de sortie de vitest : $code"
  grep -E "Tests +[0-9]" "$TMP/acte-$n.log" | tail -1 | sed 's/^/          /'
  if [ "$code" -eq 0 ]; then
    echo "      ✗ LE BANC N'A PAS VU LE RETRAIT"
    ECHECS=$((ECHECS + 1))
  else
    echo "      ✓ le banc a rougi"
    grep -E "^ +× " "$TMP/acte-$n.log" | head -4 | sed 's/^/          /'
  fi
}

# Le témoin doit tenir sur UNE ligne : `grep -F` traite un motif multiligne comme plusieurs
# motifs en alternative, et le décompte devient faux (« 4 occurrences » pour une seule mutation).
verifier_pose() { # verifier_pose <témoin-une-ligne> <fichier>
  local t; t="$(printf '%s' "$1" | head -1)"
  if grep -qF "$t" "$2"; then
    echo "      mutation posée : $(grep -cF "$t" "$2") ligne(s) portant « $t »"
    return 0
  fi
  echo "      ✗ MUTATION NON POSÉE : témoin « $t » absent"
  ECHECS=$((ECHECS + 1)); restaurer; return 1
}

echo "ÉPREUVE DE RETRAIT — storyboard sans JavaScript"
echo "banc : $BANC"

# ─────── ACTE 1 : la voie sans-JS disparaît. C'est l'état d'avant le correctif.
echo
echo "──────── ACTE 1 — le <noscript> est retiré (le défaut d'origine, reproduit)"
muter "$COMPO" '          <noscript>
            <style>{NOSCRIPT_STYLE}</style>
            <ValueStoryStaticFrames />
          </noscript>
' ''
# TÉMOIN : le `<style>{NOSCRIPT_STYLE}</style>` n'existe QUE dans le bloc retiré. Chercher
# `<noscript>` ne discriminerait pas — le mot figure aussi dans le commentaire qui explique le
# bloc, et le témoin déclarait alors « non posée » une mutation parfaitement posée.
if grep -qF '<style>{NOSCRIPT_STYLE}</style>' "$COMPO"; then
  echo "      ✗ MUTATION NON POSÉE : le bloc est encore là"; ECHECS=$((ECHECS + 1))
else
  echo "      mutation posée : le bloc <noscript> a disparu du JSX (commentaire laissé en place)"
  mesurer 1 oui
  echo "      ── et ce que Chromium voit, JS coupé :"
  SORTIE=$(node scripts/epreuve/mesurer-storyboard-sans-js.cjs 2>&1)
  echo "$SORTIE" | grep -E "JS COUPÉ|étiquettes vues|cadres vus" | sed 's/^/      /'
  VUES=$(echo "$SORTIE" | grep -oE 'ETIQUETTES_INERTES_VUES=[0-9]+' | cut -d= -f2)
  echo "      étiquettes inertes vues sans JS : ${VUES:-?}"
  if [ "${VUES:-0}" -ge 3 ]; then
    echo "      ✓ le navigateur voit bien le défaut que le correctif supprime"
  else
    echo "      ✗ LE NAVIGATEUR NE VOIT PAS LE DÉFAUT — le correctif ne corrige donc pas ce qu'il annonce"
    ECHECS=$((ECHECS + 1))
  fi
fi
restaurer

# ─────── ACTE 2 : la scène animée n'est plus masquée → les deux rendus se superposent.
echo
echo "──────── ACTE 2 — la règle de masquage est retirée du <noscript>"
muter "$COMPO" '            <style>{NOSCRIPT_STYLE}</style>
' ''
if ! grep -qF 'NOSCRIPT_STYLE}</style>' "$COMPO"; then
  echo "      mutation posée : le <style> a disparu du <noscript>"
  mesurer 2 oui
else
  echo "      ✗ MUTATION NON POSÉE"; ECHECS=$((ECHECS + 1))
fi
restaurer

# ─────── ACTE 3 : la grille est aussi servie hors <noscript>, donc à tout le monde.
echo
echo "──────── ACTE 3 — la grille statique est servie à tout le monde"
muter "$COMPO" '          <div className="value-story__stage-wrap">' \
                '          <ValueStoryStaticFrames />
          <div className="value-story__stage-wrap">'
verifier_pose '          <ValueStoryStaticFrames />
' "$COMPO" && mesurer 3 oui
restaurer

# ─────── ACTE 4 : les étapes deviennent actionnables. Le raisonnement du groupe D tombe.
echo
echo "──────── ACTE 4 — une étape devient cliquable (le groupe D doit le voir)"
muter "$COMPO" '                <li key={frame.id} data-active={i === step}>
                  {frame.label}
                </li>' \
                '                <li key={frame.id} data-active={i === step}>
                  <button type="button">{frame.label}</button>
                </li>'
# ON RECONSTRUIT, bien que cet acte porte sur la source : sans reconstruction il lirait l'export
# laissé par l'acte précédent, et rougirait sur un test qui n'est pas le sien. Un résultat doit
# répondre de lui seul.
verifier_pose '<button type="button">{frame.label}</button>' "$COMPO" && mesurer 4 oui
restaurer

# ─────── ACTE 5 : la grille ne rend plus que le premier état. La dérivation depuis la fixture
# doit s'en apercevoir — c'est ce qui distingue un banc qui vérifie d'un banc qui répète.
echo
echo "──────── ACTE 5 — la grille ne rend plus qu'un état sur quatre"
muter "$COMPO" '      {VALUE_STORY_FRAMES.map((frame) => (' \
                '      {VALUE_STORY_FRAMES.slice(0, 1).map((frame) => ('
verifier_pose 'VALUE_STORY_FRAMES.slice(0, 1)' "$COMPO" && mesurer 5 oui
restaurer

# ─────── ACTE 6 : restauration, et le navigateur confirme que le défaut n'est plus là.
echo
echo "──────── ACTE 6 — après restauration : banc vert, et Chromium ne voit plus d'étiquette morte"
if grep -qF '<style>{NOSCRIPT_STYLE}</style>' "$COMPO" && grep -qF '<ValueStoryStaticFrames />' "$COMPO"; then
  echo "      ✓ le composant est revenu à son état d'origine"
else
  echo "      ✗ RESTAURATION INCOMPLÈTE — ne pas committer en l'état"; ECHECS=$((ECHECS + 1))
fi
pnpm build > "$TMP/build-6.log" 2>&1; echo "      build : $?"
npx vitest run "$BANC" > "$TMP/acte-6.log" 2>&1
code=$?
echo "      code de sortie de vitest : $code"
grep -E "Tests +[0-9]" "$TMP/acte-6.log" | tail -1 | sed 's/^/          /'
[ "$code" -eq 0 ] || { echo "      ✗ LE BANC NE PASSE PLUS"; ECHECS=$((ECHECS + 1)); }
SORTIE=$(node scripts/epreuve/mesurer-storyboard-sans-js.cjs 2>&1)
echo "$SORTIE" | grep -E "JS COUPÉ|étiquettes vues|cadres vus" | sed 's/^/      /'
VUES=$(echo "$SORTIE" | grep -oE 'ETIQUETTES_INERTES_VUES=[0-9]+' | cut -d= -f2)
CADRES=$(echo "$SORTIE" | grep -oE 'CADRES_VUS_SANS_JS=[0-9]+' | cut -d= -f2)
echo "      étiquettes inertes vues : ${VUES:-?} · cadres vus : ${CADRES:-?}"
if [ "${VUES:-9}" -eq 0 ] && [ "${CADRES:-0}" -ge 4 ]; then
  echo "      ✓ aucune étiquette morte, et les quatre états sont montrés"
else
  echo "      ✗ L'ÉTAT RESTAURÉ NE TIENT PAS CE QU'IL ANNONCE"; ECHECS=$((ECHECS + 1))
fi

echo
if [ "$ECHECS" -eq 0 ]; then
  echo "ÉPREUVE RÉUSSIE — 6 actes, dont deux mesurés en navigateur."
  exit 0
fi
echo "ÉPREUVE ÉCHOUÉE — $ECHECS acte(s) en défaut."
exit 1
