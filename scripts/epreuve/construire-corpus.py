#!/usr/bin/env python3
# CONSTRUCTION DU CORPUS D'EPREUVE (non commise) — un role par slug, chaque motif
# d'ineligibilite nomme depuis le code qui le produit.
#
#   mode A (defaut)      : 1 page eligible + 11 ineligibles, motifs qui LAISSENT construire
#   mode A + --temoin-negatif : idem, mais le brouillon temoin devient publiable
#   mode B --portes-de-surface : les deux motifs qui font REFUSER LA CONSTRUCTION elle-meme
#
# N'ecrit que dans content/managed-corpus/ et content/insights/ ; l'appelant restaure.
import io, json, os, sys, pathlib

CORPUS = pathlib.Path("content/managed-corpus")
MD = pathlib.Path("content/insights")

SHA_MAIN = "a0efa146a8691938b624c156d99f4663f6f92218"       # content/certified-lineage.json
SHA_INCONNU = "0000000000000000000000000000000000000000"    # absent de la lignee T0

temoin_negatif = "--temoin-negatif" in sys.argv
mode_surface = "--portes-de-surface" in sys.argv

def charger(slug): return json.load(io.open(CORPUS / f"{slug}.json", encoding="utf-8"))
def ecrire(slug, d):
    io.open(CORPUS / f"{slug}.json", "w", encoding="utf-8").write(
        json.dumps(d, ensure_ascii=False, indent=2) + "\n")

def publiable(slug):
    """Tout ce qu'il faut pour franchir PUBLICATION_PASS — et rien de plus."""
    d = charger(slug)
    d["truth"]["publicationStatus"] = "published"
    d["seo"]["indexingIntent"] = "index"
    d["provenance"]["sourceSha"] = SHA_MAIN
    d["provenance"]["sourceAuthority"] = "CERTIFIED_MAIN"
    if d["lifecycle"].get("firstPublishedAt") is None:
        d["lifecycle"]["firstPublishedAt"] = d["lifecycle"]["publishedAt"]
    return d

roles = []
def role(slug, attendu, motif): roles.append((slug, attendu, motif))

if mode_surface:
    # ── MODE B : les deux motifs dont la consequence n'est pas « absent du sitemap »
    #            mais « la construction du site REFUSE ». Mesure a part, exprès.
    d = publiable("three-measures-never-one-score")
    d["truth"]["allowedSurfaces"] = ["native"]      # SurfaceKind = reference | native
    ecrire("three-measures-never-one-score", d)
    role("three-measures-never-one-score", "CONSTRUCTION REFUSEE",
         "surface-not-allowed — SurfaceNotAllowedError (allowedSurfaces sans « reference »)")

    d = publiable("three-dimensions-authority-presence")
    d["provenance"]["sourceSha"] = SHA_INCONNU
    ecrire("three-dimensions-authority-presence", d)
    role("three-dimensions-authority-presence", "CONSTRUCTION REFUSEE",
         "source-authority-uncertified — UncertifiedProvenanceError (sha absent de la lignee T0)")
else:
    # ── 1. LE TEMOIN POSITIF : une page qui DOIT figurer au sitemap
    ecrire("observatory-not-cms", publiable("observatory-not-cms"))
    role("observatory-not-cms", "present", "ELIGIBLE — les quatre portes concluent")

    # ── 2. brouillon INTACT, ou rendu publiable pour le temoin negatif
    if temoin_negatif:
        ecrire("truthcheck-unmovable-gate", publiable("truthcheck-unmovable-gate"))
        role("truthcheck-unmovable-gate", "present", "TEMOIN NEGATIF — le brouillon est devenu publiable")
    else:
        role("truthcheck-unmovable-gate", "absent",
             "publication-status-not-publishable + non-git-provenance-not-authorized (brouillon intact)")

    # ── 3. autorite declaree != autorite resolue par T0
    d = publiable("opportunity-brief-deterministic")
    d["provenance"]["sourceAuthority"] = "CERTIFIED_CANDIDATE"   # T0 dit CERTIFIED_MAIN pour ce sha
    ecrire("opportunity-brief-deterministic", d)
    role("opportunity-brief-deterministic", "absent",
         "source-authority-mismatch (declaree CERTIFIED_CANDIDATE, T0 resout CERTIFIED_MAIN)")

    # ── 4. fidelite NON MESUREE : la source qui fait foi n'est pas sur le disque
    ecrire("observation-not-optimization", publiable("observation-not-optimization"))
    src = MD / "observation-not-optimization.md"
    if src.exists(): os.rename(src, MD / "observation-not-optimization.md.retire-par-l-epreuve")
    role("observation-not-optimization", "absent",
         "fidelity-pass-failed / fidelity-not-measured (Markdown de reference retire du disque)")

    # ── 5. fidelite MESUREE ET ECHOUEE : la source dit autre chose que le document
    ecrire("north-star-brief-acceptance", publiable("north-star-brief-acceptance"))
    p = MD / "north-star-brief-acceptance.md"
    io.open(p, "a", encoding="utf-8").write(
        "\n\nUne phrase que le document compile ne contient pas, ajoutee par l'epreuve.\n")
    role("north-star-brief-acceptance", "absent",
         "fidelity-pass-failed / checked-in-body-does-not-match-recompiled (Markdown altere)")

    # ── 6. CONTENT_PASS : regle editoriale textos.article@1
    d = publiable("brief-to-decision-economics")
    d["truth"]["claimIds"] = []
    ecrire("brief-to-decision-economics", d)
    role("brief-to-decision-economics", "absent",
         "content-pass-failed / textos.article.claims-and-evidence (truth.claimIds vide)")

    # ── 7. « EXCLU » : publiable, mais l'auteur demande noindex. A MESURER, pas a supposer.
    d = publiable("graduated-publication")
    d["seo"]["indexingIntent"] = "noindex"
    ecrire("graduated-publication", d)
    role("graduated-publication", "A MESURER",
         "publiable aux quatre portes mais seo.indexingIntent=noindex : la conjonction le lit-elle ?")

    # ── 8-12. brouillons intacts : le corpus n'est pas entierement fabrique
    for slug in ("agent-protocol-immutable-frontiers", "authority-intelligence-not-ai-seo",
                 "no-affirmation-without-evidence", "three-measures-never-one-score",
                 "three-dimensions-authority-presence"):
        role(slug, "absent", "publication-status-not-publishable (brouillon intact)")

print(f"{'SLUG':40} {'ATTENDU':22} MOTIF NOMME DEPUIS LE CODE")
for slug, attendu, motif in sorted(roles):
    print(f"{slug:40} {attendu:22} {motif}")
io.open(os.environ.get("EPREUVE_ROLES", "epreuve-roles.json"), "w", encoding="utf-8").write(
    json.dumps(roles, ensure_ascii=False))
