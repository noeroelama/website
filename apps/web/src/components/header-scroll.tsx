"use client";

import { useEffect } from "react";

/** Hides the sticky site header while scrolling down and shows it again on scroll up (styles: globals.css). */
export function HeaderScroll() {
  useEffect(() => {
    const root = document.documentElement;
    let last = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      if (y !== last) root.toggleAttribute("data-header-hidden", y > last && y > 0);
      last = y;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      root.removeAttribute("data-header-hidden");
    };
  }, []);
  return null;
}
