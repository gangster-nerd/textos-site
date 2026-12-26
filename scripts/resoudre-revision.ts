#!/usr/bin/env tsx
// RETROUVE LE COMMIT DERRIÈRE UN IDENTIFIANT PUBLIC — en interne, depuis le dépôt.
//
// La décision de Marc du 26/12/2026 demande un identifiant « permettant de retrouver EN INTERNE
// le SHA complet correspondant ». Sans cet outil, cette propriété serait une affirmation que
// personne n'a éprouvée. Avec lui, c'est un fait, et `tests/version-opaque.test.ts` le vérifie
// par un aller-retour sur un commit réel du dépôt.
//
// Il ne crée aucune infrastructure : il lit les commits avec `git rev-list` et applique la même
// dérivation que la vitrine. Rien n'est stocké, rien n'est publié, rien n'est appelé au-dehors.
//
//   npx tsx scripts/resoudre-revision.ts 80c154187f91
//   npx tsx scripts/resoudre-revision.ts 80c154187f91 --toutes-branches
import { execFileSync } from "node:child_process";
import { LONGUEUR_REVISION, revisionDepuisSha } from "../lib/config/version-opaque";

export function resoudreRevision(identifiant: string, shas: readonly string[]): string | null {
  const cible = identifiant.toLowerCase();
  for (const sha of shas) if (revisionDepuisSha(sha) === cible) return sha;
  return null;
}

export function commitsDuDepot(toutesBranches: boolean): string[] {
  const args = toutesBranches ? ["rev-list", "--all"] : ["rev-list", "HEAD"];
  return execFileSync("git", args, { encoding: "utf-8" }).split("\n").filter(Boolean);
}

if (process.argv[1] !== undefined && import.meta.url.endsWith(process.argv[1].split("/").pop() ?? "")) {
  const identifiant = process.argv[2];
  if (identifiant === undefined || !new RegExp(`^[0-9a-f]{${LONGUEUR_REVISION}}$`, "i").test(identifiant)) {
    console.error(`usage : resoudre-revision.ts <${LONGUEUR_REVISION} hexadécimaux> [--toutes-branches]`);
    process.exit(2);
  }
  const shas = commitsDuDepot(process.argv.includes("--toutes-branches"));
  const trouve = resoudreRevision(identifiant, shas);
  if (trouve === null) {
    console.error(
      `aucun commit de ce dépôt ne donne ${identifiant} (${shas.length} commits parcourus).\n` +
        "Le commit servi n'est peut-être pas dans l'historique local : `git fetch --all` puis --toutes-branches.",
    );
    process.exit(1);
  }
  console.log(trouve);
}
