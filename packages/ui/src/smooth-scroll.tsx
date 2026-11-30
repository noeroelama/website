"use client";

import { useEffect } from "react";
import { scrollsInside, wheelPixels, type ScrollBox } from "./smooth-wheel";

const EASE = 0.12; // share of the remaining distance covered each frame

/** The scrolling boxes between the wheel's target and the page, innermost first. */
function boxesUnder(target: EventTarget | null): ScrollBox[] {
  const boxes: ScrollBox[] = [];
  for (
    let el = target instanceof Element ? target : null;
    el && el !== document.body && el !== document.documentElement;
    el = el.parentElement
  ) {
    const { overflowY } = getComputedStyle(el);
    boxes.push({
      overflowY,
      scrollTop: el.scrollTop,
      scrollHeight: el.scrollHeight,
      clientHeight: el.clientHeight,
    });
  }
  return boxes;
}

/**
 * Smooth page scrolling with GSAP: a mouse wheel or trackpad glides the page instead of jumping.
 * It moves the browser's own scroll position, so sticky and fixed elements, ScrollTrigger, anchors,
 * keyboard and touch scrolling all keep working; scrolling boxes inside the page stay native.
 * Off with reduced motion and on touch screens. Mount once per root layout.
 */
export function SmoothScroll() {
  useEffect(() => {
    let cancelled = false;
    let revert: (() => void) | undefined;
    void import("gsap").then(({ gsap }) => {
      if (cancelled) return;
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference) and (pointer: fine)", () => {
        const root = document.documentElement;
        let target = scrollY;
        let current = scrollY;
        let moving = false;

        const halt = () => {
          moving = false;
          gsap.ticker.remove(tick);
        };
        function tick() {
          current += (target - current) * EASE;
          if (Math.abs(target - current) < 0.5) {
            current = target;
            halt();
          }
          scrollTo({ top: current, behavior: "instant" });
        }
        const onWheel = (event: WheelEvent) => {
          if (event.ctrlKey || event.defaultPrevented) return; // pinch zoom, or handled already
          if (Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
          // a popup that locks the page (overflow hidden) keeps it still
          if ([root, document.body].some((el) => getComputedStyle(el).overflowY === "hidden")) {
            return;
          }
          const delta = wheelPixels(event.deltaY, event.deltaMode, innerHeight);
          if (scrollsInside(boxesUnder(event.target), delta)) return;
          event.preventDefault();
          if (!moving) {
            target = current = scrollY;
            moving = true;
            gsap.ticker.add(tick);
          }
          target = gsap.utils.clamp(0, root.scrollHeight - root.clientHeight, target + delta);
        };
        // keyboard, the scrollbar handle or an anchor moved the page: stop gliding toward the old spot
        const onScroll = () => {
          if (moving && Math.abs(scrollY - current) > 2) halt();
        };

        addEventListener("wheel", onWheel, { passive: false });
        addEventListener("scroll", onScroll, { passive: true });
        return () => {
          halt();
          removeEventListener("wheel", onWheel);
          removeEventListener("scroll", onScroll);
        };
      });
      revert = () => mm.revert();
    });
    return () => {
      cancelled = true;
      revert?.();
    };
  }, []);
  return null;
}
