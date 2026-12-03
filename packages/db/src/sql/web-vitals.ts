import { createHash } from "node:crypto";
import {
  bucketOf,
  emptyHistogram,
  type VitalApp,
  type VitalBatch,
  type VitalInput,
  type VitalRow,
} from "@website/domain/vitals";
import type { Database } from "./store";

export const VITAL_RETENTION_DAYS = 30;
/** Distinct routes kept per day, app and metric; a flood of made-up routes cannot grow the table. */
export const VITAL_ROUTES_PER_DAY = 300;
const DAY_MS = 86_400_000;

const digest = (value: string) => createHash("sha256").update(value).digest("hex").slice(0, 16);

export function createSqlVitalsStore(db: Database) {
  const rows = db.collection("webVitals");
  return {
    /** Counts one page view's metric in today's aggregate (no IP, account or user agent is ever seen here). */
    async record(vital: VitalInput & { app: VitalApp }, now: Date): Promise<void> {
      const day = now.toISOString().slice(0, 10);
      const ref = rows.doc(`${day}_${vital.app}_${digest(vital.route)}_${vital.name}`);
      const bucket = bucketOf(vital.name, vital.value);
      const known = (await ref.get()).exists;
      if (!known) {
        const sameDay = rows
          .where("day", "==", day)
          .where("app", "==", vital.app)
          .where("name", "==", vital.name);
        if ((await sameDay.count().get()).data().count >= VITAL_ROUTES_PER_DAY) return;
      }
      await db.runTransaction(async (tx) => {
        const current = await tx.get(ref);
        const histogram =
          (current.get("histogram") as number[] | undefined) ?? emptyHistogram(vital.name);
        histogram[bucket] = (histogram[bucket] ?? 0) + 1;
        tx.set(ref, {
          day,
          app: vital.app,
          route: vital.route,
          name: vital.name,
          count: ((current.get("count") as number | undefined) ?? 0) + 1,
          histogram,
          expiresAt: new Date(Date.parse(`${day}T00:00:00Z`) + (VITAL_RETENTION_DAYS + 1) * DAY_MS),
        });
      });
    },

    async recordBatch(app: VitalApp, batch: VitalBatch, now: Date): Promise<void> {
      for (const metric of batch.metrics) {
        await this.record({ app, route: batch.route, ...metric }, now);
      }
    },

    async since(day: string): Promise<VitalRow[]> {
      const found = await rows.where("day", ">=", day).get();
      return found.docs.map((doc) => {
        const data = doc.data();
        return {
          day: data["day"] as string,
          app: data["app"] as VitalApp,
          route: data["route"] as string,
          name: data["name"] as VitalRow["name"],
          count: data["count"] as number,
          histogram: data["histogram"] as number[],
        };
      });
    },
  };
}
export type SqlVitalsStore = ReturnType<typeof createSqlVitalsStore>;

/** Re-exported so web and store (which may not import `@website/domain/vitals`) parse a beacon with the store that records it. */
export { parseVitalBatch } from "@website/domain/vitals";
