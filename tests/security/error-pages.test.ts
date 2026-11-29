import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import adminConfig from "../../apps/admin/next.config";
import storeConfig from "../../apps/store/next.config";
import webConfig from "../../apps/web/next.config";
import { ERROR_COPY } from "../../packages/ui/src/error-copy";

const ROOT = join(import.meta.dirname, "../..");
const CONFIGS = { web: webConfig, admin: adminConfig, store: storeConfig };
const APPS = Object.keys(CONFIGS);
const ERROR_FILES = ["not-found", "forbidden", "error", "global-error"];
const pages = APPS.flatMap((app) => ERROR_FILES.map((file) => `apps/${app}/src/app/${file}.tsx`));
const read = (path: string) => readFileSync(join(ROOT, path), "utf8");

describe("error pages (no information exposure)", () => {
  it("web, admin and store render 403 pages (authInterrupts)", () => {
    for (const [app, config] of Object.entries(CONFIGS)) {
      expect(config.experimental?.authInterrupts, app).toBe(true);
    }
  });

  it("every app has a page for each common error, built on the shared error page", () => {
    for (const path of pages) {
      expect(existsSync(join(ROOT, path)), path).toBe(true);
      expect(read(path), path).toMatch(/<(ErrorPage|RouteError)\b/);
    }
  });

  it("has no 401 page: signed-out visitors are redirected to sign-in instead", () => {
    for (const app of APPS) {
      expect(existsSync(join(ROOT, `apps/${app}/src/app/unauthorized.tsx`)), app).toBe(false);
    }
    expect(Object.keys(ERROR_COPY)).not.toContain("401");
  });

  it("covers 403, 404, 410 (expired link), 500 and offline", () => {
    expect(Object.keys(ERROR_COPY).sort()).toEqual(["403", "404", "410", "500", "offline"]);
  });

  it("gives every state its own browser-tab title", () => {
    for (const app of APPS) {
      expect(read(`apps/${app}/src/app/not-found.tsx`)).toContain("ERROR_COPY[404].title");
      expect(read(`apps/${app}/src/app/forbidden.tsx`)).toContain("ERROR_COPY[403].title");
    }
    expect(read("packages/ui/src/error-page.tsx")).toMatch(/<title>/);
  });

  it("error pages never show or log error details (they are only logged on the server)", () => {
    for (const path of [...pages, "packages/ui/src/error-page.tsx"]) {
      const source = read(path);
      expect(source, path).not.toMatch(/\.(message|stack|cause)\b/);
      expect(source, path).not.toMatch(/\bconsole\./);
    }
  });

  it("decorative art is hidden from screen readers and motion respects reduced-motion", () => {
    const page = read("packages/ui/src/error-page.tsx");
    expect(page).toContain('aria-hidden="true"');
    expect(page).toContain("prefers-reduced-motion: no-preference");
    expect(page).toContain('aria-live="polite"');
  });
});
