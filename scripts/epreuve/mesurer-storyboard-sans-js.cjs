// Ce que voit un visiteur SANS JavaScript, dans un vrai navigateur.
//
// Pourquoi un navigateur et pas une lecture du HTML : la question est « combien d'étiquettes
// inertes sont VUES », et la réponse dépend du CSS. Une étiquette dont la règle `display` propre
// est normale mais dont l'ancêtre est masqué n'est pas vue — c'est la boîte rendue qui tranche,
// pas l'attribut. Une première version de cette mesure acceptait `display !== "none"` sur
// l'élément lui-même et comptait donc visibles des étiquettes invisibles.
//
// Pourquoi HTTP et pas `file://` : l'export Next référence ses morceaux en chemin absolu
// (`/_next/...`). En `file://` ils résolvent à la racine du disque, le JS ne charge jamais, et
// TOUTES les conditions se ressemblent — j'ai d'abord lu « figé » même avec le JS actif.
//
// Sortie : une ligne par condition, puis `ETIQUETTES_INERTES_VUES=<n>` pour la condition sans JS.
const { chromium } = require("playwright");
const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");

const OUT = path.resolve("out");
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".png": "image/png", ".ico": "image/x-icon", ".txt": "text/plain", ".xml": "application/xml" };

const serveur = http.createServer((req, res) => {
  const p = decodeURIComponent(req.url.split("?")[0]);
  let f = path.join(OUT, p);
  if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) {
    const alt = [path.join(OUT, p + ".html"), path.join(OUT, p, "index.html")].find((x) => fs.existsSync(x));
    if (alt) f = alt;
    else { res.writeHead(404); return res.end("404"); }
  }
  res.writeHead(200, { "content-type": TYPES[path.extname(f)] || "application/octet-stream" });
  fs.createReadStream(f).pipe(res);
});

const VU = (els) => els.filter((e) => e.getBoundingClientRect().height > 0).map((e) => e.textContent.trim());

async function lire(navigateur, titre, base, options) {
  const ctx = await navigateur.newContext(options);
  const page = await ctx.newPage();
  await page.goto(base + "/en", { waitUntil: "networkidle" });
  await page.waitForTimeout(400);
  const q = (s, f) => page.$$eval(s, f).catch(() => []);
  const etiquettes = await q(".value-story__steps li", VU);
  const cadres = await q(".value-story__static-frame p.value-story__label", VU);
  console.log(`  ${titre}`);
  console.log(`      étiquettes vues : ${etiquettes.length ? etiquettes.join(" · ") : "aucune"}`);
  console.log(`      cadres vus      : ${cadres.length ? cadres.join(" · ") : "aucun"}`);
  await ctx.close();
  return { etiquettes, cadres };
}

(async () => {
  await new Promise((r) => serveur.listen(0, "127.0.0.1", r));
  const base = "http://127.0.0.1:" + serveur.address().port;
  const navigateur = await chromium.launch();
  await lire(navigateur, "JS actif, mouvement normal", base, { javaScriptEnabled: true });
  const sansJs = await lire(navigateur, "JS COUPÉ", base, { javaScriptEnabled: false });
  await navigateur.close();
  serveur.close();
  // Une étiquette n'est « inerte et vue » que si elle est vue SANS que rien ne puisse l'activer.
  console.log(`ETIQUETTES_INERTES_VUES=${sansJs.etiquettes.length}`);
  console.log(`CADRES_VUS_SANS_JS=${sansJs.cadres.length}`);
})();
