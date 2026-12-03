#!/usr/bin/env tsx
// ATTESTATION NAVIGATEUR de la suggestion de langue — sur l'export réel, dans un vrai navigateur.
//
// POURQUOI ELLE NE PEUT PAS ÊTRE UN TEST ORDINAIRE. La suggestion se monte depuis
// `navigator.languages`, qui n'existe pas à la construction : le site est en `output: "export"`,
// son HTML est produit une fois pour tous les visiteurs. Elle est donc ABSENTE du fichier exporté
// — ce qui est juste, un robot voit la même page qu'un humain sans JavaScript — et ne peut être
// mesurée ni sur une chaîne de source, ni sur `out/*.html`. Seulement dans un navigateur. C'est la
// règle de D1 appliquée à une capacité client : on mesure le rendu, jamais la source.
//
// CE QU'ELLE VÉRIFIE, et le point central est le dernier :
//   1. un navigateur anglais sur `/` (page française avec contrepartie) voit la suggestion, EN
//      ANGLAIS, pointant vers `/en` ;
//   2. réciproquement, un navigateur français sur `/en` la voit en français vers `/` ;
//   3. quand la langue préférée est DÉJÀ celle de la page, rien ne s'affiche ;
//   4. une langue non publiée (`de`) ne produit AUCUN verdict — pas un repli déguisé ;
//   5. une page sans contrepartie (`/legal`) ne propose rien, même au bon navigateur ;
//   6. **dans TOUS les cas, l'URL demandée est l'URL finale.** Aucune redirection. C'est l'exigence
//      que l'état de l'art impose (Google Search Central : « avoid automatically redirecting users
//      from one language version of a site to a different language version » ; et Googlebot
//      n'envoie pas `Accept-Language`, donc un site qui redirige dessus peut ne jamais lui montrer
//      l'autre version).
//
// Convention du dépôt : `scripts/pr21-real-mobile-cert.ts`, tsx + Playwright, lancé à la main,
// sortie non nulle en cas d'échec. Une divergence assumée : ce script porte SON serveur statique
// au lieu d'en exiger un sur un port fixe — une attestation qui dépend d'un préalable non vérifié
// mesure le préalable autant que la chose.
//
// HORS CI, et c'est délibéré : `playwright` est déjà une dépendance du dépôt (package.json), mais
// la CI n'installe aucun navigateur. L'y brancher est une décision de chaîne, avec son coût
// d'installation — elle n'est pas prise ici.

import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { chromium } from "playwright";

const OUT = path.resolve("out");
if (!fs.existsSync(OUT)) {
  console.error("verify:i18n-browser exige l'export : lancez `pnpm build` d'abord.");
  process.exit(2);
}

/** Mappage des URL propres, tel qu'un hébergeur statique sert cet export : `/en` → `out/en.html`. */
const TYPES: Record<string, string> = {
  ".js": "text/javascript", ".css": "text/css", ".json": "application/json",
  ".svg": "image/svg+xml", ".woff2": "font/woff2", ".png": "image/png", ".ico": "image/x-icon",
};
const server = http.createServer((req, res) => {
  const url = decodeURIComponent((req.url ?? "/").split("?")[0]);
  const relative = url.replace(/^\//, "");
  const candidates = url === "/" ? ["index.html"] : [`${relative}.html`, path.join(relative, "index.html"), relative];
  for (const candidate of candidates) {
    const file = path.join(OUT, candidate);
    if (!file.startsWith(OUT) || !fs.existsSync(file) || !fs.statSync(file).isFile()) continue;
    const ext = path.extname(file);
    res.writeHead(200, { "content-type": TYPES[ext] ?? "text/html; charset=utf-8" });
    res.end(fs.readFileSync(file));
    return;
  }
  res.writeHead(404, { "content-type": "text/html; charset=utf-8" });
  res.end(fs.existsSync(path.join(OUT, "404.html")) ? fs.readFileSync(path.join(OUT, "404.html")) : "404");
});

interface Cas {
  nom: string;
  locale: string;
  chemin: string;
  attendu: boolean;
  texte?: string;
  lien?: string;
}

const CAS: readonly Cas[] = [
  { nom: "navigateur ANGLAIS sur / (page fr, contrepartie existe)", locale: "en-GB", chemin: "/", attendu: true, texte: "This page is also available in English.", lien: "/en" },
  { nom: "navigateur FRANÇAIS sur /en (page en, contrepartie existe)", locale: "fr-FR", chemin: "/en", attendu: true, texte: "Cette page existe aussi en français.", lien: "/" },
  { nom: "navigateur FRANÇAIS sur / (déjà la bonne langue)", locale: "fr-FR", chemin: "/", attendu: false },
  { nom: "navigateur ANGLAIS sur /en (déjà la bonne langue)", locale: "en-GB", chemin: "/en", attendu: false },
  { nom: "navigateur ALLEMAND sur / (aucune langue publiée annoncée)", locale: "de-DE", chemin: "/", attendu: false },
  { nom: "navigateur ANGLAIS sur /legal (AUCUNE contrepartie)", locale: "en-GB", chemin: "/legal", attendu: false },
];

async function main(): Promise<void> {
  const port = await new Promise<number>((resolve) => {
    server.listen(0, () => resolve((server.address() as { port: number }).port));
  });
  const base = `http://127.0.0.1:${port}`;
  const browser = await chromium.launch();
  let echecs = 0;

  for (const cas of CAS) {
    const context = await browser.newContext({ locale: cas.locale });
    const page = await context.newPage();
    await page.goto(base + cas.chemin, { waitUntil: "networkidle" });
    const vu = await page.evaluate(() => ({
      langues: [...navigator.languages],
      lang: document.documentElement.lang,
      suggestion: document.querySelector(".language-suggestion")?.textContent?.trim() ?? null,
      href: document.querySelector(".language-suggestion a")?.getAttribute("href") ?? null,
      url: location.pathname,
    }));

    const problemes: string[] = [];
    // L'exigence centrale, vérifiée sur CHAQUE cas et non sur un seul : aucune redirection.
    if (vu.url !== cas.chemin) problemes.push(`REDIRIGÉ : ${cas.chemin} → ${vu.url}`);
    if (cas.attendu) {
      if (vu.suggestion === null) problemes.push("suggestion ABSENTE alors qu'attendue");
      else if (cas.texte !== undefined && !vu.suggestion.includes(cas.texte))
        problemes.push(`texte inattendu : ${JSON.stringify(vu.suggestion)}`);
      if (vu.href !== cas.lien) problemes.push(`lien ${JSON.stringify(vu.href)} au lieu de ${cas.lien}`);
    } else if (vu.suggestion !== null) {
      problemes.push(`suggestion PRÉSENTE alors qu'elle ne devrait pas : ${JSON.stringify(vu.suggestion)}`);
    }

    if (problemes.length > 0) echecs += 1;
    console.log(`${problemes.length > 0 ? "✗" : "✓"} ${cas.nom}`);
    console.log(`    navigator.languages=${JSON.stringify(vu.langues)} · <html lang>=${vu.lang} · url=${vu.url}`);
    console.log(`    suggestion=${JSON.stringify(vu.suggestion)} · lien=${JSON.stringify(vu.href)}`);
    for (const probleme of problemes) console.log(`    ⚠ ${probleme}`);
    await context.close();
  }

  await browser.close();
  server.close();
  console.log(`\n${CAS.length - echecs}/${CAS.length} cas conformes`);
  process.exit(echecs === 0 ? 0 : 1);
}

void main();
