import { AccesSurDemande } from "@/components/conversion/AccesSurDemande";
import type { Metadata } from "next";
import Link from "next/link";
import { buildHomepageJsonLd } from "@/lib/entity-graph";
import { CAPABILITY_REGISTRY, isMarketableOn, type CapabilityId } from "@/lib/capability-registry";
import { siteConfig } from "@/lib/config/site";
import { alternateLanguagesFor } from "@/lib/i18n/alternates";
import { LanguageSuggestion } from "@/components/site/LanguageSuggestion";
import { LocaleSwitcher } from "@/components/site/LocaleSwitcher";
import { loadCollection } from "@/lib/content/content-loader";
import { frCapabilityLabel } from "@/lib/i18n/fr-homepage";
import { ContentCta } from "@/components/content/ContentCta";
import {
  assertConfiguredCtaPublishable,
  resolveCtaForSurface,
} from "@/lib/conversion/cta-resolver";
import { deliveryContext } from "@/lib/conversion/delivery-context";
import { productEntryForHero, productEntryForHomepage } from "@/lib/conversion/product-entry-context";
import { ProductEntryCta } from "@/components/conversion/ProductEntryCta";
import { HeroActions } from "@/components/conversion/HeroActions";

// Page d'accueil FRANÇAISE (décision de Marc du 25/11/2026 : « go pour le haut de page et la version
// française »). La version anglaise, inchangée, vit sous /en.
//
// ORDRE DE LECTURE : le résultat d'abord, l'instrument ensuite. Haut de page (ce que le client obtient) → trois
// piliers → comment ça marche (récit illustratif, même nuance de causalité que la version anglaise) → pourquoi
// nos chiffres tiennent (la doctrine de mesure, argument de confiance) → ce qui est mesuré aujourd'hui → état du
// produit → CTA.
//
// Vérité publique :
//   - la mesure est `public_marketable` : dite sans réserve ;
//   - la rédaction d'un brouillon sourcé relu et publié par le client est déjà dite par la version anglaise
//     (récit illustratif) : reprise avec la même réserve ;
//   - le dépôt du brouillon dans WordPress est `public_beta` dans le manifeste produit : il porte le label
//     « Bêta », jamais de date de disponibilité ;
//   - aucune comparaison nommée, aucun « meilleur / premier », aucune garantie de citation.
//
// Le CTA passe par le resolver, exactement comme la version anglaise.
export const metadata: Metadata = {
  title: { absolute: "TextOS — GEO : la visibilité de votre marque dans les réponses des IA" },
  description:
    "TextOS mesure où votre marque est absente, présente ou citée dans les réponses des IA, propose la page à créer ou à améliorer, et rédige un brouillon sourcé que vous approuvez. Sur preuves, pas sur promesses.",
  openGraph: {
    title: "TextOS — GEO : la visibilité de votre marque dans les réponses des IA",
    description:
      "Mesurer sans chiffre inventé, agir sur preuves, publier après votre approbation.",
    locale: "fr_FR",
  },
  ...(siteConfig.allowIndexing
    ? { alternates: { canonical: "/", languages: alternateLanguagesFor("/") } }
    : {}),
};

export default function Accueil() {
  const jsonLd = buildHomepageJsonLd();

  const measures = (Object.keys(CAPABILITY_REGISTRY) as CapabilityId[])
    .filter((id) => isMarketableOn(CAPABILITY_REGISTRY[id], "homepage"))
    .map((id) => frCapabilityLabel(id, CAPABILITY_REGISTRY[id].label as string));

  // Titres lus depuis les documents publiés (en anglais) : une liste en dur divergerait.
  const methodology = loadCollection("methodology")
    .filter((doc) => doc.frontmatter.editorialStatus === "published")
    .map((doc) => ({
      href: doc.path,
      title: doc.frontmatter.title,
      description: doc.frontmatter.description,
    }));

  const CTA_INTENT = "measurement_request";
  assertConfiguredCtaPublishable({ configuredVariant: CTA_INTENT, surface: "homepage" });

  const cta = resolveCtaForSurface({
    configuredVariant: CTA_INTENT,
    surface: "homepage",
    delivery: deliveryContext(),
  });

  const productEntry = productEntryForHomepage();
  const heroEntry = productEntryForHero();
  const assisted =
    cta.resolvedVariant && cta.version !== null && cta.definition?.destination
      ? {
          variant: cta.resolvedVariant,
          version: cta.version,
          href: cta.definition.destination,
          // La page française prend le libellé français. C'est la langue de la PAGE qui décide,
          // jamais celle du registre : le registre porte les deux, la page en choisit une.
          label: cta.definition.primaryLabel.fr,
        }
      : null;

  // `lang="fr"` RETIRÉ du `<main>` : il est désormais déclaré sur `<html>` par
  // `app/(fr)/layout.tsx`, donc il couvre le document ENTIER — en-tête, lien d'évitement et pied
  // de page compris — et non le seul sous-arbre du `<main>`. Le garder ici ne corrigerait rien et
  // redonnerait prise au garde-fou de chaîne de source qui a été remplacé
  // (cf. tests/html-lang.test.tsx).
  return (
    <main className="wide">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      {/* Sélecteur de langue — rendu depuis `lib/i18n/alternates`, et non écrit en dur. Le
          couple { fr: "/", en: "/en" } était recopié ici ET dans l'autre accueil, sans rien qui
          vérifie l'accord : `hreflang` pouvait annoncer aux moteurs une paire que l'autre page ne
          confirmait pas. Une seule déclaration, deux consommateurs. */}
      <div className="locale-switcher-row">
        <LocaleSwitcher locale="fr" currentUrl="/" />
      </div>

      {/* Suggestion de langue — elle PROPOSE, elle ne redirige pas. Absente de l'export :
          elle se monte côté client, parce que `navigator.languages` n'existe pas à la
          construction. Un robot voit donc exactement la page que voit un humain sans
          JavaScript, et l'éditeur du moteur déconseille explicitement la redirection sur la
          langue supposée. Le raisonnement est dans le composant. */}
      <LanguageSuggestion locale="fr" currentUrl="/" />

      <section className="hero">
        <p className="kicker">GEO &mdash; la visibilité de votre marque dans les réponses des IA</p>
        {/* Décision de Marc du 19/12 : « Corriger le titre ». Les trois moteurs nommés ici
            promettaient ce que l'annexe ne doit pas : `legal/offres-et-tarifs` §3 ne porte
            aujourd'hui que Perplexity — ChatGPT et les Aperçus IA de Google y sont déclarés non
            raccordés — et les CGV art. 3.2 disent « seul ce qui y figure est dû ». C'est le titre
            qui redescend, pas l'annexe qui rétrécit : elle porte la vision cible, par décision de
            Marc du 12/12. Le verbe « Soyez cité » est, lui, une décision de Marc non rouverte
            (docs/verification/libelle-offres-20261212/README.md:120) : il reste.
            La page anglaise ne nomme aucun moteur et n'a pas été prise en défaut. */}
        <h1>Soyez cité dans les réponses des IA. Sur preuves, pas sur promesses.</h1>
        <p className="lede">
          TextOS mesure où votre marque est absente, présente ou citée, propose la page à créer ou à
          améliorer, et rédige un brouillon sourcé. Vous l&rsquo;approuvez. Puis TextOS remesure.
        </p>
                {/* GO de Marc du 22/12 : « la formulation doit être strictement conforme aux capacités
            effectivement disponibles […] Perplexity demeure le seul moteur dont la couverture
            commerciale est actuellement établie ».

            CETTE PHRASE N'AJOUTE AUCUNE PROMESSE, elle en retire une. L'annexe des offres,
            `legal/offres-et-tarifs` §3, est DÉJÀ servie publiquement et dit « Ce qui est dû
            aujourd'hui porte donc sur Perplexity », ChatGPT et les Aperçus IA de Google y étant
            déclarés non raccordés. Le produit le dit de son côté. La vitrine était le seul des
            trois à se taire, et son silence — « les réponses des IA », au pluriel — laissait
            entendre une étendue que ni le contrat ni le produit ne portent.

            La décision du 19/12 avait retiré TROIS moteurs qui sur-promettaient. Elle n'a jamais
            tranché qu'il fallait n'en nommer aucun : c'est le titre qui redescendait, pas
            l'information qui devait disparaître.

            La seconde phrase est la limite, et elle vient du produit mot pour mot : nommer un
            moteur de plus suppose que sa capture soit vérifiée, pas qu'elle soit prévue. */}
        <p className="muted">
          Perplexity est le moteur mesuré aujourd&rsquo;hui. Les autres ne seront nommés
          qu&rsquo;une fois leur capture vérifiée.
        </p>
        <HeroActions locale="fr" productEntry={heroEntry} assisted={assisted} />
      </section>

      <ul className="measures" aria-label="Les trois temps de TextOS">
        <li>
          <span className="data-label">Mesurer</span>
          <span>
            Où votre marque est absente, présente ou citée, question par question, sur un panel de
            questions versionné. <strong>Aucun chiffre inventé</strong> : ce qui n&rsquo;est pas
            observable est dit tel quel, jamais transformé en zéro.
          </span>
        </li>
        <li>
          <span className="data-label">Agir</span>
          <span>
            TextOS propose l&rsquo;écart qui vaut la peine et rédige un brouillon adossé aux preuves.
            <strong> Vous approuvez</strong>, refusez ou demandez une correction.{" "}
            <span className="data-label">Bêta</span>
          </span>
        </li>
        <li>
          <span className="data-label">Publier</span>
          <span>
            Le brouillon est déposé dans votre WordPress, jamais publié sans vous.{" "}
            <span className="data-label">Bêta</span>
          </span>
        </li>
      </ul>

      <h2>Comment ça marche</h2>
      <ul className="measures" aria-label="De l'absence à la citation, exemple illustratif">
        <li>
          <span className="data-label">1 · Absent</span>
          <span>Sur une question de votre marché, les réponses des IA citent d&rsquo;autres acteurs, pas vous.</span>
        </li>
        <li>
          <span className="data-label">2 · Écart repéré</span>
          <span>TextOS signale l&rsquo;absence de citation de votre marque sur cette question.</span>
        </li>
        <li>
          <span className="data-label">3 · Brouillon et approbation</span>
          <span>
            TextOS rédige un article sourcé qui répond à l&rsquo;écart. Vous le relisez et le publiez.
          </span>
        </li>
        <li>
          <span className="data-label">4 · Présence observée</span>
          <span>TextOS remesure la même question pour voir si votre présence a changé.</span>
        </li>
      </ul>
      <p className="muted">
        Exemple illustratif, pas une exécution réelle. Publier ne garantit pas une citation : TextOS
        remesure pour savoir si la présence a été gagnée.
      </p>

      {/* LE BLOC DE MARC, 23/12/2026 — sa formulation, pas la mienne.

          Il a écarté celle que j'avais proposée, et sa raison tient : « Elle commence par
          expliquer au prospect comment se passer de notre produit. Elle lui impose également de
          quitter notre environnement et de réaliser lui-même une opération dont il attend
          précisément que nous simplifiions l'exécution. » J'avais noté cette objection moi-même
          et je ne l'avais pas tirée jusqu'au bout.

          La sienne part de la question du prospect, pas de l'absence de TextOS. Et elle garde
          la rigueur sur ce qui n'est pas prouvé : « hypothèses à explorer », « vérifier
          lesquelles correspondent à une demande réelle ». Rien n'y promet une demande, un
          volume, un classement ni une réponse de moteur.

          PLACÉ ICI, et c'est la seule place qui marche : le storyboard au-dessus vient de se
          déclarer « exemple illustratif, pas une exécution réelle ». Le visiteur a lu quatre
          étapes qui n'ont pas eu lieu. La question suivante est la sienne, et c'est celle que
          ce bloc pose.

          AUCUN CTA, ET LES DEUX OMISSIONS SONT DÉLIBÉRÉES.

          Le CTA secondaire — « Essayer avec mon assistant IA » — Marc l'a conditionné : « à
          condition que ce parcours soit effectivement disponible et éprouvé ». Il ne l'est pas.
          L'écrire serait la promesse sans porte que ce lot refuse par ailleurs.

          Le CTA principal — « Découvrir TextOS » — n'a pas de destination établie. Mesuré sur
          l'export de production : `/auth/start` ne figure sur AUCUNE page, la porte produit
          étant fermée. Les destinations réelles depuis l'accueil sont la méthodologie, la FAQ
          et les tarifs. Choisir entre elles est une décision de parcours commercial, pas une
          correction — et un bouton « Découvrir TextOS » qui mènerait à la page de méthode
          dirait autre chose que son libellé.

          Le texte se tient sans eux : il informe et il nomme ce que TextOS ajoute. */}
      <h2>Quelles questions vos futurs clients posent-ils aux intelligences artificielles&nbsp;?</h2>
      <p>
        Votre site contient déjà des indices sur les questions que se posent vos acheteurs. Une
        première analyse avec votre assistant IA peut faire émerger six à dix hypothèses à explorer.
      </p>
      <p>
        TextOS vous aide ensuite à vérifier lesquelles correspondent à une demande réelle, à mesurer
        votre visibilité et à identifier les contenus à créer ou à améliorer.
      </p>

      <h2>Pourquoi nos chiffres tiennent</h2>
      <p>
        TextOS mesure la présence d&rsquo;une marque de façon reproductible, sur un panel de questions
        versionné, avec sa dispersion et sa complétude. <strong>Pas un score. Une mesure.</strong>
      </p>
      <ul className="measures">
        <li>
          <span className="data-label">Union</span>
          <span>
            La présence totale est l&rsquo;<strong>union</strong> de la présence directe et indirecte,
            jamais leur somme. Une marque citée directement <em>et</em> mentionnée par une source
            n&rsquo;est comptée qu&rsquo;une fois.
          </span>
        </li>
        <li>
          <span className="data-label">Pas zéro</span>
          <span>
            Quand un signal n&rsquo;est <strong>pas observable</strong> avec une méthode donnée, il est
            dit tel quel. L&rsquo;afficher comme zéro affirmerait une absence qui n&rsquo;a jamais été
            mesurée.
          </span>
        </li>
        <li>
          <span className="data-label">Panel</span>
          <span>
            Chaque mesure est liée à un <strong>panel de questions versionné</strong>. Changer le panel,
            c&rsquo;est changer l&rsquo;instrument : les résultats ne se comparent qu&rsquo;à version égale.
          </span>
        </li>
      </ul>

      <h2>Ce que TextOS mesure aujourd&rsquo;hui</h2>
      <ul className="measures">
        {measures.map((label) => (
          <li key={label}>
            <span>{label}</span>
          </li>
        ))}
      </ul>

      <h2>Méthodologie</h2>
      <p className="muted">Les pages de méthode sont publiées en anglais.</p>
      <ul className="cards">
        {methodology.map((page) => (
          <li key={page.href} className="card" lang="en">
            <h3>
              <Link href={page.href}>{page.title}</Link>
            </h3>
            <p>{page.description}</p>
          </li>
        ))}
      </ul>

      <div className="note">
        <strong>Où en est le produit.</strong> TextOS est en développement actif. Ce site ne publie que
        ce qui est mesuré et validé : chaque affirmation publique est liée à une capacité déclarée et aux
        preuves qui la portent. Les fonctions en bêta sont signalées comme telles.
      </div>

      <ContentCta variant={cta.resolvedVariant} contentId="homepage" position="end" locale="fr" />
      <ProductEntryCta decision={productEntry} locale="fr" />
      <AccesSurDemande locale="fr" />

      <p style={{ marginTop: "var(--space-8)" }}>
        {/* `lang="en"` : la destination est anglaise, et la page qui la lie est française.
            Le texte le DISAIT déjà — « (en anglais) » — mais seulement à un lecteur qui voit.
            Un lecteur d'écran annonçait la destination avec la prononciation française, et le
            navigateur n'avait aucun moyen de savoir. Trois autres liens de cette vitrine vers
            l'anglais portent l'attribut ; celui-ci était le seul à ne l'avoir pas. */}
        <Link href="/faq" lang="en">
          Questions sur la façon dont TextOS mesure (en anglais) &rarr;
        </Link>
      </p>
    </main>
  );
}
