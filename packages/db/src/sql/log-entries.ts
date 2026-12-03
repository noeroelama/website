import type { Database } from "./store";
import { toDate } from "./slugged";

/** A row the `expire` job deletes this many days after it was last seen. */
export const LOG_RETENTION_DAYS = 30;
const DAY_MS = 86_400_000;

/** What the logger hands over (`@website/observability` LogSinkEntry has the same shape). */
export interface LogRecord {
  readonly signature: string;
  readonly level: "warn" | "error";
  readonly message: string;
  readonly context: string;
}

export interface LogEntryRow extends LogRecord {
  readonly id: string;
  readonly count: number;
  readonly firstSeenAt: Date;
  readonly lastSeenAt: Date;
}

const toRow = (id: string, data: Record<string, unknown>): LogEntryRow => ({
  id,
  signature: id,
  level: data["level"] as "warn" | "error",
  message: data["message"] as string,
  context: data["context"] as string,
  count: data["count"] as number,
  firstSeenAt: toDate(data["firstSeenAt"]) as Date,
  lastSeenAt: toDate(data["lastSeenAt"]) as Date,
});

export function createSqlLogStore(db: Database) {
  const entries = db.collection("logEntries");
  return {
    /** Counts one more sighting of a signature; true when the signature is new. */
    record(entry: LogRecord, now: Date): Promise<boolean> {
      const ref = entries.doc(entry.signature);
      return db.runTransaction(async (tx) => {
        const current = await tx.get(ref);
        tx.set(ref, {
          level: entry.level,
          message: entry.message,
          context: entry.context,
          count: ((current.get("count") as number | undefined) ?? 0) + 1,
          firstSeenAt: current.exists ? current.get("firstSeenAt") : now,
          lastSeenAt: now,
          expiresAt: new Date(now.getTime() + LOG_RETENTION_DAYS * DAY_MS),
        });
        return !current.exists;
      });
    },

    async list(query: { level?: "warn" | "error"; limit?: number }): Promise<LogEntryRow[]> {
      const filtered = query.level ? entries.where("level", "==", query.level) : entries;
      const found = await filtered
        .orderBy("lastSeenAt", "desc")
        .limit(query.limit ?? 200)
        .get();
      return found.docs.map((doc) => toRow(doc.id, doc.data()));
    },
  };
}
export type SqlLogStore = ReturnType<typeof createSqlLogStore>;
