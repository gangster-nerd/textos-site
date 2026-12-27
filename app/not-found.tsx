import { insightsMontrable } from "@/lib/content/insights-visibles";
import { accueilDeLaLocale } from "@/lib/i18n/alternates";
import Link from "next/link";
import type { Metadata } from "next";
import { GeistMono } from "geist/font/mono";
import { GeistSans } from "geist/font/sans";

import { SiteDocument } from "@/components/site/SiteDocument";
import { rootMetadata } from "@/lib/config/root-metadata";
import { DEFAULT_CONTENT_LOCALE } from "@/lib/i18n/locales";
import "./globals.css";

/**
 * La langue du 404 global : celle par défaut du site, dérivée de la mesure du corpus publié
 * (`DEFAULT_CONTENT_LOCALE`). Une seule constante pour le document rendu ET sa métadonnée.
 */
const NOT_FOUND_LOCALE = DEFAULT_CONTENT_LOCALE;

// Page d'erreur statique — `output: "export"` (INV-1) exige que même l'état d'erreur se rende
// sans appel runtime. Pas de message inventé, une seule destination : revenir au contenu réel.
//
// ─── LA PROPRIÉTÉ STRUCTURELLE DE CE FICHIER, À LIRE AVANT D'Y TOUCHER ─────────────────────────
//
//   CE FICHIER N'A AUCUN LAYOUT PARENT. TOUT CE QU'UN LAYOUT RACINE FOURNIT, IL NE L'A PAS.
//
// Depuis que chaque locale a sa racine documentaire (`app/(fr)/layout.tsx`, `app/(en)/layout.tsx`),
// il n'y a plus de `app/layout.tsx` — Next.js l'interdit quand il existe plusieurs racines. Et le
// 404 GLOBAL ne peut appartenir à aucune d'elles : l'App Router ne sait pas à quelle langue
// rattacher une URL qui ne correspond à aucune route.
//
// Ce n'est donc pas une liste de bogues à corriger un par un. C'est une propriété, et elle a déjà
// produit TROIS incidents distincts, chacun trouvé par la mesure et non par la relecture :
//
//   1. `<html lang>` absent          → cette page rend sa propre coquille (`SiteDocument`) ;
//   2. `og:locale` absent            → elle reprend `rootMetadata` ;
//   3. gabarit de titre et           → le suffixe est écrit EN TOUTES LETTRES : `title.template`
//      `og:description` absents         ne s'applique qu'aux segments ENFANTS d'un layout, donc un
//                                       gabarit non hérité ne se répare pas par un gabarit.
//
// LA QUATRIÈME ARRIVERA. Toute propriété qu'un layout racine fournira désormais manquera ici, en
// silence. C'est pourquoi la parade n'est pas ce commentaire mais un test comparatif :
// `tests/html-lang.test.tsx` vérifie que la surface de métadonnées de `out/404.html` ne manque
// AUCUNE clé présente sur une page servie par un layout racine. Il attrapera la suivante sans que
// personne ait à y penser.
// ───────────────────────────────────────────────────────────────────────────────────────────────
// Les métadonnées de la racine sont REPRISES, puis spécialisées.
//
// Sans ce `...`, cette page perdait silencieusement ce que `app/layout.tsx` lui donnait avant la
// restructuration — mesuré en comparant l'export de production à celui de la branche :
//
//   <title>          « Page not found | TextOS »  →  « Page not found »     (suffixe perdu)
//   og:description   présente                     →  ABSENTE
//
// Le 404 global vit hors de tout groupe de locale : AUCUN layout racine ne le couvre, donc rien
// ne lui transmet ni le gabarit de titre, ni `og:description`, ni `og:locale`. C'est le même angle
// mort que celui qui lui faisait perdre son `<html lang>`, sur d'autres propriétés — et je ne l'ai
// vu qu'en comparant les deux exports, pas en relisant le fichier.
//
// `title` porte le suffixe EN TOUTES LETTRES : `title.template` ne s'applique qu'aux segments
// ENFANTS d'un layout, et cette page n'a pas de parent. Le gabarit ne peut donc pas la servir.
//
// MAIS CE FICHIER SERT DEUX SITUATIONS, et le raisonnement ci-dessus n'en décrit qu'une. Il fournit
// aussi les métadonnées de `notFound()` appelé depuis une route qui, ELLE, a un layout parent —
// `app/(en)/insights/[slug]` et `app/(en)/insights/topic/[slug]`. Là, le gabarit s'applique, et le
// suffixe écrit en dur se retrouve ajouté une seconde fois.
//
// MESURÉ le 11/12/2026, build de `main` @ `13c462f` :
//
//   out/404.html                              « Page not found | TextOS »          correct
//   out/insights/topic/product-doctrine.html  « Page not found | TextOS | TextOS » et huit autres
//
// Le suffixe en dur était donc juste pour le cas sans parent et faux pour les neuf cas avec parent.
// La condition testée n'était pas celle qui comptait.
//
// `{ absolute }` ne TESTE pas cette condition, il en SUPPRIME la dépendance : la valeur vaut telle
// quelle, avec parent comme sans. Le mécanisme est déjà employé dans le dépôt pour la page
// d'accueil française, dont le titre nomme la marque lui-même (`app/(fr)/page.tsx`).
export const metadata: Metadata = {
  ...rootMetadata(NOT_FOUND_LOCALE),
  title: { absolute: "Page not found | TextOS" },
  robots: { index: false, follow: false },
};

export default function NotFound() {
  return (
    <SiteDocument locale={NOT_FOUND_LOCALE} className={`${GeistSans.variable} ${GeistMono.variable}`}>
      <main>
        <h1>Page not found</h1>
        <p>The page you requested does not exist.</p>
        <p>
          <Link href={accueilDeLaLocale("en")}>Return to the homepage</Link>
          {insightsMontrable() ? (
            <>
              , browse <Link href="/insights">Insights</Link>,
            </>
          ) : null}{" "}
          or read the{" "}
          <Link href="/faq">FAQ</Link>.
        </p>
      </main>
    </SiteDocument>
  );
}
