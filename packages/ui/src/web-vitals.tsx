"use client";

import { useParams, usePathname } from "next/navigation";
import { useReportWebVitals } from "next/web-vitals";
import { useCallback, useRef } from "react";
import { routePattern } from "./vitals-route";

const REPORTED = new Set(["LCP", "INP", "CLS", "TTFB"]);

/**
 * Real-user speed (step 17.2): collects the four Core Web Vitals of a page view and sends them ONCE,
 * when the page is hidden, to the app's own `/api/vitals`. Only the route pattern leaves the browser.
 * Mount once in a root layout.
 */
export function WebVitals() {
  const route = routePattern(usePathname(), useParams());
  const landing = useRef(route);
  const seen = useRef(new Map<string, number>());
  const armed = useRef(false);

  const collect = useCallback((metric: { name: string; value: number }) => {
    if (!REPORTED.has(metric.name)) return;
    seen.current.set(metric.name, metric.value);
    if (armed.current || typeof document === "undefined") return;
    armed.current = true;
    const send = () => {
      if (document.visibilityState !== "hidden" || seen.current.size === 0) return;
      const metrics = [...seen.current].map(([name, value]) => ({ name, value }));
      seen.current.clear();
      navigator.sendBeacon("/api/vitals", JSON.stringify({ route: landing.current, metrics }));
    };
    document.addEventListener("visibilitychange", send);
  }, []);
  useReportWebVitals(collect);
  return null;
}
