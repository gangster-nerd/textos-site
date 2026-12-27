import { AccesSurDemande } from "@/components/conversion/AccesSurDemande";
import type { Metadata } from "next";
import Link from "next/link";
import { siteConfig } from "@/lib/config/site";
import { alternateLanguagesFor } from "@/lib/i18n/alternates";
import { LanguageSuggestion } from "@/components/site/LanguageSuggestion";
import { LocaleSwitcher } from "@/components/site/LocaleSwitcher";
import { buildHomepageJsonLd } from "@/lib/entity-graph";
import { CAPABILITY_REGISTRY, isMarketableOn, type CapabilityId } from "@/lib/capability-registry";
import { loadCollection } from "@/lib/content/content-loader";
import { ExampleMeasurement } from "@/components/product/ExampleMeasurement";
import { ProductProof } from "@/components/product/ProductProof";
import { ValueStory } from "@/components/product/ValueStory";
import { ContentCta } from "@/components/content/ContentCta";
import {
  assertConfiguredCtaPublishable,
  resolveCtaForSurface,
} from "@/lib/conversion/cta-resolver";
import { deliveryContext } from "@/lib/conversion/delivery-context";
import { productEntryForHero, productEntryForHomepage } from "@/lib/conversion/product-entry-context";
import { ProductEntryCta } from "@/components/conversion/ProductEntryCta";
import { HeroActions } from "@/components/conversion/HeroActions";

// Homepage : surface "homepage" (page-map.spec.md §1) → uniquement public_marketable (§3).
//
// ORDRE DE LECTURE — révisé par SITE-R1-VALUE-STORY-1. L'ordre tenait jusqu'ici : objet de mesure
// → interprétation → méthode → état du produit, l'instrument montré avant toute promesse. Il
// restait néanmoins « architecture d'abord » : la toute première chose vue après le titre était un
// panneau d'instrument (mesures, panel versionné), pas la transformation qu'il rend possible. Un
// visiteur pressé n'a que quelques secondes ; comprendre exige de voir le PROBLÈME (absence) et la
// TRANSFORMATION (publication → nouvelle mesure) avant l'appareil qui les mesure.
//
// Nouvel ordre : problème (hero) → transformation (ValueStory) → preuve/méthode (le panneau
// Authority Presence, désormais « comment ça marche » plutôt que première explication, suivi de
// ProductProof) → état du produit → CTA. Rien n'est supprimé : le panneau qui ouvrait la page
// jusqu'ici garde tout son contenu, simplement plus bas — comme preuve, pas comme introduction.
//
// LE CTA PASSE PAR LE RESOLVER, comme sur n'importe quelle page de contenu. Le registre exprime
// désormais `homepage` parmi les surfaces autorisées de `measurement_request` — mais la page ne
// décide rien : elle demande une variante et rend la décision. Les règles restent celles du
// resolver (capacité commercialisable sur la surface commerciale, claims autorisés, destination
// réelle, livraison vérifiée), et en mode `off` la résolution vaut `null` : aucun CTA n'est rendu.
//
// Aucun identifiant de claim ni de capacité n'apparaît ici : ce fichier ne nomme rien du registre,
// il l'interroge. Un test le verrouille.
// Version ANGLAISE de la page d'accueil, servie sous /en depuis le 25/11/2026 : la page d'accueil `/` est en
// français (décision de Marc). Contenu inchangé ; seul l'emplacement et le lien de langue sont nouveaux.
export const metadata: Metadata = {
  ...(siteConfig.allowIndexing
    ? { alternates: { canonical: "/en", languages: alternateLanguagesFor("/en") } }
    : {}),
};

export default function Home() {
  const jsonLd = buildHomepageJsonLd();

  const measures = (Object.keys(CAPABILITY_REGISTRY) as CapabilityId[])
    .filter((id) => isMarketableOn(CAPABILITY_REGISTRY[id], "homepage"))
    .map((id) => CAPABILITY_REGISTRY[id].label as string);

  // Titres et descriptions LUS depuis les documents publiés : une liste en dur divergerait dès la
  // première réécriture d'un titre, et le site porterait deux vérités sur son propre contenu.
  const methodology = loadCollection("methodology")
    .filter((doc) => doc.frontmatter.editorialStatus === "published")
    .map((doc) => ({
      href: doc.path,
      title: doc.frontmatter.title,
      description: doc.frontmatter.description,
    }));

  // MÊME CHEMIN QUE LES DOCUMENTS : gate éditorial d'abord, résolution ensuite. Sans l'assertion,
  // une variante approuvée mais non autorisée sur cette surface disparaîtrait EN SILENCE — le
  // resolver rend `null` sur une violation éditoriale, et rien ne distinguerait ce cas d'un mode
  // `off` légitime. Le build doit rougir.
  //
  // Les deux décisions restent distinctes : en mode `off`, l'assertion passe et la résolution vaut
  // quand même `null`. Aucun CTA n'est rendu, et ce n'est pas une erreur.
  const CTA_INTENT = "measurement_request";
  assertConfiguredCtaPublishable({ configuredVariant: CTA_INTENT, surface: "homepage" });

  const cta = resolveCtaForSurface({
    configuredVariant: CTA_INTENT,
    surface: "homepage",
    delivery: deliveryContext(),
  });

  // Entrée self-serve (ENTRY-1) : rendue seulement si le produit l'a publiée ET si l'URL de passage
  // est configurée — voir lib/conversion/product-entry.ts. Sinon rien.
  const productEntry = productEntryForHomepage();
  // Haut de page (audit CMO du 01/11 : aucune action visible avant le bas de page). Mêmes décisions,
  // copie ratifiée du registre pour la demande accompagnée : rien n'est rendu sans elles.
  const heroEntry = productEntryForHero();
  const assisted =
    cta.resolvedVariant && cta.version !== null && cta.definition?.destination
      ? {
          variant: cta.resolvedVariant,
          version: cta.version,
          href: cta.definition.destination,
          label: cta.definition.primaryLabel.en,
        }
      : null;

  return (
    <main className="wide">
      {/* JSON-LD (entity-graph.spec.md §1, schema-map.spec.md §1) — statique, dans le HTML. */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      {/* Sélecteur de langue — rendu depuis `lib/i18n/alternates`, et non écrit en dur. Le
          couple { fr: "/", en: "/en" } était recopié ici ET dans l'autre accueil, sans rien qui
          vérifie l'accord : `hreflang` pouvait annoncer aux moteurs une paire que l'autre page ne
          confirmait pas. Une seule déclaration, deux consommateurs. */}
      <div className="locale-switcher-row">
        <LocaleSwitcher locale="en" currentUrl="/en" />
      </div>

      {/* Suggestion de langue — elle PROPOSE, elle ne redirige pas. Absente de l'export :
          elle se monte côté client, parce que `navigator.languages` n'existe pas à la
          construction. Un robot voit donc exactement la page que voit un humain sans
          JavaScript, et l'éditeur du moteur déconseille explicitement la redirection sur la
          langue supposée. Le raisonnement est dans le composant. */}
      <LanguageSuggestion locale="en" currentUrl="/en" />

      <section className="hero">
        {/* HD-2 (SITE-R1-HUMAN-DECISIONS-AND-PREVIEW-1) : catégorie resserrée sur ce que le produit
            fait réellement — "for AI answer engines" nomme la surface mesurée, sans "system"
            générique. Aucune claim comparative, aucun "best/first/leading" : la seule affirmation
            est la boucle mesure → compréhension → action, et "as shown below" la rattache
            explicitement à l'illustration qui suit plutôt que d'en faire une promesse de produit
            self-serve. */}
        <p className="kicker">Authority Intelligence for AI answer engines</p>
        <h1>Measure how AI answer engines cite your brand.</h1>
        <p className="lede">
          TextOS observes what answer engines say about a market and measures a brand&rsquo;s
          authority presence &mdash; reproducibly, on a versioned query panel, with dispersion
          and completeness. <span className="muted">Not a score. A measurement.</span>
        </p>
        <p className="lede">
          It measures where a brand is absent, present or cited, helps identify which gaps
          matter, and &mdash; as shown below &mdash; turns a worthwhile gap into an
          evidence-backed draft that you review and publish.{" "}
          <span className="data-label">Beta</span>
        </p>
                {/* Même décision de Marc, même jour. L'anglais est repris MOT POUR MOT de ce que le
            produit publie déjà (`textos_about`, étape `measure`) : c'est la formulation la plus
            sûre possible, puisqu'elle est déjà éprouvée et qu'elle porte sa propre limite.
            La traduire aurait créé une seconde vérité française sur le même fait. */}
        {/* L'ANCRE DU RENVOI DE LA FAQ. `tabIndex={-1}` n'est pas décoratif : sans lui, un saut
            d'ancre déplace le défilement mais PAS le focus, et un lecteur d'écran reste où il
            était. Marc a demandé de « vérifier la compréhension et l'accessibilité du parcours » ;
            un renvoi qui fait défiler sans amener personne n'a pas rendu le service. */}
        <p className="muted" id="engine-measured-today" tabIndex={-1}>
          Perplexity is the engine measured today; others are named here only once their capture
          is verified.
        </p>
        <HeroActions locale="en" productEntry={heroEntry} assisted={assisted} />
      </section>

      <ValueStory />

      {/* LE MÊME BLOC, CÔTÉ ANGLAIS — et l'anglais est DE MOI, pas de Marc.

          Il a écrit la version française et elle seule. Celle-ci en est la traduction : elle suit
          sa structure phrase par phrase et n'ajoute rien. « hypotheses to explore » rend
          « hypothèses à explorer », « which ones match real demand » rend « lesquelles
          correspondent à une demande réelle ». Une formulation plus fluide qui dirait « find out
          what your buyers search for » promettrait une demande établie, que la version française
          refuse explicitement de promettre.

          Si Marc veut sa propre version anglaise, c'est elle qui fait foi, pas celle-ci.

          PLACÉ APRÈS `<ValueStory />`, le storyboard illustratif de cette page — même point de
          lecture que côté français, où le bloc suit « exemple illustratif, pas une exécution
          réelle ». Les deux pages n'ont pas la même structure ; elles ont le même moment.

          Aucun CTA ici non plus, pour les deux raisons écrites côté français. */}
      <h2>What questions are your future customers asking AI?</h2>
      <p>
        Your site already holds clues about the questions your buyers ask. A first pass with your AI
        assistant can surface six to ten hypotheses to explore.
      </p>
      <p>
        TextOS then helps you check which ones match real demand, measure your visibility, and
        identify the content to create or improve.
      </p>

      <h2>How it works</h2>
      <section className="hero__panel" aria-label="What a measurement looks like">
        <ExampleMeasurement />
      </section>

      <h2>How to read it</h2>
      <ul className="measures">
        <li>
          <span className="data-label">Union</span>
          <span>
            Total Authority Presence is the <strong>union</strong> of direct and indirect presence
            &mdash; never their sum. A brand cited directly <em>and</em> mentioned through a source
            is counted once.
          </span>
        </li>
        <li>
          <span className="data-label">Not zero</span>
          <span>
            When a signal is <strong>not observable</strong> with a given method, it is reported as
            such. Reporting it as zero would claim an absence that was never measured.
          </span>
        </li>
        <li>
          <span className="data-label">Panel</span>
          <span>
            Every measure is bound to a <strong>versioned query panel</strong>. Change the panel and
            you change the instrument &mdash; results are comparable only within the same version.
          </span>
        </li>
      </ul>

      {/* PRODUCT PROOF — inséré ICI, au moment précis où le visiteur vient de comprendre ce que la
          mesure dit, et où la question suivante devient « sur quoi repose-t-elle ? ». Le mettre en
          fin de page l'aurait transformé en annexe technique ; le mettre avant « How to read it »
          aurait montré la matière avant d'avoir donné la grille de lecture. */}
      <h2>What a measurement is made of</h2>
      <p>
        The panel above reports three measures. Underneath them are individual observations &mdash;
        one answer at a time, each kept with the sources it cited and the instrument that produced
        it. That is what makes a measure re-examinable rather than merely reported.
      </p>

      <section className="hero__panel" aria-label="What an observation is made of">
        <ProductProof />
      </section>

      <h2>What TextOS measures today</h2>
      <ul className="measures">
        {measures.map((label) => (
          <li key={label}>
            <span>{label}</span>
          </li>
        ))}
      </ul>

      <h2>Methodology</h2>
      <ul className="cards">
        {methodology.map((page) => (
          <li key={page.href} className="card">
            <h3>
              <Link href={page.href}>{page.title}</Link>
            </h3>
            <p>{page.description}</p>
          </li>
        ))}
      </ul>

      <div className="note">
        <strong>Where the product stands.</strong> TextOS is in active development. This site
        publishes only what is measured and validated &mdash; every public statement is bound to a
        declared capability and to the evidence behind it. Nothing here describes a feature that is
        not measured.{" "}
        {/* LA RÉSERVE QUE LE FRANÇAIS PORTE ET QUE L'ANGLAIS TAISAIT.

            Mesuré sur la production le 25/12/2026, dans les DEUX graphies : accueil français
            « bêta » ×3, accueil anglais 0 et 0. Le critère d'`ACQ10-13` dit « sur les deux
            vitrines ».

            Et l'écart n'est pas qu'un mot manquant. L'accueil français étiquette « Bêta » ses
            étapes « Agir » et « Publier » ; l'accueil anglais n'a pas ces étapes, mais son
            chapeau affirme la même capacité — « turns a worthwhile gap into an evidence-backed
            draft that you review and publish » — HORS du bloc déclaré « Illustrative workflow ».
            Un lecteur anglophone recevait donc la capacité sans la réserve.

            CE QUI EST ÉCRIT ICI NE S'INVENTE PAS. C'est le régime de l'article 3.3 des CGV —
            « fournie en l'état, sans engagement de disponibilité ni de maintien ; TextOS peut la
            modifier ou la retirer à tout moment » — et de l'annexe, qui ajoute qu'aucune ligne de
            la grille tarifaire ne porte sur une fonction bêta. Rien de plus, aucune date.

            Et la phrase française n'est pas traduite telle quelle : elle dit « les fonctions en
            bêta sont signalées comme telles », ce qui serait FAUX ici — cette page ne porte aucune
            étiquette à signaler. Elle nomme donc la fonction concernée au lieu de promettre un
            étiquetage qui n'existe pas. */}
        {/* CETTE PHRASE DÉFINIT L'ÉTIQUETTE POSÉE DANS LE HÉROS. Les deux se tiennent : une
            étiquette « Beta » sans définition ne dirait pas ce qu'elle restreint, et une
            définition à 130 lignes de la promesse arrive trop tard pour celui qui ne lit que
            le haut. C'est l'écart que la parité avec le français demandait de fermer. */}
        Drafting and publishing are beta features: they are provided as is, may change or be
        withdrawn, and no plan in the pricing grid covers them.
      </div>

      {/* Variante RÉSOLUE, jamais celle demandée : la page rend une décision, elle ne la prend pas. */}
      <ContentCta variant={cta.resolvedVariant} contentId="homepage" position="end" locale="en" />
      <ProductEntryCta decision={productEntry} locale="en" />
      <AccesSurDemande locale="en" />

      <p style={{ marginTop: "var(--space-8)" }}>
        <Link href="/faq">Questions about how TextOS measures &rarr;</Link>
      </p>

      {/* AUCUN ÉLÉMENT DE CONNEXION. « Se connecter (bientôt) » a été retiré : il était en français
          sur un site anglais, il ne passait par aucun registre, et surtout il annonçait un accès
          qui n'existe pas — ni login, ni authentification, ni destination produit. C'est
          exactement le faux chrome applicatif que la règle « app-shaped, not app-fake » interdit.
          Rien ne le remplace : ni « Log in », ni « Coming soon », ni « Open TextOS ». Un accès
          s'affiche le jour où il existe : c'est `ProductEntryCta` ci-dessus, rendu seulement quand le
          produit a publié l'entrée self-serve et que l'URL de passage `/auth/start` est configurée.

          Pas de second `<footer>` ici : le pied de page global (`SiteFooter`, monté par le
          layout racine) clôt désormais toutes les pages, et la disclosure "produit en
          développement actif" était déjà portée par le bloc `.note` ci-dessus — la répéter ici
          aurait affiché deux fois la même phrase, dans deux landmarks `footer` empilés. */}
    </main>
  );
}
