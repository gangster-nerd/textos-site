#!/usr/bin/env bash
# ÉPREUVE DE RETRAIT — `tests/perimetre-moteurs.test.ts`.
#
# L'ACTE 1 EST LE SEUL QUI COMPTE VRAIMENT : il remet l'accroche d'origine, mot pour mot, et exige
# que le banc la voie. Mon premier jet de règle — « une page nommant un moteur non observé doit
# aussi nommer un moteur observé » — aurait laissé passer cette accroche, qui nommait les trois d'un
# même souffle. Une garde qui ne rougit pas sur le défaut qui la motive ne vaut rien, et seul cet
# acte le démontre.
#
# LE CONTRAT N'EST PAS MUTÉ, même transitoirement : `legal/offres-et-tarifs.md` n'est touché par
# aucun acte. Les cas dégénérés de l'annexe sont couverts dans le banc, sur une annexe fabriquée en
# répertoire temporaire.
#
# RÈGLES APPLIQUÉES : restauration par copie ; ancre dont l'unicité est assertée ; témoin vérifié
# avant mesure ; codes de sortie capturés séparément ; chaque acte reconstruit, pour ne pas rougir
# sur l'export du précédent. Aucun accent grave dans un `echo` à guillemets doubles.
set -uo pipefail

export PATH=/opt/node24/bin:$PATH
BANC="tests/perimetre-moteurs.test.ts"
PAGE="app/(fr)/page.tsx"
TMP="$(mktemp -d)"
cp "$PAGE" "$TMP/page.orig"
cp legal/offres-et-tarifs.md "$TMP/annexe.temoin"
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

pose() { # pose <témoin> <présent|absent>
  if grep -qF "$1" "$PAGE"; then t=present; else t=absent; fi
  if [ "$t" = "$2" ]; then echo "      mutation posée (témoin « $1 » : $t)"; return 0; fi
  echo "      ✗ MUTATION NON POSÉE : témoin « $1 » attendu $2, trouvé $t"
  ECHECS=$((ECHECS + 1)); restaurer; return 1
}

mesurer() { # mesurer <numéro>
  pnpm build > "$TMP/b-$1.log" 2>&1; echo "      build : $?"
  npx vitest run "$BANC" > "$TMP/a-$1.log" 2>&1
  local code=$?
  echo "      code de sortie de vitest : $code"
  grep -E "Tests +[0-9]" "$TMP/a-$1.log" | tail -1 | sed 's/^/          /'
  if [ "$code" -eq 0 ]; then
    echo "      ✗ LE BANC N'A PAS VU LE RETRAIT"
    ECHECS=$((ECHECS + 1))
  else
    echo "      ✓ le banc a rougi"
    grep -E "^ +× " "$TMP/a-$1.log" | head -3 | sed 's/^/          /'
  fi
}

echo "ÉPREUVE DE RETRAIT — aucune page ne promet plus large que le contrat"
echo "banc : $BANC"

# ─────── ACTE 1 : l'accroche d'origine, mot pour mot.
echo
echo '──────── ACTE 1 — l accroche d origine est remise (trois moteurs, promesse de citation)'
muter "$PAGE" '        <h1>Sachez si les IA citent votre marque. Sur preuves, pas sur promesses.</h1>' \
              '        <h1>Soyez cité par ChatGPT, Perplexity et Google. Sur preuves, pas sur promesses.</h1>'
muter "$PAGE" '        <p className="lede muted" data-role="engine-scope">' \
              '        <p className="lede muted" data-role="retire-pour-epreuve">'
pose 'Soyez cité par ChatGPT' present && mesurer 1
restaurer

# ─────── ACTE 2 : les noms restent, le marqueur de déclaration disparaît. C'est le cœur de la
# règle : nommer un moteur à venir sans dire ce qui est dû.
echo
echo '──────── ACTE 2 — les moteurs sont nommés, la déclaration de périmètre n est plus marquée'
muter "$PAGE" 'data-role="engine-scope"' 'data-role="autre-chose"'
pose 'data-role="autre-chose"' present && mesurer 2
restaurer

# ─────── ACTE 3 : la déclaration cesse de nommer ce qui EST observé.
echo
echo '──────── ACTE 3 — la déclaration ne nomme plus le moteur observé'
muter "$PAGE" 'la mesure porte sur <strong>Perplexity</strong>' \
              'la mesure porte sur <strong>un moteur</strong>'
pose 'porte sur <strong>un moteur</strong>' present && mesurer 3
restaurer

# ─────── ACTE 4 : une échéance s invite dans la déclaration. L annexe renvoie à l article 3.2 :
# une feuille de route n est pas un engagement.
echo
echo '──────── ACTE 4 — la déclaration annonce une échéance'
muter "$PAGE" 'sera constatée par une nouvelle version de cette annexe.' \
              'sera constatée bientôt par une nouvelle version de cette annexe.'
pose 'constatée bientôt' present && mesurer 4
restaurer

# ─────── ACTE 5 : restauration, et le contrat intact.
echo
echo '──────── ACTE 5 — après restauration : banc vert, contrat non touché'
# TÉMOIN QUI DISCRIMINE. Chercher « Soyez cité par » dans tout le fichier ne marche PAS : cette
# phrase est citée dans le commentaire qui explique pourquoi elle a été retirée. Mon premier témoin
# le faisait et déclarait la restauration incomplète alors qu'elle était parfaite — le banc passait
# 9/9 et le contrat était intact à l'octet. C'est la TROISIÈME fois aujourd'hui que je pose un
# témoin cherchant une chaîne dans tout un fichier où le commentaire la contient : même forme que
# le témoin de `<noscript>` ce matin. On vise donc l'ÉLÉMENT, pas la phrase.
if grep -qF 'data-role="engine-scope"' "$PAGE" \
  && grep -qF '<h1>Sachez si les IA citent votre marque' "$PAGE" \
  && ! grep -qF '<h1>Soyez cité par' "$PAGE"; then
  echo "      ✓ la page est revenue à son état d'origine"
else
  echo "      ✗ RESTAURATION INCOMPLÈTE — ne pas committer en l'état"; ECHECS=$((ECHECS + 1))
fi
if diff -q legal/offres-et-tarifs.md "$TMP/annexe.temoin" > /dev/null; then
  echo "      ✓ legal/offres-et-tarifs.md intact, à l'octet"
else
  echo "      ✗ LE CONTRAT A ÉTÉ MODIFIÉ PAR CETTE ÉPREUVE"; ECHECS=$((ECHECS + 1))
fi
pnpm build > "$TMP/b-5.log" 2>&1; echo "      build : $?"
npx vitest run "$BANC" > "$TMP/a-5.log" 2>&1
code=$?
echo "      code de sortie de vitest : $code"
grep -E "Tests +[0-9]" "$TMP/a-5.log" | tail -1 | sed 's/^/          /'
[ "$code" -eq 0 ] || { echo "      ✗ LE BANC NE PASSE PLUS"; ECHECS=$((ECHECS + 1)); }

echo
if [ "$ECHECS" -eq 0 ]; then
  echo "ÉPREUVE RÉUSSIE — 5 actes, dont l'accroche d'origine remise mot pour mot."
  exit 0
fi
echo "ÉPREUVE ÉCHOUÉE — $ECHECS acte(s) en défaut."
exit 1
