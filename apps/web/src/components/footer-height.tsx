"use client";

import { useEffect } from "react";

/** Keeps --footer-height equal to the footer's height, so the content area can fill the screen above it (styles: globals.css). */
export function FooterHeight() {
  useEffect(() => {
    const footer = document.querySelector<HTMLElement>(".site-footer");
    if (!footer) return;
    const root = document.documentElement;
    const observer = new ResizeObserver(() =>
      root.style.setProperty("--footer-height", `${footer.offsetHeight}px`),
    );
    observer.observe(footer);
    return () => {
      observer.disconnect();
      root.style.removeProperty("--footer-height");
    };
  }, []);
  return null;
}
