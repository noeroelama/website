"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { NavigationProgress } from "./navigation-progress";

/** `NavigationProgress` fed by the Next.js router; mount it once in a root layout, inside `<Suspense>`. */
export function RouteProgress() {
  return <NavigationProgress route={`${usePathname()}?${useSearchParams()}`} />;
}
