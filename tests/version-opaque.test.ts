// ÉPREUVE DE L'IDENTIFIANT DE VERSION SERVI.
//
// La décision de Marc du 26/12/2026 demande trois propriétés et une interdiction. Chacune a son
// banc, et chacune doit pouvoir rougir :
//
//   OPAQUE     rien du SHA, du dépôt ni de la branche ne doit être lisible dans l'identifiant
//   STABLE     même commit → même identifiant, quelle que soit la casse reçue
//   UNIVOQUE   deux commits distincts → deux identifiants distincts
//   RÉSOLUBLE  en interne, depuis le dépôt — éprouvé par un ALLER-RETOUR, pas par une affirmation
//   INTERDIT   le SHA complet, le nom du dépôt et le nom de branche ne sont servis nulle part
import { execFileSync } from "node:child_process";
import { readFileSync, existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { LONGUEUR_REVISION, revisionDepuisSha, revisionServie } from "@/lib/config/version-opaque";
import { resoudreRevision, commitsDuDepot } from "@/scripts/resoudre-revision";

const OUT = join(process.cwd(), "out");
const SHA_A = "ec5f288c373c94eac99b44f3f155f95c448b980a";
const SHA_B = "8af38e4c0d1e2f3a4b5c6d7e8f90a1b2c3d4e5f6";

const pages = (): string[] => {
  const pile = [OUT];
  const t: string[] = [];
  while (pile.length) {
    const d = pile.pop() as string;
    for (const e of readdirSync(d, { withFileTypes: true })) {
      const c = join(d, e.name);
      if (e.isDirectory()) pile.push(c);
      else if (e.name.endsWith(".html")) t.push(c);
    }
  }
  return t.sort();
};

describe("les trois propriétés demandées", () => {
  it("OPAQUE — l'identifiant ne laisse rien lire du SHA", () => {
    const id = revisionDepuisSha(SHA_A);
    expect(id).toHaveLength(LONGUEUR_REVISION);
    expect(id).toMatch(/^[0-9a-f]+$/);
    // Aucun fragment du SHA ne doit s'y retrouver : un préfixe tronqué serait « court », pas opaque.
    for (let n = 4; n <= 12; n += 1) {
      expect(id, `l'identifiant contient ${n} caractères du SHA`).not.toContain(SHA_A.slice(0, n));
    }
    expect(SHA_A).not.toContain(id);
  });

  it("STABLE — même commit, même identifiant, quelle que soit la casse reçue", () => {
    expect(revisionDepuisSha(SHA_A)).toBe(revisionDepuisSha(SHA_A.toUpperCase()));
    expect(revisionServie({ VERCEL_GIT_COMMIT_SHA: SHA_A })).toBe(
      revisionServie({ VERCEL_GIT_COMMIT_SHA: SHA_A.toUpperCase() }),
    );
  });

  it("UNIVOQUE — deux commits distincts donnent deux identifiants distincts", () => {
    expect(revisionDepuisSha(SHA_A)).not.toBe(revisionDepuisSha(SHA_B));
  });

  it("RÉSOLUBLE — aller-retour sur un commit RÉEL du dépôt, pas sur une constante", () => {
    // Ancré sur `git`, pas sur une valeur écrite ici : une constante comparée à elle-même
    // prouverait seulement que la fonction est déterministe.
    const sha = execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf-8" }).trim();
    const id = revisionDepuisSha(sha);
    expect(resoudreRevision(id, commitsDuDepot(false)), "l'identifiant ne se résout pas").toBe(sha);
    expect(resoudreRevision("0".repeat(LONGUEUR_REVISION), [sha]), "un identifiant inconnu doit rendre null").toBeNull();
  });
});

describe("ce que l'environnement commande", () => {
  it("rend null plutôt qu'une valeur d'attente", () => {
    expect(revisionServie({})).toBeNull();
    expect(revisionServie({ VERCEL_GIT_COMMIT_SHA: "" })).toBeNull();
    expect(revisionServie({ VERCEL_GIT_COMMIT_SHA: "HEAD" })).toBeNull();
    expect(revisionServie({ VERCEL_GIT_COMMIT_SHA: SHA_A.slice(0, 7) }), "un SHA court n'est pas un SHA").toBeNull();
    expect(revisionServie({ VERCEL_GIT_COMMIT_SHA: `${SHA_A}z` })).toBeNull();
  });

  it("rend l'identifiant quand le SHA est complet et valide", () => {
    expect(revisionServie({ VERCEL_GIT_COMMIT_SHA: SHA_A })).toBe(revisionDepuisSha(SHA_A));
  });
});

describe.skipIf(!existsSync(OUT))("ce que l'export sert, et ce qu'il ne doit jamais servir", () => {
  it("ne sert NI SHA complet, NI nom de dépôt, NI nom de branche — les trois exclus par Marc", () => {
    const interdits: ReadonlyArray<readonly [string, RegExp]> = [
      ["un SHA de commit complet", /\b[0-9a-f]{40}\b/],
      ["le nom du dépôt", /gangster-nerd|textos-site\/|VERCEL_GIT_REPO/i],
      ["un nom de branche de développement", /data-served-ref|VERCEL_GIT_COMMIT_REF|\bsite\/[a-z-]+\b/],
    ];
    for (const p of pages()) {
      const html = readFileSync(p, "utf-8");
      for (const [quoi, motif] of interdits) {
        const m = motif.exec(html);
        expect(m, `${p.slice(OUT.length)} sert ${quoi} : ${m?.[0]}`).toBeNull();
      }
    }
  });

  it("sert UN identifiant, le même sur toutes les pages", () => {
    const vus = new Map<string, number>();
    for (const p of pages()) {
      const m = /data-served-revision="([0-9a-f]+)"/.exec(readFileSync(p, "utf-8"));
      if (m) vus.set(m[1] as string, (vus.get(m[1] as string) ?? 0) + 1);
    }
    if (vus.size === 0) return; // hors déploiement : aucun SHA fourni, aucun attribut posé.
    expect([...vus.keys()], "deux pages servent des identifiants différents").toHaveLength(1);
    expect([...vus.values()][0], "des pages ne portent pas l'identifiant").toBe(pages().length);
    expect([...vus.keys()][0]).toMatch(new RegExp(`^[0-9a-f]{${LONGUEUR_REVISION}}$`));
  });
});
