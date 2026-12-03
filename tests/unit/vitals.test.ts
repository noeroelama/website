import { describe, expect, it } from "vitest";
import { routePattern } from "../../packages/ui/src/vitals-route";
import {
  bucketOf,
  emptyHistogram,
  p75,
  parseVitalBatch,
  rateVital,
  speedReport,
  VitalBatchSchema,
  VITAL_EDGES,
  VITAL_NAMES,
  type VitalRow,
} from "@website/domain/vitals";

const histogramOf = (name: (typeof VITAL_NAMES)[number], values: number[]) => {
  const histogram = emptyHistogram(name);
  for (const value of values)
    histogram[bucketOf(name, value)] = (histogram[bucketOf(name, value)] ?? 0) + 1;
  return histogram;
};
const row = (extra: Partial<VitalRow>): VitalRow => ({
  day: "2026-12-01",
  app: "web",
  route: "/",
  name: "LCP",
  count: 0,
  histogram: emptyHistogram("LCP"),
  ...extra,
});

describe("web vitals (step 17.2)", () => {
  it("accepts only a strict, small batch with a route pattern", () => {
    const ok = {
      route: "/events/[slug]",
      metrics: [
        { name: "LCP", value: 1800.5 },
        { name: "CLS", value: 0.02 },
      ],
    };
    expect(VitalBatchSchema.safeParse(ok).success).toBe(true);
    for (const bad of [
      { ...ok, metrics: [] },
      { ...ok, metrics: [{ name: "FID", value: 1 }] },
      { ...ok, metrics: [{ name: "LCP", value: -1 }] },
      { ...ok, metrics: [{ name: "LCP", value: Number.NaN }] },
      { ...ok, metrics: [{ name: "LCP", value: 1, id: "v3-1" }] },
      { ...ok, metrics: new Array(5).fill({ name: "LCP", value: 1 }) },
      { ...ok, route: "/events/real-slug?token=abc" },
      { ...ok, route: "events" },
      { ...ok, route: `/${"a".repeat(200)}` },
      { ...ok, userId: "u1" },
    ]) {
      expect(VitalBatchSchema.safeParse(bad).success).toBe(false);
    }
  });

  it("parses the beacon text: valid batch, bad JSON and bad shape give null", () => {
    expect(parseVitalBatch('{"route":"/","metrics":[{"name":"LCP","value":1}]}')).toEqual({
      route: "/",
      metrics: [{ name: "LCP", value: 1 }],
    });
    expect(parseVitalBatch("{nope")).toBeNull();
    expect(parseVitalBatch('{"route":"/"}')).toBeNull();
  });

  it("turns the real path into the route pattern with the router's params", () => {
    expect(routePattern("/events/simposium-2026", { slug: "simposium-2026" })).toBe(
      "/events/[slug]",
    );
    expect(routePattern("/docs/a/b", { path: ["a", "b"] })).toBe("/docs/[...path]");
    expect(routePattern("/f/abc/edit/9", { token: "abc", id: "9", none: undefined })).toBe(
      "/f/[token]/edit/[id]",
    );
    expect(routePattern("/about", {})).toBe("/about");
  });

  it("puts a value into a fixed bucket; every metric has an overflow bucket", () => {
    for (const name of VITAL_NAMES) {
      expect(emptyHistogram(name)).toHaveLength(VITAL_EDGES[name].length + 1);
    }
    expect(bucketOf("LCP", 0)).toBe(0);
    expect(bucketOf("LCP", 500)).toBe(0);
    expect(bucketOf("LCP", 501)).toBe(1);
    expect(bucketOf("LCP", 99_999)).toBe(VITAL_EDGES.LCP.length);
  });

  it("p75 is the upper edge of the bucket holding the 75th percentile", () => {
    expect(p75("LCP", emptyHistogram("LCP"))).toBeNull();
    expect(p75("LCP", histogramOf("LCP", [400, 900, 1400, 2400]))).toBe(1500);
    expect(p75("LCP", histogramOf("LCP", [400, 400, 400, 6000]))).toBe(500);
    expect(p75("CLS", histogramOf("CLS", [0.02, 0.04, 0.09, 0.2]))).toBe(0.1);
    // beyond the last edge: the last edge, which is already "poor"
    expect(p75("INP", histogramOf("INP", [5000, 6000]))).toBe(2000);
  });

  it("rates by Google's thresholds", () => {
    expect(rateVital("LCP", 2500)).toBe("good");
    expect(rateVital("LCP", 2501)).toBe("needs-improvement");
    expect(rateVital("LCP", 4001)).toBe("poor");
    expect(rateVital("INP", 200)).toBe("good");
    expect(rateVital("CLS", 0.1)).toBe("good");
    expect(rateVital("CLS", 0.26)).toBe("poor");
    expect(rateVital("TTFB", 1800)).toBe("needs-improvement");
  });

  it("builds the card: p75 per app over the rows, five slowest routes with enough samples", () => {
    const rows: VitalRow[] = [
      row({ route: "/", count: 4, histogram: histogramOf("LCP", [800, 900, 1000, 1200]) }),
      row({
        day: "2026-12-02",
        route: "/",
        count: 4,
        histogram: histogramOf("LCP", [800, 900, 1000, 1200]),
      }),
      row({
        route: "/news/[slug]",
        count: 6,
        histogram: histogramOf("LCP", [5000, 5000, 5000, 5000, 5000, 5000]),
      }),
      row({ route: "/rare", count: 2, histogram: histogramOf("LCP", [9000, 9000]) }),
      row({
        app: "admin",
        route: "/",
        count: 5,
        histogram: histogramOf("LCP", [2000, 2100, 2200, 2300, 2400]),
      }),
      row({ route: "/", name: "TTFB", count: 2, histogram: histogramOf("TTFB", [100, 150]) }),
    ];
    const report = speedReport(rows);
    expect(report.apps.map((a) => a.app)).toEqual(["web", "admin", "store"]);
    const web = report.apps[0]?.metrics.find((m) => m.name === "LCP");
    expect(web).toMatchObject({ count: 16, p75: 5000, rating: "poor" });
    expect(report.apps[0]?.metrics.find((m) => m.name === "INP")).toMatchObject({
      count: 0,
      p75: null,
      rating: null,
    });
    expect(report.apps[2]?.metrics.every((m) => m.p75 === null)).toBe(true);
    expect(report.slowest.map((r) => `${r.app}${r.route}`)).toEqual([
      "web/news/[slug]",
      "admin/",
      "web/",
    ]);
    expect(report.slowest[0]).toMatchObject({ p75: 5000, rating: "poor", count: 6 });
  });
});
