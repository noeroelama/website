import { z } from "zod";

export const VITAL_NAMES = ["LCP", "INP", "CLS", "TTFB"] as const;
export type VitalName = (typeof VITAL_NAMES)[number];
export const VITAL_APPS = ["web", "admin", "store"] as const;
export type VitalApp = (typeof VITAL_APPS)[number];

const ROUTE = /^\/[A-Za-z0-9_\-./[\]]{0,150}$/;

/** What the browser reports once per page view: its metrics on a route PATTERN (never the real URL). */
export const VitalBatchSchema = z
  .object({
    route: z.string().regex(ROUTE),
    metrics: z
      .array(
        z
          .object({ name: z.enum(VITAL_NAMES), value: z.number().finite().min(0).max(600_000) })
          .strict(),
      )
      .min(1)
      .max(VITAL_NAMES.length),
  })
  .strict();
export type VitalBatch = z.infer<typeof VitalBatchSchema>;

/** The beacon body as text; null when it is not valid JSON or does not fit the schema. */
export function parseVitalBatch(text: string): VitalBatch | null {
  try {
    const result = VitalBatchSchema.safeParse(JSON.parse(text));
    return result.success ? result.data : null;
  } catch {
    return null;
  }
}
export type VitalInput = VitalBatch["metrics"][number] & { route: string };

/** Upper edges of the fixed buckets (one more bucket catches everything above). They hold Google's limits. */
export const VITAL_EDGES: Record<VitalName, readonly number[]> = {
  LCP: [500, 1000, 1500, 2000, 2500, 3000, 4000, 5000, 7500, 10_000],
  INP: [50, 100, 150, 200, 300, 400, 500, 750, 1000, 2000],
  CLS: [0.01, 0.025, 0.05, 0.1, 0.15, 0.25, 0.5, 1],
  TTFB: [200, 400, 600, 800, 1000, 1500, 1800, 2500, 4000, 6000],
};
/** Google's "good" and "poor" limits (web.dev/vitals). */
const LIMITS: Record<VitalName, { good: number; poor: number }> = {
  LCP: { good: 2500, poor: 4000 },
  INP: { good: 200, poor: 500 },
  CLS: { good: 0.1, poor: 0.25 },
  TTFB: { good: 800, poor: 1800 },
};
export type Rating = "good" | "needs-improvement" | "poor";

export const emptyHistogram = (name: VitalName): number[] =>
  new Array<number>(VITAL_EDGES[name].length + 1).fill(0);

export function bucketOf(name: VitalName, value: number): number {
  const edges = VITAL_EDGES[name];
  const found = edges.findIndex((edge) => value <= edge);
  return found === -1 ? edges.length : found;
}

/** The upper edge of the bucket holding the 75th percentile (the last edge for the overflow bucket). */
export function p75(name: VitalName, histogram: readonly number[]): number | null {
  const total = histogram.reduce((sum, n) => sum + n, 0);
  if (total === 0) return null;
  const edges = VITAL_EDGES[name];
  const rank = Math.ceil(total * 0.75);
  let seen = 0;
  for (const [bucket, n] of histogram.entries()) {
    seen += n;
    if (seen >= rank) return edges[Math.min(bucket, edges.length - 1)] as number;
  }
  /* c8 ignore next */
  return null;
}

export function rateVital(name: VitalName, value: number): Rating {
  const limits = LIMITS[name];
  return value <= limits.good ? "good" : value <= limits.poor ? "needs-improvement" : "poor";
}

/** One daily aggregate: `count` page views and how they fall into the fixed buckets. */
export interface VitalRow {
  readonly day: string;
  readonly app: VitalApp;
  readonly route: string;
  readonly name: VitalName;
  readonly count: number;
  readonly histogram: readonly number[];
}

const MIN_SAMPLES = 5;
const SLOWEST = 5;

const merge = (name: VitalName, rows: readonly VitalRow[]) => {
  const histogram = emptyHistogram(name);
  for (const row of rows)
    for (const [i, n] of row.histogram.entries()) histogram[i] = (histogram[i] ?? 0) + n;
  const count = rows.reduce((sum, row) => sum + row.count, 0);
  const value = p75(name, histogram);
  return { count, p75: value, rating: value === null ? null : rateVital(name, value) };
};

/** The "Site speed" card: p75 per app and metric, and the routes with the slowest LCP. */
export function speedReport(rows: readonly VitalRow[]) {
  const slowest = new Map<string, VitalRow[]>();
  for (const row of rows) {
    if (row.name !== "LCP") continue;
    const key = `${row.app}\n${row.route}`;
    slowest.set(key, [...(slowest.get(key) ?? []), row]);
  }
  return {
    apps: VITAL_APPS.map((app) => ({
      app,
      metrics: VITAL_NAMES.map((name) => ({
        name,
        ...merge(
          name,
          rows.filter((row) => row.app === app && row.name === name),
        ),
      })),
    })),
    slowest: [...slowest.values()]
      .map((group) => ({
        app: (group[0] as VitalRow).app,
        route: (group[0] as VitalRow).route,
        ...merge("LCP", group),
      }))
      .filter((route) => route.count >= MIN_SAMPLES)
      .sort((a, b) => (b.p75 as number) - (a.p75 as number))
      .slice(0, SLOWEST),
  };
}
