"use client";

import { useEffect, useRef, useState, type ReactNode, type RefObject } from "react";

/** Hides the element until it scrolls into view, then lets CSS slide it up (data-reveal: hidden, then shown). */
function useReveal(ref: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const el = ref.current;
    if (!el || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    el.dataset["reveal"] = "hidden";
    const watcher = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        el.dataset["reveal"] = "shown";
        watcher.disconnect();
      },
      { rootMargin: "0px 0px -12% 0px" },
    );
    watcher.observe(el);
    return () => {
      watcher.disconnect();
      delete el.dataset["reveal"];
    };
  }, [ref]);
}

/** A titled row of cards that scrolls sideways; the arrows move it one card and stop at the ends. */
export function CardRail(props: {
  title: string;
  previous: string;
  next: string;
  /** Shown beside the arrows, e.g. a link to the full list. */
  action?: ReactNode;
  children: ReactNode;
}) {
  const head = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLUListElement>(null);
  const [atStart, setAtStart] = useState(true);
  const [atEnd, setAtEnd] = useState(false);

  useEffect(() => {
    const el = track.current;
    if (!el) return;
    const update = () => {
      setAtStart(el.scrollLeft <= 1);
      setAtEnd(el.scrollLeft + el.clientWidth >= el.scrollWidth - 1);
    };
    update();
    el.addEventListener("scroll", update, { passive: true });
    const resize = new ResizeObserver(update);
    resize.observe(el);
    return () => {
      el.removeEventListener("scroll", update);
      resize.disconnect();
    };
  }, []);

  // The heading and the cards each slide up on their own when they come into view.
  useReveal(head);
  useReveal(track);

  const move = (direction: 1 | -1) => {
    const el = track.current;
    const [first, second] = Array.from(el?.children ?? []) as HTMLElement[];
    if (!el || !first) return;
    el.scrollBy({
      left: direction * (second ? second.offsetLeft - first.offsetLeft : first.offsetWidth),
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
    });
  };

  return (
    <>
      <div ref={head} className="card-rail__head">
        <h2>{props.title}</h2>
        <div className="card-rail__tools">
          {props.action}
          <div className="card-rail__arrows">
            <button
              type="button"
              className="card-rail__arrow"
              aria-label={props.previous}
              disabled={atStart}
              onClick={() => move(-1)}
            >
              ←
            </button>
            <button
              type="button"
              className="card-rail__arrow"
              aria-label={props.next}
              disabled={atEnd}
              onClick={() => move(1)}
            >
              →
            </button>
          </div>
        </div>
      </div>
      <ul ref={track} className="card-rail__track">
        {props.children}
      </ul>
    </>
  );
}

/** The last card of a rail: a link to the full list. `className` is the rail's card class, so it has the same size. */
export function RailMoreCard(props: { className: string; href: string; label: string }) {
  return (
    <li className={`${props.className} rail-more`}>
      <a className={`${props.className}__action`} href={props.href}>
        {props.label} <span aria-hidden="true">→</span>
      </a>
    </li>
  );
}
