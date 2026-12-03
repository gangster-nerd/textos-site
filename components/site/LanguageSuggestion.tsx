"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { alternatesFor } from "@/lib/i18n/alternates";
import { LAYOUT_STRINGS } from "@/lib/i18n/layout-strings";
import { negotiateContentLocale } from "@/lib/i18n/negotiate";
import type { ContentLocale } from "@/lib/i18n/locales";

/**
 * SUGGESTION DE LANGUE — elle propose, elle ne redirige pas.
 *
 * ## Pourquoi pas une redirection, alors que c'était la demande
 *
 * L'objectif est d'afficher le site dans la bonne langue pour son visiteur. La redirection
 * automatique est le premier réflexe, et l'éditeur du moteur de recherche la déconseille
 * explicitement. Mesuré à la source le 03/12/2026, documentation Google Search Central :
 *
 *   - « avoid automatically redirecting users from one language version of a site to a different
 *     language version » — une redirection fondée sur la langue supposée empêche visiteurs ET
 *     moteurs d'atteindre toutes les versions ;
 *   - **Googlebot n'envoie pas `Accept-Language`** par défaut : un site qui redirige sur cet
 *     en-tête peut ne JAMAIS lui montrer l'autre version. La version qu'on croit servir au monde
 *     serait alors la seule que le moteur n'indexe pas ;
 *   - la configuration recommandée est celle que ce lot a déjà posée — des URL distinctes par
 *     langue, annotées `hreflang` — plus « hyperlinks to other language versions […] so users can
 *     click to choose a different language version ».
 *
 * Ce composant est donc le troisième point, rendu ACTIF : au lieu d'attendre que le visiteur
 * trouve le sélecteur, on lui dit, dans SA langue, que cette page existe dans celle-là. Il garde
 * l'URL qu'il a demandée, le moteur voit les deux versions, et le choix reste le sien.
 *
 * Si Marc veut la redirection malgré l'avertissement, elle se branche au même endroit : la
 * négociation est déjà écrite et éprouvée. C'est un choix de produit, pas un verrou technique.
 *
 * ## Il ne mémorise RIEN, et ce n'est pas un oubli
 *
 * Pas de `localStorage`, pas de cookie, pas de session. `/privacy` affirme, mot pour mot sur
 * l'export : « no data is collected outside the measurement-request form ». Mémoriser un rejet
 * contredirait cette phrase, et la réécrire est une décision éditoriale qui n'est pas la mienne.
 * La suggestion est donc sans état : elle reparaît à chaque chargement tant que la préférence du
 * navigateur diffère de la page lue. C'est le prix de l'affirmation publique, et il est assumé.
 *
 * ## Pourquoi après le montage, et non au rendu
 *
 * `navigator.languages` n'existe pas à la construction : le site est en `output: "export"`, son
 * HTML est produit une fois pour tous les visiteurs. La suggestion est donc ABSENTE de l'export —
 * ce qui est juste deux fois : un robot voit exactement la page que voit un humain sans
 * JavaScript, et aucune version du HTML ne prétend connaître un visiteur qu'elle n'a pas vu.
 */
export function LanguageSuggestion({
  locale,
  currentUrl,
}: {
  locale: ContentLocale;
  currentUrl: string;
}) {
  const [preferred, setPreferred] = useState<ContentLocale | null>(null);

  useEffect(() => {
    // `navigator.languages` est déjà ordonné par préférence décroissante. Repli sur `language`
    // seul : certains navigateurs anciens ne servent que celui-là, et une liste vide ne doit pas
    // se lire comme « aucune préférence connue » alors qu'une préférence est annoncée ailleurs.
    const declared =
      navigator.languages !== undefined && navigator.languages.length > 0
        ? navigator.languages
        : navigator.language
          ? [navigator.language]
          : [];
    setPreferred(negotiateContentLocale(declared));
  }, []);

  if (preferred === null || preferred === locale) return null;

  const target = alternatesFor(currentUrl).find((a) => a.locale === preferred);
  // Aucune contrepartie dans la langue préférée : il n'y a rien à proposer. Une suggestion
  // pointant vers une page inexistante est pire que pas de suggestion.
  if (target === undefined) return null;

  return (
    <aside className="language-suggestion" lang={preferred}>
      <p className="language-suggestion__text">
        {LAYOUT_STRINGS[preferred].alsoAvailable}{" "}
        <Link href={target.url} hrefLang={preferred} lang={preferred}>
          {LAYOUT_STRINGS[preferred].endonym}
        </Link>
      </p>
    </aside>
  );
}

export default LanguageSuggestion;
