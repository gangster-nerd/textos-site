#!/usr/bin/env tsx
// LA MATRICE DE RÉFÉRENCE, RENDUE — `pnpm lim:matrice`.
//
// Décision de Marc du 20/12/2026 (`LIM`) : « une seule matrice de référence, maintenue à jour et
// vérifiable ». Elle n'est pas écrite à la main : elle est DÉRIVÉE, à chaque exécution, de
//   — `lib/lim/annonces.ts`, les annonces déclarées et mesurées sur l'export ;
//   — le manifeste produit ÉPINGLÉ, pour ce que chaque capacité fait réellement ;
//   — l'export lui-même, pour savoir si la phrase est toujours servie.
//
// SORTIE NON NULLE si une annonce est servie sans être autorisée, ou si une déclaration est
// périmée. Un rapport qui ne peut pas échouer n'est pas une vérification.
//
// Codes de sortie lus HORS PIPE par l'appelant : `cmd | tail` rend le code de `tail`.

import path from "node:path";
import { existsSync } from "node:fs";

import { ANNONCES } from "../lib/lim/annonces";
import { etiquetteEpinglage } from "../lib/lim/fraicheur";
import { capacitesNonCouvertes, verifierAnnonces, type ResultatAnnonce } from "../lib/lim/verifier-annonces";
import { loadPinnedManifest, PINNED_MANIFEST_PATH } from "../lib/product-manifest/manifest-schema";

const RACINE = path.resolve(process.cwd(), "out");

const LIBELLE: Record<ResultatAnnonce["verdict"], string> = {
  annoncee_et_autorisee: "OK      ",
  annoncee_et_non_autorisee: "REFUSÉE ",
  annoncee_sans_capacite: "ORPHELINE",
  declaration_perimee: "PÉRIMÉE ",
  page_absente: "SANS PAGE",
};

function main(): void {
  if (!existsSync(RACINE)) {
    console.error(
      "lim:matrice porte sur l'EXPORT et n'a RIEN mesuré : out/ est absent. Construire d'abord (`pnpm build`).",
    );
    process.exit(2);
  }
  const manifest = loadPinnedManifest(process.cwd());
  const resultats = verifierAnnonces({ annonces: ANNONCES, manifest, racineExport: RACINE });

  // L'ÉTIQUETTE DU MANIFESTE LU. Elle est calculée une fois et répétée SUR CHAQUE VERDICT, parce
  // qu'un verdict se cite seul : le 20/12/2026 j'ai présenté dix verdicts calculés contre un
  // manifeste du 2026-08-08 comme l'état du produit, et sept d'entre eux changeaient contre
  // l'épinglage du 2026-12-19 que ce dépôt portait déjà sur une branche. Un verdict qui ne dit pas
  // contre quoi il a été calculé est plus difficile à réfuter, et c'est la partie coûteuse.
  const etiquette = etiquetteEpinglage({
    snapshotCommit: manifest.snapshotCommit,
    snapshotCommittedAt: manifest.snapshotCommittedAt,
    vocabulaire: manifest.statusVocabularyVersion,
    entites: manifest.entities.length,
  });

  console.log(`MATRICE DE RÉFÉRENCE — annonces publiques confrontées au manifeste épinglé`);
  console.log(`  manifeste : ${PINNED_MANIFEST_PATH}`);
  console.log(`  épinglage : ${etiquette}`);
  console.log(`  annonces  : ${ANNONCES.length} déclarées`);
  console.log(`  NB — ces verdicts valent CONTRE CET ÉPINGLAGE. \`pnpm lim:fraicheur\` dit s'il est dépassé.`);
  console.log();

  for (const r of resultats) {
    const a = r.annonce;
    console.log(`  ${LIBELLE[r.verdict]}  ${a.page}  [${a.locale}]  surface=${a.surface}`);
    // Sur CHAQUE verdict, et non seulement là où le manifeste répond : ORPHELINE n'a pas de ligne
    // « manifeste », et c'est précisément le verdict qui a basculé entre les deux épinglages.
    console.log(`            contre   : ${etiquette}`);
    console.log(`            capacité : ${a.capabilityId ?? "(aucune au manifeste)"}`);
    if (r.publicationStatus !== null) {
      console.log(
        `            manifeste : ${r.implementationStatus} · ${r.publicationStatus} · surfaces=${(r.allowedSurfaces ?? []).join(", ")}`,
      );
    }
    console.log(`            promet   : ${a.promesse}`);
    console.log(`            phrase   : « ${a.fragment} »`);
    console.log();
  }

  const refusees = resultats.filter((r) => r.verdict === "annoncee_et_non_autorisee");
  const orphelines = resultats.filter((r) => r.verdict === "annoncee_sans_capacite");
  const perimees = resultats.filter((r) => r.verdict === "declaration_perimee");
  const sansPage = resultats.filter((r) => r.verdict === "page_absente");
  const nonCouvertes = capacitesNonCouvertes({ annonces: ANNONCES, manifest });

  console.log("  ── récapitulatif ─────────────────────────────────────────────────────────────");
  console.log(`  contre l'épinglage                 ${etiquette}`);
  console.log(`  annoncées et autorisées            ${resultats.length - refusees.length - orphelines.length - perimees.length - sansPage.length}`);
  console.log(`  annoncées et NON autorisées        ${refusees.length}`);
  console.log(`  annoncées sans capacité            ${orphelines.length}`);
  console.log(`  déclarations périmées              ${perimees.length}`);
  console.log(`  pages absentes de l'export         ${sansPage.length}`);
  console.log(`  capacités du manifeste non couvertes par une annonce : ${nonCouvertes.length}`);
  if (nonCouvertes.length > 0) console.log(`    ${nonCouvertes.join(", ")}`);
  console.log();

  // CE QUI FAIT ÉCHOUER, et ce qui ne fait que se rapporter :
  //   REFUSÉE / ORPHELINE   une promesse publique que le produit n'autorise pas. C'est la faute
  //                         que `LIM` nomme, et elle se voit en ligne.
  //   PÉRIMÉE / SANS PAGE   la matrice ne mesure plus ce qu'elle prétend. Échec aussi : une
  //                         matrice muette est pire qu'absente, parce qu'on s'y fie.
  //   non couvertes         RAPPORTÉ seulement. La matrice est incomplète par construction tant
  //                         que toutes les surfaces ne sont pas arpentées ; bloquer ici
  //                         empêcherait de la livrer par incréments.
  const echecs = refusees.length + orphelines.length + perimees.length + sansPage.length;
  if (echecs > 0) {
    console.error(`MATRICE : ${echecs} annonce(s) en défaut, contre ${etiquette}.`);
    process.exit(1);
  }
  console.log(`MATRICE : aucune annonce en défaut, contre ${etiquette}.`);
}

main();
