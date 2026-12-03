import { describe, expect, it } from "vitest";
import { pageOfUniversities } from "../../apps/web/src/lib/university-query";

const country = (countryCode: string, count: number) => ({
  countryCode,
  campuses: Array.from({ length: count }, (_, i) => ({ id: `${countryCode}${i}`, name: `U ${i}` })),
});
const summary = (page: {
  visible: { countryCode: string; campuses: unknown[]; total: number }[];
}) => page.visible.map((c) => [c.countryCode, c.campuses.length, c.total]);

describe("university directory pages (25 universities each)", () => {
  const all = [country("JP", 20), country("KR", 20), country("SG", 20)];

  it("splits a country across pages and keeps its full count", () => {
    const first = pageOfUniversities(all, 1);
    expect([first.total, first.pages, first.page]).toEqual([60, 3, 1]);
    expect(summary(first)).toEqual([
      ["JP", 20, 20],
      ["KR", 5, 20],
    ]);
    expect(summary(pageOfUniversities(all, 2))).toEqual([
      ["KR", 15, 20],
      ["SG", 10, 20],
    ]);
    expect(summary(pageOfUniversities(all, 3))).toEqual([["SG", 10, 20]]);
  });

  it("clamps a page that is out of range or not a number", () => {
    expect(pageOfUniversities(all, 99).page).toBe(3);
    expect(pageOfUniversities(all, 0).page).toBe(1);
    expect(pageOfUniversities(all, Number.NaN).page).toBe(1);
  });

  it("is one empty page when nothing matches", () => {
    expect(pageOfUniversities([], 1)).toEqual({ visible: [], total: 0, pages: 1, page: 1 });
  });
});
