"use client";

import { useEffect, useRef, useState } from "react";

import {
  TRACKED_BRAND,
  VALUE_STORY_ANSWER,
  VALUE_STORY_CAUSALITY_DISCLAIMER,
  VALUE_STORY_DETECT_TEXT,
  VALUE_STORY_FRAMES,
  VALUE_STORY_HEADLINE,
  VALUE_STORY_LEDE,
  VALUE_STORY_WRITE_TEXT,
} from "@/lib/product-proof/value-story-example";

// SITE-R1-VALUE-STORY-1 — le récit de valeur : ABSENCE → détection → rédaction/publication →
// PRÉSENCE. Remplace, comme premier repère après le titre, ce que la page montrait jusqu'ici en
// premier (le panneau Authority Presence, désormais repositionné plus bas comme preuve/méthode) :
// l'architecture d'une mesure importe moins, ici, que la transformation qu'elle rend possible.
//
// AUCUNE CAUSALITÉ GARANTIE : `VALUE_STORY_CAUSALITY_DISCLAIMER` est toujours affiché, dans les
// deux modes de rendu (animé et `prefers-reduced-motion`). Publier n'implique jamais d'obtenir une
// citation — seule une nouvelle mesure peut l'observer.
const STEP_DURATION_MS = 2200;

export function ValueStory() {
  const [step, setStep] = useState(0);
  const [reducedMotion, setReducedMotion] = useState<boolean | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(query.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    if (reducedMotion !== false) return;
    timerRef.current = setInterval(() => {
      setStep((s) => (s + 1) % VALUE_STORY_FRAMES.length);
    }, STEP_DURATION_MS);
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [reducedMotion]);

  // AVANT que l'effet client ne confirme la préférence (`reducedMotion === null`, y compris le
  // rendu serveur), on affiche la scène ANIMÉE au premier repère (statique, non encore cyclée) —
  // jamais la grille des quatre états. Choisir la grille par défaut ferait basculer TOUTE visite
  // d'une mise en page à l'autre dès l'hydratation, alors que ne choisir la scène unique par
  // défaut ne coûte ce même saut qu'aux visiteurs qui préfèrent réellement un mouvement réduit —
  // une minorité, et un saut qu'ils ne verront qu'une fois, jamais répété.
  const showStatic = reducedMotion === true;

  return (
    <section className="value-story" aria-label="How TextOS turns an absence into a measured presence">
      <p className="kicker">Illustrative workflow</p>
      <h2 className="value-story__headline">{VALUE_STORY_HEADLINE}</h2>
      <p className="lede">{VALUE_STORY_LEDE}</p>

      {showStatic ? (
        <ValueStoryStaticFrames />
      ) : (
        <>
          {/* SANS JAVASCRIPT, la même règle que pour `prefers-reduced-motion`, appliquée au cas
              qu'elle visait. Le CSS l'écrit depuis le début, au-dessus de `.value-story__static` :
              « les quatre états visibles à la fois, jamais un seul frame figé en plein milieu
              d'une transition qui ne jouera pas ». Elle était branchée sur la PRÉFÉRENCE du
              visiteur, alors qu'elle parle de la TRANSITION : sans JS, le minuteur ne démarre
              jamais, et les trois étiquettes `Opportunity detected`, `Draft & approve`,
              `Presence observed` nomment des états que ce visiteur-là n'atteindra jamais — elles
              ne sont pas cliquables, rien ne les active. MESURÉ dans Chromium le 11/12/2026 :
              figé à l'étape 1 après 5,4 s, soit plus de deux périodes du minuteur.

              Ce n'est PAS le choix que le commentaire ci-dessus écarte. Celui-là portait sur le
              DÉFAUT servi à tout le monde, et sur le saut de mise en page que la grille
              imposerait à chaque visite dès l'hydratation. Ici rien ne change pour qui exécute
              le JS : `<noscript>` n'est rendu que lorsqu'il n'y en a pas, donc aucun saut n'est
              ajouté à personne. */}
          <noscript>
            <style>{NOSCRIPT_STYLE}</style>
            <ValueStoryStaticFrames />
          </noscript>
          <div className="value-story__stage-wrap">
            <div className="value-story__stage" aria-live="polite">
              <ValueStoryStage stepId={VALUE_STORY_FRAMES[step].id} />
            </div>
            {/* ACQ10-08 — ce que cette liste EST, dit au lieu d'être deviné. Quatre `<li>` ne sont
                ni focalisables ni cliquables ; elles nommaient pourtant des états comme le
                feraient des onglets. Le nom accessible dit que la scène les parcourt seule, et
                `aria-current="step"` fait lire l'étape courante comme une progression, jamais
                comme une sélection. Aucun `role` d'onglet n'est ajouté : il faudrait alors les
                rendre réellement activables, ce que le grief demande précisément d'éviter. */}
            <ol
              className="value-story__steps"
              aria-label="Steps this illustration moves through on its own"
            >
              {VALUE_STORY_FRAMES.map((frame, i) => (
                <li key={frame.id} data-active={i === step} aria-current={i === step ? "step" : undefined}>
                  {frame.label}
                </li>
              ))}
            </ol>
          </div>
        </>
      )}

      <p className="value-story__disclaimer">{VALUE_STORY_CAUSALITY_DISCLAIMER}</p>
    </section>
  );
}

/**
 * Masque la scène animée quand le document est rendu SANS JavaScript. Elle n'est servie que depuis
 * `<noscript>`, donc elle ne s'applique jamais à un visiteur dont le minuteur tournera.
 *
 * Le `<ol class="value-story__steps">` est masqué avec sa scène, et non laissé seul : trois
 * étiquettes grises sous une scène disparue diraient encore moins que rien.
 */
const NOSCRIPT_STYLE = ".value-story__stage-wrap{display:none}";

/**
 * Les quatre états côte à côte. Rendu identique pour `prefers-reduced-motion` et pour l'absence de
 * JavaScript : dans les deux cas la transition ne jouera pas, et c'est la transition — non la
 * préférence — qui décide de ce qu'il faut montrer.
 */
function ValueStoryStaticFrames() {
  return (
    <div className="value-story__static">
      {VALUE_STORY_FRAMES.map((frame) => (
        <div className="value-story__static-frame" key={frame.id}>
          <ValueStoryStage stepId={frame.id} />
          <p className="value-story__label">{frame.label}</p>
        </div>
      ))}
    </div>
  );
}

function ValueStoryStage({ stepId }: { stepId: string }) {
  if (stepId === "absent" || stepId === "present") {
    const state = stepId === "absent" ? VALUE_STORY_ANSWER.before : VALUE_STORY_ANSWER.after;
    return (
      <div className="value-story__answer" data-state={stepId}>
        <div className="value-story__answer-head">
          <span className="data-label">AI answer &middot; illustrative</span>
        </div>
        <p className="value-story__question">&ldquo;{VALUE_STORY_ANSWER.question}&rdquo;</p>
        <p className="value-story__answer-text">{state.text}</p>
        <ul className="value-story__sources">
          {state.citations.map((c) => (
            <li
              key={c.sourceDomain}
              className="value-story__source-chip"
              data-brand={"brand" in c && c.brand ? "true" : undefined}
            >
              {c.sourceDomain}
            </li>
          ))}
          {stepId === "absent" ? (
            <li className="value-story__source-chip value-story__source-chip--ghost">
              <span className="value-story__marker" aria-hidden="true" />
              {TRACKED_BRAND} &mdash; not cited
            </li>
          ) : null}
        </ul>
        {stepId === "present" ? (
          <p className="value-story__presence-note">
            <span className="value-story__marker value-story__marker--found" aria-hidden="true" />
            {TRACKED_BRAND} &mdash; cited
          </p>
        ) : null}
      </div>
    );
  }

  if (stepId === "detect") {
    return (
      <div className="value-story__compact">
        <span className="value-story__marker" aria-hidden="true" />
        <p>{VALUE_STORY_DETECT_TEXT}</p>
      </div>
    );
  }

  // "write"
  return (
    <div className="value-story__compact value-story__compact--write">
      <svg
        className="value-story__pen"
        viewBox="0 0 24 24"
        fill="none"
        aria-hidden="true"
        focusable="false"
      >
        <path
          d="M4 20l1.2-4.8L16.6 3.8a1.7 1.7 0 0 1 2.4 0l1.2 1.2a1.7 1.7 0 0 1 0 2.4L8.8 18.8 4 20z"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
        <path d="M14.8 6.2l2.8 2.8" stroke="currentColor" strokeWidth="1.4" />
      </svg>
      <div>
        <p>{VALUE_STORY_WRITE_TEXT}</p>
        <div className="value-story__draft-lines" aria-hidden="true">
          <span />
          <span />
          <span />
        </div>
        <span className="value-story__status-badge">Published</span>
      </div>
    </div>
  );
}

export default ValueStory;
