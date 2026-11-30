import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { scrollThumb } from "../../packages/ui/src/scroll-thumb";

const ROOT = join(import.meta.dirname, "../..");
const read = (path: string) => readFileSync(join(ROOT, path), "utf8");

describe("floating page scrollbar", () => {
  it("is as long as the share of the page in view, and moves with the scroll", () => {
    expect(scrollThumb(0, 2000, 500)).toEqual({ size: 125, offset: 0 });
    expect(scrollThumb(750, 2000, 500)).toEqual({ size: 125, offset: 187.5 });
    expect(scrollThumb(1500, 2000, 500)).toEqual({ size: 125, offset: 375 });
  });

  it("keeps a handle you can grab on very long pages", () => {
    expect(scrollThumb(100_000, 100_500, 500)).toEqual({ size: 32, offset: 468 });
  });

  it("is hidden when the page fits in the window", () => {
    expect(scrollThumb(0, 500, 500)).toBeNull();
    expect(scrollThumb(0, 500.5, 500)).toBeNull();
  });

  it.each(["web", "admin", "store"])("is mounted in the %s layout", (app) => {
    const layout = read(`apps/${app}/src/app/layout.tsx`);
    expect(layout).toMatch(/import \{[^}]*PageScrollbar[^}]*\} from "@website\/ui";/);
    expect(layout).toContain("<PageScrollbar />");
  });

  it("hides the browser's page column only once the floating one is running", () => {
    const css = read("packages/ui/src/styles.css");
    expect(css).toContain("html[data-page-scrollbar] {\n  scrollbar-width: none;");
    expect(css).toContain("html[data-page-scrollbar]::-webkit-scrollbar {\n  display: none;");
  });
});
