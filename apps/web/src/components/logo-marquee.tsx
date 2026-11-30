"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { advance, type Marquee } from "@/lib/marquee";

/**
 * An endless row of logos. It drifts right on its own; scrolling the page down sends it right,
 * up sends it left, and the faster the page scrolls the faster it moves. `children` are the
 * list items; the row is drawn twice (the second copy is hidden from readers) so it can wrap.
 */
export function LogoMarquee({ children }: { children: ReactNode }) {
  const track = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = track.current;
    if (!el || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let state: Marquee = { x: 0, dir: 1, vel: 0 };
    let last = scrollY;
    let raf = 0;
    let visible = true;
    const frame = () => {
      const half = el.scrollWidth / 2;
      if (half > 0) {
        state = advance(state, scrollY - last, half);
        el.style.transform = `translate3d(${state.x - half}px, 0, 0)`;
      }
      last = scrollY;
      raf = requestAnimationFrame(frame);
    };
    const watcher = new IntersectionObserver(([entry]) => {
      visible = entry?.isIntersecting ?? true;
      cancelAnimationFrame(raf);
      if (visible) {
        last = scrollY; // do not count the scroll that happened while it was off screen
        raf = requestAnimationFrame(frame);
      }
    });
    watcher.observe(el);
    return () => {
      cancelAnimationFrame(raf);
      watcher.disconnect();
      el.style.removeProperty("transform");
    };
  }, []);

  return (
    <div className="home-logos__track" ref={track}>
      <ol className="home-logos__group">{children}</ol>
      <ol className="home-logos__group" aria-hidden="true" inert>
        {children}
      </ol>
    </div>
  );
}
