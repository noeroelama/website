"use client";

import { useEffect } from "react";
import type { gsap as Gsap } from "gsap";

/** GSAP only runs while the visitor has not asked for reduced motion; it follows the setting live. */
function useScrollMotion(setup: (gsap: typeof Gsap) => void | (() => void)) {
  useEffect(() => {
    let cancelled = false;
    let mm: ReturnType<typeof Gsap.matchMedia> | undefined;
    void Promise.all([import("gsap"), import("gsap/ScrollTrigger")]).then(
      ([{ gsap }, { ScrollTrigger }]) => {
        if (cancelled) return;
        gsap.registerPlugin(ScrollTrigger);
        ScrollTrigger.config({ ignoreMobileResize: true }); // phone address bar must not re-measure the page
        mm = gsap.matchMedia();
        mm.add("(prefers-reduced-motion: no-preference)", () => setup(gsap));
      },
    );
    return () => {
      cancelled = true;
      mm?.revert();
    };
  }, [setup]);
}

/** The hero background drifts down as the page scrolls up, so it lags behind the text (styles: globals.css). */
function heroParallax(gsap: typeof Gsap) {
  const hero = document.querySelector<HTMLElement>(".home-hero");
  if (!hero) return;
  gsap.to(hero, {
    "--hero-bg-y": "30%",
    ease: "none",
    scrollTrigger: { trigger: hero, start: "top top", end: "bottom top", scrub: true },
  });
}

/** The mission section stays pinned while its items replace each other one by one, then it is released. */
function missionPin(gsap: typeof Gsap) {
  const list = document.querySelector<HTMLElement>(".site-about__aspirasi .site-about__missions");
  const section = list?.closest<HTMLElement>(".site-about__section");
  const items = list ? gsap.utils.toArray<HTMLElement>(list.children) : [];
  if (!list || !section || items.length < 2) return;

  list.classList.add("is-stacked");
  gsap.set(items.slice(1), { opacity: 0, y: 24 });
  const steps = gsap.timeline({
    defaults: { ease: "none", duration: 0.5 },
    scrollTrigger: {
      trigger: section,
      start: "center center",
      end: `+=${items.length * 50}%`,
      pin: true,
      scrub: 0.3,
      anticipatePin: 1,
      invalidateOnRefresh: true,
    },
  });
  items.forEach((item, i) => {
    if (i === 0) return;
    steps
      .to(items[i - 1] ?? item, { opacity: 0, y: -24 }, i - 0.5)
      .to(item, { opacity: 1, y: 0 }, i - 0.5);
  });
  steps.set({}, {}, items.length); // the last item holds before the section is released
  return () => list.classList.remove("is-stacked");
}

export function HeroParallax() {
  useScrollMotion(heroParallax);
  return null;
}

export function MissionPin() {
  useScrollMotion(missionPin);
  return null;
}
