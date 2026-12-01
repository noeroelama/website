import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const app = join(import.meta.dirname, "../../apps/web/src/app");
const PAGES = [
  "events",
  "gallery",
  "news",
  "universities",
  "opportunities",
  "sponsorship",
  "donate",
  "inventory",
];

describe("About hero on the list and service pages", () => {
  it.each(PAGES)("/%s opens with PageHero, which owns the page's only h1", (page) => {
    const source = readFileSync(join(app, page, "page.tsx"), "utf8");
    expect(source).toContain("<PageHero");
    expect(source).not.toContain("<h1");
  });
});

describe("Filter bar on the public list pages", () => {
  it.each(["events", "gallery", "news"])(
    "/%s has no divider, category label or result count",
    (page) => {
      const source = readFileSync(join(app, page, "page.tsx"), "utf8");
      expect(source).not.toContain("site-lists__bar-divider");
      expect(source).not.toContain("site-lists__pills-label");
      expect(source).not.toContain("site-lists__count");
    },
  );

  it.each(["events", "gallery", "news", "universities", "opportunities"])(
    "/%s applies its filters without a reload or a scroll jump",
    (page) => {
      const source = readFileSync(join(app, page, "page.tsx"), "utf8");
      expect(source).toContain('import Form from "next/form"');
      expect(source).toMatch(/<Form\s+className="site-lists__bar"[^>]*scroll=\{false\}/);
      expect(source).not.toContain("<form");
      expect(source).not.toMatch(/<a\s[^>]*className="site-lists__(pill|bar-clear)"/);
    },
  );

  it("is not drawn as a card", () => {
    const css = readFileSync(join(app, "globals.css"), "utf8");
    const rules = [
      ...css.matchAll(
        /\.site-lists(?:--news)? \.site-lists__bar \{[^}]*\}|\.site-lists__bar \{[^}]*\}/g,
      ),
    ];
    expect(rules.length).toBeGreaterThan(0);
    for (const [rule] of rules) expect(rule).not.toMatch(/background|padding|border-radius/);
  });
});
