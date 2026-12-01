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
  "documents",
];

describe("About hero on the list and service pages", () => {
  it.each(PAGES)("/%s opens with PageHero, which owns the page's only h1", (page) => {
    const source = readFileSync(join(app, page, "page.tsx"), "utf8");
    expect(source).toContain("<PageHero");
    expect(source).not.toContain("<h1");
  });
});

const FILTER_PAGES = ["events", "gallery", "news", "universities", "opportunities"];
const lists = readFileSync(join(app, "../components/list-filters.tsx"), "utf8");

describe("Shared parts of the public list pages", () => {
  it.each(PAGES)("/%s is a ListPage and carries no list markup of its own", (page) => {
    const source = readFileSync(join(app, page, "page.tsx"), "utf8");
    expect(source).toContain("<ListPage");
    expect(source).not.toContain("site-lists");
  });

  it.each(FILTER_PAGES)("/%s builds its filters with FilterBar", (page) => {
    const source = readFileSync(join(app, page, "page.tsx"), "utf8");
    expect(source).toContain("<FilterBar");
    expect(source).not.toContain("<form");
  });

  it("applies filters without a reload or a scroll jump", () => {
    expect(lists).toContain('import Form from "next/form"');
    expect(lists).toContain('import Link from "next/link"');
    expect(lists.match(/scroll=\{false\}/g)).toHaveLength(3);
    expect(lists).not.toContain("<form");
    expect(lists).not.toMatch(/<a[\s>]/);
  });

  it("has no divider, category label, result count or icon beside a filter label", () => {
    for (const name of ["divider", "pills-label", "count", "field-label-icon"])
      expect(lists).not.toContain(`site-lists__${name}`);
  });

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
