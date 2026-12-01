"use client";

import { useEffect } from "react";
import type { gsap as Gsap } from "gsap";
import { HISTORY_GAP, HISTORY_START, historyCard } from "@/lib/history-card";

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

/** About hero: pinned while the title swells away and the layers part; on a mouse, each layer leans with the pointer by its data-depth. */
function aboutHero(gsap: typeof Gsap) {
  const hero = document.querySelector<HTMLElement>(".site-about__hero");
  if (!hero) return;
  const q = gsap.utils.selector(hero);
  gsap
    .timeline({
      defaults: { ease: "none" },
      scrollTrigger: { trigger: hero, start: "top top", end: "+=80%", pin: true, scrub: 0.4 },
    })
    .to(q(".site-about__title"), { scale: 1.5, opacity: 0, filter: "blur(12px)" }, 0)
    .to(q(".site-about__hero-word"), { xPercent: -30 }, 0)
    .to(q(".site-about__hero-glow"), { scale: 1.8, opacity: 0.3 }, 0)
    .to(q(".site-about__cue"), { opacity: 0, duration: 0.2 }, 0);

  if (!window.matchMedia("(pointer: fine)").matches) return;
  const layers = q("[data-depth]").map((el) => ({
    depth: Number((el as HTMLElement).dataset["depth"]),
    x: gsap.quickTo(el, "x", { duration: 0.9, ease: "power3" }),
    y: gsap.quickTo(el, "y", { duration: 0.9, ease: "power3" }),
  }));
  const lean = (event: PointerEvent) => {
    const nx = event.clientX / window.innerWidth - 0.5;
    const ny = event.clientY / window.innerHeight - 0.5;
    layers.forEach((layer) => {
      layer.x(nx * layer.depth);
      layer.y(ny * layer.depth);
    });
  };
  hero.addEventListener("pointermove", lean);
  return () => hero.removeEventListener("pointermove", lean);
}

/** Headings rise in once; the profile paragraphs brighten as they pass; the chapter count counts up. */
function aboutReveal(gsap: typeof Gsap) {
  gsap.utils.toArray<HTMLElement>(".site-about__reveal").forEach((el) => {
    gsap.from(el, {
      y: 60,
      opacity: 0,
      duration: 1,
      ease: "power3.out",
      scrollTrigger: { trigger: el, start: "top 85%" },
    });
  });
  gsap.utils.toArray<HTMLElement>(".site-about__profil-text p").forEach((p) => {
    gsap.fromTo(
      p,
      { opacity: 0.15, y: 40 },
      {
        opacity: 1,
        y: 0,
        ease: "none",
        scrollTrigger: { trigger: p, start: "top 85%", end: "top 45%", scrub: 0.4 },
      },
    );
  });
  const count = document.querySelector<HTMLElement>(".site-about__count-number");
  if (!count) return;
  const total = count.textContent ?? "";
  const tally = { value: 0 };
  gsap.to(tally, {
    value: Number(total),
    duration: 1.6,
    ease: "power2.out",
    onStart: () => void (count.textContent = "0"),
    onUpdate: () => void (count.textContent = String(Math.round(tally.value))),
    scrollTrigger: { trigger: count, start: "top 85%" },
  });
  return () => void (count.textContent = total);
}

/** Kolaborasi is pinned while its cards travel sideways; the outline word behind drifts the other way. */
function aboutKolaborasi(gsap: typeof Gsap) {
  const track = document.querySelector<HTMLElement>(".site-about__track");
  const section = track?.closest<HTMLElement>(".site-about__kolaborasi");
  if (!track || !section) return;
  track.classList.add("is-sliding");
  const distance = () => Math.max(0, track.scrollWidth - document.documentElement.clientWidth);
  gsap
    .timeline({
      defaults: { ease: "none" },
      scrollTrigger: {
        trigger: section,
        start: "top top",
        end: () => `+=${distance()}`,
        pin: true,
        scrub: 0.5,
        anticipatePin: 1,
        invalidateOnRefresh: true,
      },
    })
    .to(track, { x: () => -distance() }, 0)
    .fromTo(section.querySelector(".site-about__outline"), { xPercent: 0 }, { xPercent: 25 }, 0);
  return () => track.classList.remove("is-sliding");
}

/** VISI is pinned while its words light up one by one. */
function aboutVision(gsap: typeof Gsap) {
  const section = document.querySelector<HTMLElement>(".site-about__vision");
  const words = section ? gsap.utils.toArray<HTMLElement>(".site-about__vision-word", section) : [];
  if (!section || words.length === 0) return;
  gsap.fromTo(
    words,
    { opacity: 0.15 },
    {
      opacity: 1,
      stagger: 1,
      ease: "none",
      scrollTrigger: { trigger: section, start: "top top", end: "+=150%", pin: true, scrub: 0.3 },
    },
  );
}

/** MISI is pinned while its cards slide up one over the other; the covered card shrinks back. */
function missionPin(gsap: typeof Gsap) {
  const list = document.querySelector<HTMLElement>(".site-about__missions");
  const section = list?.closest<HTMLElement>(".site-about__mission");
  const items = list ? gsap.utils.toArray<HTMLElement>(list.children) : [];
  if (!list || !section || items.length < 2) return;

  list.classList.add("is-spotlit");
  const steps = gsap.timeline({
    defaults: { ease: "none", duration: 1 },
    scrollTrigger: {
      trigger: section,
      start: "top top",
      end: `+=${items.length * 60}%`,
      pin: true,
      scrub: 0.4,
      anticipatePin: 1,
      invalidateOnRefresh: true,
    },
  });
  items.forEach((item, i) => {
    if (i === 0) return;
    steps
      .fromTo(item, { y: () => window.innerHeight }, { y: 0 }, i - 1) // starts below the screen
      .to(items[i - 1] ?? item, { scale: 0.9, opacity: 0.3 }, i - 1);
  });
  steps.set({}, {}, items.length); // the last card holds before the section is released
  return () => list.classList.remove("is-spotlit");
}

/** The organisation chart opens from a small window to full size as it scrolls in. */
function aboutStructure(gsap: typeof Gsap) {
  const chart = document.querySelector<HTMLElement>(".site-about__chart");
  if (!chart) return;
  gsap.fromTo(
    chart,
    { clipPath: "inset(16% 24% round 1.5rem)", scale: 0.92 },
    {
      clipPath: "inset(0% 0% round 0rem)",
      scale: 1,
      ease: "none",
      scrollTrigger: { trigger: chart, start: "top 90%", end: "top 30%", scrub: 0.4 },
    },
  );
}

const HISTORY_SPEED = 2.98; // distance the camera moves per unit of scroll

/**
 * History is a pinned fly-through, as on the reference site: the camera moves forward through the pictures, which sit evenly spaced in
 * depth, alternately left and right of the middle, always level with the middle of the screen. Each one grows (its size is 1 / distance)
 * and drifts outward with its size until it passes the screen's edge. The year of the picture that is up front lights up.
 */
function aboutHistory(gsap: typeof Gsap) {
  const list = document.querySelector<HTMLElement>(".site-about__periods");
  const section = list?.closest<HTMLElement>(".site-about__history");
  const periods = list ? gsap.utils.toArray<HTMLElement>(list.children) : [];
  if (!list || !section || periods.length < 2) return;

  list.classList.add("is-stepping");
  const cards = periods.flatMap((period, i) => {
    const shot = period.querySelector<HTMLElement>(".site-about__period-shot");
    const year = period.querySelector<HTMLElement>(".site-about__period-year");
    return shot && year ? [{ shot, year, side: i % 2 === 0 ? -1 : 1, i }] : [];
  });
  cards.forEach(({ shot, i }) => {
    gsap.set(shot, { xPercent: -50, yPercent: -50, zIndex: -(i + 1) }); // nearer = earlier = in front
  });
  const total = (HISTORY_START + (cards.length - 1) * HISTORY_GAP - 0.9) / HISTORY_SPEED + 0.2;

  const render = (travelled: number) => {
    const screen = window.innerWidth;
    const zoom = screen < 768 ? 1.4 : 1;
    cards.forEach(({ shot, year, side, i }) => {
      const card = historyCard(HISTORY_START + i * HISTORY_GAP - HISTORY_SPEED * travelled, zoom);
      if (card.gone) {
        gsap.set(shot, { autoAlpha: 0, scale: 0.001 }); // out of sight: no pixels and no overflow
      } else {
        gsap.set(shot, {
          autoAlpha: card.opacity,
          x: side * card.centre * screen,
          scale: (card.size * screen) / shot.offsetWidth,
        });
      }
      // the first year starts lit and the last one stays lit
      const rise = i === 0 ? 1 : card.rise;
      const fall = i === cards.length - 1 ? 1 : card.fall;
      gsap.set(year, { opacity: 0.4 + 0.6 * Math.min(rise, fall) });
    });
  };

  const camera = { travelled: 0 };
  render(0);
  gsap.to(camera, {
    travelled: total,
    ease: "none",
    onUpdate: () => render(camera.travelled),
    scrollTrigger: {
      trigger: section,
      start: "top top",
      end: `+=${total * 60}%`,
      pin: true,
      scrub: 0.5,
      anticipatePin: 1,
      invalidateOnRefresh: true,
    },
  });
  return () => list.classList.remove("is-stepping");
}

/** The About hero on another page: the pinned title and the pointer parallax, nothing else. */
export function PageHeroMotion() {
  useScrollMotion(aboutHero);
  return null;
}

/** About in page order, so every pin is measured after the pins above it. */
function aboutStory(gsap: typeof Gsap) {
  const cleanups = [
    aboutHero(gsap),
    aboutReveal(gsap),
    aboutKolaborasi(gsap),
    aboutVision(gsap),
    missionPin(gsap),
    aboutStructure(gsap),
    aboutHistory(gsap),
    documentScroll(gsap),
  ];
  return () => cleanups.forEach((cleanup) => typeof cleanup === "function" && cleanup());
}

export function AboutStory() {
  useScrollMotion(aboutStory);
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

/** The ad document starts tilted back and a little oversized, and settles flat as it scrolls into view. */
function documentScroll(gsap: typeof Gsap) {
  const section = document.querySelector<HTMLElement>(".site-about__ad");
  const doc = section?.querySelector<HTMLElement>(".site-about__doc");
  if (!section || !doc) return;
  const scrub = { trigger: section, start: "top bottom", end: "center center", scrub: 0.4 };
  const phone = window.matchMedia("(max-width: 48rem)").matches;
  gsap.fromTo(
    doc,
    { rotationX: 30, scale: phone ? 0.7 : 1.05 },
    { rotationX: 0, scale: phone ? 0.9 : 1, ease: "none", scrollTrigger: scrub },
  );
}
