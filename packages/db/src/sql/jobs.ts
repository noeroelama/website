import { createHash } from "node:crypto";
import { getDocumentsByIds } from "./batch";
import type { Database, Transaction } from "./store";

export const JOB_MAX_ATTEMPTS = 5;
/** Wait after the 1st, 2nd ... failed try: 1 min, 5 min, 30 min, 2 h. */
export const JOB_BACKOFF_MS = [60_000, 300_000, 1_800_000, 7_200_000] as const;
/** A job left `running` this long (a crashed cron call) is taken again. */
export const JOB_LEASE_MS = 600_000;
const DONE_KEPT_MS = 7 * 86_400_000;
const FAILED_KEPT_MS = 30 * 86_400_000;

export type JobStatus = "queued" | "running" | "done" | "failed";

export interface JobInput {
  readonly kind: string;
  /** Idempotency key: one job per kind and key, ever (until `expire` removes it). */
  readonly key: string;
  /** Ids only, never personal data. */
  readonly payload: Record<string, unknown>;
}

export interface ClaimedJob {
  readonly id: string;
  readonly kind: string;
  readonly payload: Record<string, unknown>;
}

const jobId = (kind: string, key: string) =>
  createHash("sha256").update(`${kind}\n${key}`).digest("hex").slice(0, 32);

export function createSqlJobStore(db: Database) {
  const jobs = db.collection("jobs");
  const ref = (id: string) => jobs.doc(id);

  /** Call before the caller's first write: a transaction reads before it writes. */
  async function enqueueIn(tx: Transaction, job: JobInput, now: Date): Promise<boolean> {
    const doc = ref(jobId(job.kind, job.key));
    if ((await tx.get(doc)).exists) return false;
    tx.create(doc, {
      kind: job.kind,
      key: job.key,
      payload: job.payload,
      status: "queued" satisfies JobStatus,
      attempts: 0,
      runAfter: now,
      lockedUntil: null,
      lastError: null,
      createdAt: now,
      updatedAt: now,
    });
    return true;
  }

  return {
    enqueueIn,
    enqueue: (job: JobInput, now: Date): Promise<boolean> =>
      db.runTransaction((tx) => enqueueIn(tx, job, now)),

    /** Takes up to `limit` due jobs (oldest first) and the ones a crashed call left running. */
    claimDue(now: Date, limit: number): Promise<ClaimedJob[]> {
      return db.runTransaction(async (tx) => {
        const due = await tx.get(
          jobs
            .where("status", "==", "queued")
            .where("runAfter", "<=", now)
            .orderBy("runAfter")
            .limit(limit),
        );
        const stale = await tx.get(
          jobs.where("status", "==", "running").where("lockedUntil", "<=", now).limit(limit),
        );
        const taken = [...due.docs, ...stale.docs].slice(0, limit);
        for (const doc of taken) {
          tx.update(doc.ref, {
            status: "running" satisfies JobStatus,
            attempts: (doc.get("attempts") as number) + 1,
            lockedUntil: new Date(now.getTime() + JOB_LEASE_MS),
            updatedAt: now,
          });
        }
        return taken.map((doc) => ({
          id: doc.id,
          kind: doc.get("kind") as string,
          payload: doc.get("payload") as Record<string, unknown>,
        }));
      });
    },

    /** Back to the queue without using up a try (the call ran out of time). */
    release(id: string, now: Date): Promise<void> {
      return db.runTransaction(async (tx) => {
        const doc = await tx.get(ref(id));
        tx.update(ref(id), {
          status: "queued" satisfies JobStatus,
          attempts: (doc.get("attempts") as number) - 1,
          lockedUntil: null,
          updatedAt: now,
        });
      });
    },

    finish(id: string, now: Date): Promise<void> {
      return db.runTransaction((tx) => {
        tx.update(ref(id), {
          status: "done" satisfies JobStatus,
          lockedUntil: null,
          lastError: null,
          updatedAt: now,
          expiresAt: new Date(now.getTime() + DONE_KEPT_MS),
        });
        return Promise.resolve();
      });
    },

    /** Another try after a back-off, or "failed" once the tries are used up. */
    fail(id: string, error: string, now: Date): Promise<"retry" | "failed"> {
      return db.runTransaction(async (tx) => {
        const attempts = (await tx.get(ref(id))).get("attempts") as number;
        const failed = attempts >= JOB_MAX_ATTEMPTS;
        tx.update(ref(id), {
          status: (failed ? "failed" : "queued") satisfies JobStatus,
          lockedUntil: null,
          lastError: error.slice(0, 500),
          updatedAt: now,
          ...(failed
            ? { expiresAt: new Date(now.getTime() + FAILED_KEPT_MS) }
            : {
                runAfter: new Date(
                  now.getTime() + (JOB_BACKOFF_MS[attempts - 1] ?? JOB_BACKOFF_MS[3]),
                ),
              }),
        });
        return failed ? "failed" : "retry";
      });
    },

    /** The status of the jobs of one kind for these keys (a key without a job is absent). */
    async statusOf(kind: string, keys: readonly string[]): Promise<Map<string, JobStatus>> {
      const found = await getDocumentsByIds<{ status: JobStatus }>(
        db,
        "jobs",
        keys.map((key) => jobId(kind, key)),
      );
      return new Map(
        keys.flatMap((key) => {
          const job = found.get(jobId(kind, key));
          return job ? [[key, job.status] as const] : [];
        }),
      );
    },
  };
}
export type SqlJobStore = ReturnType<typeof createSqlJobStore>;
