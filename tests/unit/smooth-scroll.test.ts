import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { scrollsInside, wheelPixels } from "../../packages/ui/src/smooth-wheel";

const ROOT = join(import.meta.dirname, "../..");
const read = (path: string) => readFileSync(join(ROOT, path), "utf8");
const box = (overflowY: string, scrollTop: number, scrollHeight = 1000, clientHeight = 200) => ({
  overflowY,
  scrollTop,
  scrollHeight,
  clientHeight,
});

describe("smooth wheel scrolling", () => {
  it("turns wheel steps in lines or pages into pixels", () => {
    expect(wheelPixels(120, 0, 800)).toBe(120);
    expect(wheelPixels(3, 1, 800)).toBe(48);
    expect(wheelPixels(1, 2, 800)).toBe(800);
  });

  it("leaves the wheel to a scrolling box (list, menu, popup) that can still move that way", () => {
    expect(scrollsInside([box("auto", 0)], 100)).toBe(true);
    expect(scrollsInside([box("scroll", 800)], -100)).toBe(true);
    // at its end, or not a scrolling box: the page scrolls
    expect(scrollsInside([box("auto", 800)], 100)).toBe(false);
    expect(scrollsInside([box("auto", 0)], -100)).toBe(false);
    expect(scrollsInside([box("visible", 0), box("hidden", 0)], 100)).toBe(false);
    expect(scrollsInside([box("auto", 0, 200, 200)], 100)).toBe(false);
    expect(scrollsInside([box("visible", 0), box("auto", 300)], 100)).toBe(true);
  });

  it.each(["web", "admin", "store"])("runs in the %s layout", (app) => {
    const layout = read(`apps/${app}/src/app/layout.tsx`);
    expect(layout).toMatch(/import \{[^}]*SmoothScroll[^}]*\} from "@website\/ui";/);
    expect(layout).toContain("<SmoothScroll />");
  });
});
