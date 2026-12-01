import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const css = readFileSync(join(import.meta.dirname, "../../apps/web/src/app/globals.css"), "utf8");

describe("home welcome message (Kata Sambutan)", () => {
  it("rises in under the end of the globe flight, once the globe is the dot (motion allowed only)", () => {
    expect(css).toMatch(
      /@media \(prefers-reduced-motion: no-preference\) \{\s*\.universe \.home-welcome \{[^}]*margin-top: calc\(-1 \* var\(--welcome-lift\)\);/,
    );
  });

  it("keeps the lift in one named length (the design-token rule: margins use var())", () => {
    expect(css).toMatch(/\.home-welcome \{\s*--home-media-w: 10rem;\s*--welcome-lift: 40svh;/);
  });

  it("leaves a wide white space below it, before the events", () => {
    expect(css).toMatch(
      /\.universe \.home-welcome \{\s*padding: 0 var\(--space-4\) calc\(var\(--space-16\) \* 5\);/,
    );
  });
});
