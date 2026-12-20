#!/usr/bin/env tsx
// LA FRAÎCHEUR DU MANIFESTE ÉPINGLÉ — `pnpm lim:fraicheur`.
//
// Elle lit le manifeste épinglé du répertoire de travail, cherche les AUTRES épinglages présents
// dans les références de ce dépôt, et dit si l'un d'eux est plus frais. Aucun seuil en jours : le
// raisonnement est dans `lib/lim/fraicheur.ts`, et la raison courte est qu'un intervalle n'est pas
// une cadence.
//
// SORTIE NON NULLE quand un épinglage plus frais existe ici même. Un rapport qui ne peut pas
// échouer n'est pas une vérification.

import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import path from "node:path";

import { comparerFraicheur, type Epinglage } from "../lib/lim/fraicheur";

const CHEMIN = "product-manifest/textos-v0.capability-manifest.json";

function lire(contenu: string, origine: string): Epinglage | null {
  try {
    const d = JSON.parse(contenu) as Record<string, unknown>;
    const at = d.snapshotCommittedAt;
    const commit = d.snapshotCommit;
    if (typeof at !== "string" || typeof commit !== "string") return null;
    return {
      origine,
      snapshotCommit: commit,
      snapshotCommittedAt: at,
      vocabulaire: Number(d.statusVocabularyVersion ?? 0),
      entites: Array.isArray(d.entities) ? d.entities.length : 0,
    };
  } catch {
    return null;
  }
}

function refs(): string[] {
  const sortie = execFileSync("git", ["for-each-ref", "--format=%(refname:short)", "refs/remotes", "refs/heads"], {
    encoding: "utf8",
  });
  return sortie.split("\n").filter((l) => l.trim().length > 0);
}

function main(): void {
  const racine = process.cwd();
  const courant = lire(readFileSync(path.join(racine, CHEMIN), "utf8"), "répertoire de travail");
  if (courant === null) {
    console.error(`${CHEMIN} : ni snapshotCommit ni snapshotCommittedAt lisibles.`);
    process.exit(2);
  }

  const autres: Epinglage[] = [];
  for (const ref of refs()) {
    try {
      const contenu = execFileSync("git", ["show", `${ref}:${CHEMIN}`], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
      const e = lire(contenu, ref);
      if (e !== null) autres.push(e);
    } catch {
      // La référence ne porte pas ce fichier : ce n'est pas une erreur, c'est une information.
    }
  }

  const r = comparerFraicheur(courant, autres);

  console.log("FRAÎCHEUR DU MANIFESTE ÉPINGLÉ");
  console.log(`  épinglé ici : ${courant.snapshotCommit.slice(0, 9)} · ${courant.snapshotCommittedAt} · v${courant.vocabulaire} · ${courant.entites} entités`);
  console.log(`  références portant un épinglage : ${autres.length}`);
  console.log();

  switch (r.verdict) {
    case "sans_comparaison":
      console.log("  SANS COMPARAISON — un seul épinglage connu dans ce dépôt.");
      console.log("  La garde le DIT plutôt que de passer au vert faute de sujet.");
      process.exit(0);
      break;
    case "a_jour":
      console.log("  À JOUR — aucun épinglage plus frais dans ce dépôt.");
      process.exit(0);
      break;
    case "depasse_dans_le_depot": {
      const f = r.plusFrais!;
      console.error("  DÉPASSÉ — un épinglage PLUS FRAIS existe dans ce dépôt :");
      console.error(`    ${f.origine}`);
      console.error(`    ${f.snapshotCommit.slice(0, 9)} · ${f.snapshotCommittedAt} · v${f.vocabulaire} · ${f.entites} entités`);
      console.error(`    écart : ${r.ecartJours} jours · ${f.entites - courant.entites} entités de plus`);
      console.error();
      console.error("  Tout verdict calculé contre l'épinglage courant est à relire avant d'être");
      console.error("  présenté comme l'état du produit. Ce n'est pas une alerte de maintenance :");
      console.error("  c'est une mise en garde sur les CONCLUSIONS déjà tirées.");
      process.exit(1);
      break;
    }
  }
}

main();
