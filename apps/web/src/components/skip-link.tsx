"use client";

import type { ReactNode } from "react";

/** An in-page link (`href="#id"`) that scrolls smoothly to its target; plain jump with reduced motion. */
export function SkipLink({
  href,
  className,
  children,
}: {
  href: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <a
      className={className}
      href={href}
      onClick={(event) => {
        const target = document.querySelector(href);
        if (!target) return;
        event.preventDefault();
        const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
        target.scrollIntoView({ behavior: calm ? "instant" : "smooth" });
      }}
    >
      {children}
    </a>
  );
}
