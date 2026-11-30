"use client";

import { useEffect } from "react";

/** Hides the sticky site header while scrolling down and shows it on scroll up; marks the page scrolled (styles: globals.css). */
export function HeaderScroll() {
  useEffect(() => {
    const root = document.documentElement;
    let last = window.scrollY;
    root.toggleAttribute("data-scrolled", last > 0);
    const onScroll = () => {
      const y = window.scrollY;
      root.toggleAttribute("data-scrolled", y > 0);
      if (y !== last) root.toggleAttribute("data-header-hidden", y > last && y > 0);
      last = y;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      root.removeAttribute("data-header-hidden");
      root.removeAttribute("data-scrolled");
    };
  }, []);
  return null;
}
