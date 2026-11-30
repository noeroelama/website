import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const ROOT = join(import.meta.dirname, "../..");
const read = (path: string) => readFileSync(join(ROOT, path), "utf8");

describe("scrollbars look the same in every app", () => {
  it("are styled once in the shared stylesheet, coloured by a token", () => {
    const shared = read("packages/ui/src/styles.css");
    expect(shared).toContain("*::-webkit-scrollbar-thumb {");
    expect(shared).toContain("background: var(--scrollbar-thumb);");
    expect(shared).toContain("scrollbar-color: var(--scrollbar-thumb) transparent;");
  });

  it.each(["apps/admin/src/app/globals.css", "apps/web/src/app/globals.css"])(
    "%s only picks the light or dark thumb",
    (path) => {
      const css = read(path);
      expect(css).not.toContain("*::-webkit-scrollbar-thumb");
      expect(css).toContain("--scrollbar-thumb: var(--scrollbar-on-dark);");
    },
  );
});

describe("web dark pages", () => {
  it("darken the page behind the scrollbar too, so the light thumb shows", () => {
    expect(read("apps/web/src/app/globals.css")).toContain(
      "body:has(:is(.universe, .auth-page)) {\n  background: var(--color-brand-950);",
    );
  });
});
