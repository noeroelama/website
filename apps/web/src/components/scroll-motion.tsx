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

/** The mission section stays pinned while a spotlight moves down its items one by one, then it is released. */
function missionPin(gsap: typeof Gsap) {
  const list = document.querySelector<HTMLElement>(".site-about__aspirasi .site-about__missions");
  const section = list?.closest<HTMLElement>(".site-about__section");
  const items = list ? gsap.utils.toArray<HTMLElement>(list.children) : [];
  if (!list || !section || items.length < 2) return;

  list.classList.add("is-spotlit");
  gsap.set(items.slice(1), { opacity: 0.28 });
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
    steps.to(items[i - 1] ?? item, { opacity: 0.28 }, i - 0.5).to(item, { opacity: 1 }, i - 0.5);
  });
  steps.set({}, {}, items.length); // the last item holds before the section is released
  return () => list.classList.remove("is-spotlit");
}

export function MissionPin() {
  useScrollMotion(missionPin);
  return null;
}

/** The home events row in layers at different speeds: the heading drifts up, the cards faster, each photo slides inside its card. */
function eventsParallax(gsap: typeof Gsap) {
  const section = document.querySelector<HTMLElement>(".home-events");
  if (!section) return;
  const scrub = (trigger: Element) => ({
    trigger,
    start: "top bottom",
    end: "bottom top",
    scrub: 0.4,
  });
  const head = section.querySelector(".card-rail__head");
  const track = section.querySelector(".card-rail__track");
  if (head) gsap.to(head, { y: -90, ease: "none", scrollTrigger: scrub(section) });
  if (track) gsap.fromTo(track, { y: 80 }, { y: -60, ease: "none", scrollTrigger: scrub(section) });
  gsap.utils.toArray<HTMLElement>(".event-wide__image", section).forEach((image, i) => {
    const slide = i % 2 === 0 ? 5 : 9; // neighbours slide at different speeds
    const card = image.closest(".event-wide") ?? section;
    gsap.fromTo(
      image,
      { "--par": `${-slide}%` },
      { "--par": `${slide}%`, ease: "none", scrollTrigger: scrub(card) },
    );
  });
}

export function EventsParallax() {
  useScrollMotion(eventsParallax);
  return null;
}
