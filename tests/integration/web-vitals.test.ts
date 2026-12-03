import { beforeEach, describe, expect, it } from "vitest";
import {
  createSqlVitalsStore,
  deleteExpired,
  VITAL_ROUTES_PER_DAY,
  VITAL_RETENTION_DAYS,
} from "@website/db/sql";
import { bucketOf, VITAL_EDGES } from "@website/domain/vitals";
import { fakeDb } from "../support/fake-db";

type Db = Parameters<typeof createSqlVitalsStore>[0];
const day = "2026-12-03";
const at = new Date(`${day}T10:00:00Z`);

let fake: ReturnType<typeof fakeDb>;
const store = () => createSqlVitalsStore(fake.db as unknown as Db);
beforeEach(() => {
  fake = fakeDb();
});

describe("webVitals store", () => {
  it("keeps one daily aggregate per app, route and metric: a count and a fixed histogram", async () => {
    await store().record({ app: "web", name: "LCP", value: 1800, route: "/events/[slug]" }, at);
    await store().record({ app: "web", name: "LCP", value: 2400, route: "/events/[slug]" }, at);
    await store().record({ app: "web", name: "LCP", value: 9000, route: "/events/[slug]" }, at);
    await store().record({ app: "web", name: "CLS", value: 0.02, route: "/events/[slug]" }, at);
    await store().record({ app: "admin", name: "LCP", value: 900, route: "/events/[slug]" }, at);
    const rows = await store().since(day);
    expect(rows).toHaveLength(3);
    const lcp = rows.find((r) => r.app === "web" && r.name === "LCP");
    expect(lcp).toMatchObject({ day, route: "/events/[slug]", count: 3 });
    expect(lcp?.histogram).toHaveLength(VITAL_EDGES.LCP.length + 1);
    expect(lcp?.histogram[bucketOf("LCP", 1800)]).toBe(1);
    expect(lcp?.histogram[bucketOf("LCP", 2400)]).toBe(1);
    expect(lcp?.histogram[bucketOf("LCP", 9000)]).toBe(1);
  });

  it("records a whole batch under its route", async () => {
    await store().recordBatch(
      "store",
      {
        route: "/",
        metrics: [
          { name: "LCP", value: 700 },
          { name: "TTFB", value: 90 },
        ],
      },
      at,
    );
    expect((await store().since(day)).map((r) => `${r.app}${r.route}${r.name}`).sort()).toEqual([
      "store/LCP",
      "store/TTFB",
    ]);
  });

  it("stores no visitor data: only the day, app, route, metric, count and buckets", async () => {
    await store().record({ app: "web", name: "TTFB", value: 300, route: "/" }, at);
    const doc = [...fake.docs.entries()].find(([path]) => path.startsWith("webVitals/"));
    expect(Object.keys(doc?.[1] ?? {}).sort()).toEqual(
      ["app", "count", "day", "expiresAt", "histogram", "name", "route"].sort(),
    );
  });

  it("reads only from a day on", async () => {
    await store().record(
      { app: "web", name: "LCP", value: 1, route: "/" },
      new Date("2026-11-20T00:00:00Z"),
    );
    await store().record({ app: "web", name: "LCP", value: 1, route: "/" }, at);
    expect((await store().since("2026-12-01")).map((r) => r.day)).toEqual([day]);
  });

  it("stops adding new routes for an app and metric after the daily cap, but still counts known ones", async () => {
    for (let i = 0; i < VITAL_ROUTES_PER_DAY; i++) {
      await store().record({ app: "web", name: "LCP", value: 1, route: `/r${i}` }, at);
    }
    await store().record({ app: "web", name: "LCP", value: 1, route: "/one-too-many" }, at);
    await store().record({ app: "web", name: "LCP", value: 1, route: "/r0" }, at);
    const rows = await store().since(day);
    expect(rows).toHaveLength(VITAL_ROUTES_PER_DAY);
    expect(rows.find((r) => r.route === "/r0")?.count).toBe(2);
    expect(rows.some((r) => r.route === "/one-too-many")).toBe(false);
  });

  it("`expire` deletes rows after 30 days", async () => {
    await store().record({ app: "web", name: "LCP", value: 1, route: "/" }, at);
    const later = (days: number) => new Date(at.getTime() + days * 86_400_000);
    expect(
      (await deleteExpired(fake.db as unknown as Db, later(VITAL_RETENTION_DAYS - 1))).webVitals,
    ).toBe(0);
    expect(
      (await deleteExpired(fake.db as unknown as Db, later(VITAL_RETENTION_DAYS + 1))).webVitals,
    ).toBe(1);
  });
});
